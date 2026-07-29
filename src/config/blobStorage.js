import {
  BlobSASPermissions,
  BlobServiceClient,
  generateBlobSASQueryParameters,
  SASProtocol,
  StorageSharedKeyCredential,
} from "@azure/storage-blob";
import { writeAuditLog } from "../utils/auditLogger.js";

let containerPromise;

const getStorageConnectionString = () =>
  process.env.STORAGE_CONNECTION_STRING ||
  process.env.CUSTOMCONNSTR_STORAGE_CONNECTION_STRING ||
  process.env.AZURE_STORAGE_CONNECTION_STRING ||
  "";

export const parseStorageConnectionString = (connectionString = "") =>
  String(connectionString)
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((values, part) => {
      const separatorIndex = part.indexOf("=");
      if (separatorIndex <= 0) return values;

      const key = part.slice(0, separatorIndex).trim().toLowerCase();
      const value = part.slice(separatorIndex + 1).trim();
      if (key && value) values[key] = value;
      return values;
    }, {});

const getStorageSettings = () => {
  const connectionValues = parseStorageConnectionString(
    getStorageConnectionString(),
  );
  const accountName =
    process.env.STORAGE_ACCOUNT_NAME || connectionValues.accountname;
  const accountKey =
    process.env.STORAGE_ACCOUNT_KEY || connectionValues.accountkey;
  const protocol =
    connectionValues.defaultendpointsprotocol?.toLowerCase() || "https";
  const endpointSuffix = connectionValues.endpointsuffix || "core.windows.net";
  const blobEndpoint =
    connectionValues.blobendpoint ||
    (accountName ? `${protocol}://${accountName}.blob.${endpointSuffix}` : "");
  const sharedAccessSignature = String(
    connectionValues.sharedaccesssignature || "",
  ).replace(/^\?/, "");

  return {
    accountName,
    accountKey,
    blobEndpoint: blobEndpoint.replace(/\/+$/, ""),
    sharedAccessSignature,
  };
};

const getCredential = () => {
  const { accountName, accountKey } = getStorageSettings();
  if (!accountName || !accountKey) {
    throw new Error(
      "Azure Storage account name/key are required. Configure either STORAGE_CONNECTION_STRING with AccountName and AccountKey, or STORAGE_ACCOUNT_NAME and STORAGE_ACCOUNT_KEY.",
    );
  }
  return new StorageSharedKeyCredential(accountName, accountKey);
};

const getBlobServiceClient = () => {
  const connectionString = getStorageConnectionString();
  if (connectionString) {
    return BlobServiceClient.fromConnectionString(connectionString);
  }
  const { blobEndpoint } = getStorageSettings();
  if (!blobEndpoint) {
    throw new Error(
      "Azure Blob Storage is not configured. Set STORAGE_CONNECTION_STRING or the STORAGE_ACCOUNT_NAME/STORAGE_ACCOUNT_KEY variables.",
    );
  }
  return new BlobServiceClient(blobEndpoint, getCredential());
};

const getContainerName = () => {
  const name = process.env.STORAGE_CONTAINER_NAME;
  if (!name) throw new Error("STORAGE_CONTAINER_NAME is required");
  return name;
};

export const getAttachmentContainer = async () => {
  if (!containerPromise) {
    containerPromise = (async () => {
      const container =
        getBlobServiceClient().getContainerClient(getContainerName());
      const createContainerSetting = process.env.STORAGE_CREATE_CONTAINER;
      const shouldCreateContainer = createContainerSetting
        ? createContainerSetting.toLowerCase() !== "false"
        : process.env.NODE_ENV !== "production";
      if (shouldCreateContainer) await container.createIfNotExists();
      return container;
    })().catch((error) => {
      containerPromise = undefined;
      throw error;
    });
  }
  return containerPromise;
};

const safeFileName = (fileName = "attachment") =>
  String(fileName)
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-120) || "attachment";

