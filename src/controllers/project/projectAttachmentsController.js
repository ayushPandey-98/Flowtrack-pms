import { writeAuditLog } from "../../utils/auditLogger.js";
import Project from "../../models/projectModel.js";
import {
  deleteAttachments,
  getBlobStorageErrorDetails,
  uploadAttachment,
} from "../../config/blobStorage.js";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

const ALLOWED_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const uploadProjectAttachments = async (req, res) => {
  const uploadedBlobNames = [];
  try {
    const { id: projectId } = req.params;
    const files = Array.isArray(req.body.files) ? req.body.files : [];

    if (files.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const preparedFiles = [];
    const invalid = [];
    for (const file of files) {
      const extension = String(file.fileName || "")
        .split(".")
        .pop()
        .toLowerCase();
      const buffer = Buffer.from(file.contentBase64 || "", "base64");
      if (!ALLOWED_EXTENSIONS.has(extension)) {
        invalid.push({ file: file.fileName, reason: "Invalid extension" });
      } else if (!buffer.length || buffer.length > MAX_FILE_SIZE_BYTES) {
        invalid.push({ file: file.fileName, reason: "Invalid file size" });
      } else if (file.mimeType && !ALLOWED_MIME_TYPES.has(file.mimeType)) {
        invalid.push({ file: file.fileName, reason: "Invalid mime type" });
      } else {
        preparedFiles.push({ ...file, buffer });
      }
    }

    if (invalid.length) {
      return res.status(400).json({
        message: "One or more files are not allowed",
        invalid,
      });
    }

    const attachments = [];
    for (const file of preparedFiles) {
      const uploaded = await uploadAttachment({
        buffer: file.buffer,
        fileName: file.fileName,
        mimeType: file.mimeType,
        scope: "projects",
        parentId: projectId,
      });
      uploadedBlobNames.push(uploaded.blobName);
      attachments.push({
        fileName: file.fileName,
        storedName: uploaded.blobName,
        blobName: uploaded.blobName,
        fileMime: file.mimeType,
        fileSize: file.buffer.length,
        fileUrl: uploaded.url,
        uploadedBy: req.user.id,
        uploadedAt: new Date(),
      });
    }

    project.attachments = [...(project.attachments || []), ...attachments];
    await project.save();

    res.json({
      message: "Attachments uploaded successfully",
      project,
      attachments,
    });
  } catch (error) {
    const storageError = getBlobStorageErrorDetails(error);
    await deleteAttachments(uploadedBlobNames).catch(() => {});
    console.error("uploadProjectAttachments error:", error);
    writeAuditLog({
      level: "error",
      type: "cloud",
      provider: "azure_blob_storage",
      event: "attachment_upload_failed",
      projectId: req.params.id,
      error,
      metadata: {
        storageErrorCode: storageError.code,
        providerCode: error.code || error.details?.errorCode || null,
        statusCode: error.statusCode || error.status || null,
      },
    });
    res.status(500).json({
      message: storageError.message,
      code: storageError.code,
    });
  }
};
