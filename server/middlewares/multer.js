import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import multer from "multer";
import { badRequest } from "../lib/errors.js";

const TEMP_UPLOAD_DIR = path.join(os.tmpdir(), "prepnexa-uploads");
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5MB

fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });
    cb(null, TEMP_UPLOAD_DIR);
  },
  filename: function (_req, _file, cb) {
    const filename = `${Date.now()}-${crypto.randomUUID()}.pdf`;
    cb(null, filename);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const isPdfMime = file.mimetype === "application/pdf";

  if (!isPdfMime || ext !== ".pdf") {
    return cb(badRequest("Only PDF files are accepted", "INVALID_FILE_TYPE"), false);
  }

  return cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_RESUME_BYTES,
    files: 1,
  },
});
