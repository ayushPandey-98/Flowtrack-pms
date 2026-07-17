import multer from "multer";
import path from "path";
import fs from "fs";

const getProjectUploadDir = (projectId) =>
  path.join(process.cwd(), "uploads", "projects", String(projectId));

const ensureDirExists = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const projectId = req.params.id;
    const dir = getProjectUploadDir(projectId);
    ensureDirExists(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const projectId = req.params.id;
    const ext = path.extname(file.originalname || "");
    const safeExt = ext || "";
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `attachment-${projectId}-${unique}${safeExt}`);
  },
});

export const projectAttachmentsUpload = multer({
  storage,
  // Multer size guard (10MB) - controller also validates.
  limits: { fileSize: 10 * 1024 * 1024 },
});
