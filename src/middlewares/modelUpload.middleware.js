import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { ApiError } from "../utils/ApiError.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const uploadDirectory = path.resolve(currentDir, "../../public/uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${Date.now()}-${randomUUID()}${extension}`);
  },
});

const uploader = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (![".glb", ".gltf"].includes(extension)) {
      callback(new ApiError(400, "Only .glb and .gltf files are supported"));
      return;
    }
    callback(null, true);
  },
});

export const uploadModelFile = uploader.single("model");