export const createReadUrl = (blobName, expiresInMinutes = 60) => {
  if (!blobName) return null;
  const { accountName, accountKey, blobEndpoint, sharedAccessSignature } =
    getStorageSettings();
  if (!blobEndpoint) {
    throw new Error("Azure Blob Storage endpoint could not be determined");
  }

  const blobUrl = `${blobEndpoint}/${getContainerName()}/${blobName}`;
  if (!accountKey && sharedAccessSignature) {
    return `${blobUrl}?${sharedAccessSignature}`;
  }

  const startsOn = new Date(Date.now() - 5 * 60 * 1000);
  const expiresOn = new Date(Date.now() + expiresInMinutes * 60 * 1000);
  const sas = generateBlobSASQueryParameters(
    {
      containerName: getContainerName(),
      blobName,
      permissions: BlobSASPermissions.parse("r"),
      protocol: SASProtocol.Https,
      startsOn,
      expiresOn,
    },
    getCredential(),
  ).toString();
  return `${blobUrl}?${sas}`;
};

export const uploadAttachment = async ({
  buffer,
  fileName,
  mimeType,
  scope,
  parentId,
}) => {
  try {
    const container = await getAttachmentContainer();
    const blobName = `${scope}/${parentId}/${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeFileName(fileName)}`;
    const blob = container.getBlockBlobClient(blobName);
    await blob.uploadData(buffer, {
      blobHTTPHeaders: {
        blobContentType: mimeType || "application/octet-stream",
        blobContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        blobCacheControl: "private, max-age=3600",
      },
    });
    writeAuditLog({
      type: "cloud",
      provider: "azure_blob_storage",
      event: "attachment_uploaded",
      scope,
      parentId,
      blobName,
    });
    return { blobName, url: createReadUrl(blobName) };
  } catch (error) {
    writeAuditLog({
      level: "error",
      type: "cloud",
      provider: "azure_blob_storage",
      event: "attachment_upload_failed",
      scope,
      parentId,
      fileName,
      error,
    });
    throw error;
  }
};

export const deleteAttachments = async (blobNames = []) => {
  if (!blobNames.length) return;
  const container = await getAttachmentContainer();
  await Promise.allSettled(
    blobNames.map((blobName) =>
      container.deleteBlob(blobName, { deleteSnapshots: "include" }),
    ),
  );
};

export const getBlobStorageErrorDetails = (error = {}) => {
  const providerCode = String(
    error.code || error.details?.errorCode || error.name || "",
  );
  const statusCode = Number(error.statusCode || error.status || 0);
  const message = String(error.message || "");

  if (
    /not configured|required|could not be determined/i.test(message) ||
    providerCode === "InvalidEnvironmentVariable"
  ) {
    return {
      code: "STORAGE_NOT_CONFIGURED",
      message:
        "Blob Storage is not configured in production. Add STORAGE_CONNECTION_STRING (as an App Setting) or CUSTOMCONNSTR_STORAGE_CONNECTION_STRING, plus STORAGE_CONTAINER_NAME, then restart the app.",
    };
  }

  if (statusCode === 401 || /AuthenticationFailed/i.test(providerCode)) {
    return {
      code: "STORAGE_AUTHENTICATION_FAILED",
      message:
        "Blob Storage authentication failed. Verify the production connection string/account key and restart the app.",
    };
  }

  if (
    statusCode === 403 ||
    /AuthorizationPermissionMismatch|AuthorizationFailure/i.test(providerCode)
  ) {
    return {
      code: "STORAGE_AUTHORIZATION_FAILED",
      message:
        "Blob Storage denied this operation. Grant blob read/write access and confirm the Storage firewall allows the production App Service.",
    };
  }

  if (statusCode === 404 || /ContainerNotFound/i.test(providerCode)) {
    return {
      code: "STORAGE_CONTAINER_NOT_FOUND",
      message:
        "The configured Blob Storage container does not exist. Create it or correct STORAGE_CONTAINER_NAME.",
    };
  }

  if (
    /ENOTFOUND|ETIMEDOUT|ECONNREFUSED|REQUEST_SEND_ERROR/i.test(
      `${providerCode} ${message}`,
    )
  ) {
    return {
      code: "STORAGE_NETWORK_ERROR",
      message:
        "The production server cannot reach Blob Storage. Check the Storage firewall, private endpoint, DNS, and App Service networking settings.",
    };
  }

  return {
    code: "STORAGE_REQUEST_FAILED",
    message:
      "Blob Storage request failed. Check the production audit log for the Azure provider error code.",
  };
};
