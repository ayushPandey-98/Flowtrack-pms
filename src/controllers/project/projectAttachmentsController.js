import path from "path";
import fs from "fs";
import Project from "../../models/projectModel.js";

const ALLOWED_MIME_TYPES = new Set([
  // Images
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  "image/webp",

  // Documents
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

  // Excel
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

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

const getProjectUploadDir = (projectId) =>
  path.join(process.cwd(), "uploads", "projects", String(projectId));

const ensureDirExists = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

// Multer storage will already write file; here we just validate & persist metadata.
export const uploadProjectAttachments = async (req, res) => {
  try {
    const { id: projectId } = req.params;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    if (req.user.role !== "ADMIN" && req.user.role !== "PM") {
      return res.status(403).json({ message: "Access denied" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // If you want only canManageProject here too, we can add it.
    // Current requirement: admin create + project members visibility.
    // Upload capability should remain Admin/PM.
    const files = req.files;

    const invalid = [];
    for (const f of files) {
      const ext = path.extname(f.originalname || "").slice(1).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        invalid.push({ file: f.originalname, reason: "Invalid extension" });
        continue;
      }

      if (f.size > MAX_FILE_SIZE_BYTES) {
        invalid.push({ file: f.originalname, reason: "File too large" });
        continue;
      }

      if (f.mimetype && !ALLOWED_MIME_TYPES.has(f.mimetype)) {
        invalid.push({ file: f.originalname, reason: "Invalid mime type" });
        continue;
      }
    }

    if (invalid.length > 0) {
      // Best-effort: cleanup written files
      for (const f of files) {
        try {
          fs.unlinkSync(f.path);
        } catch (_) {}
      }

      return res.status(400).json({
        message: "One or more files are not allowed",
        invalid,
      });
    }

    ensureDirExists(getProjectUploadDir(projectId));

    const attachments = files.map((f) => ({
      fileName: f.originalname,
      storedName: f.filename,
      fileMime: f.mimetype,
      fileSize: f.size,
      fileUrl: f.filename
        ? `/uploads/projects/${projectId}/${f.filename}`
        : null,
      uploadedBy: req.user.id,
      uploadedAt: new Date(),
    }));

    project.attachments = [...(project.attachments || []), ...attachments];
    await project.save();

    res.json({
      message: "Attachments uploaded successfully",
      project,
      attachments,
    });
  } catch (error) {
    console.error("uploadProjectAttachments error:", error);
    res.status(500).json({ error: error.message });
  }
};

