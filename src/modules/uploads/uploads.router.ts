/**
 * Uploads Router & Service
 * Gestionează upload-ul sigur de imagini pentru litofanii.
 * Imaginile sunt stocate local în ./uploads/
 */

import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../../config/env';
import { AppError } from '../../middleware/error.middleware';

const UPLOAD_DIR = path.resolve(env.UPLOAD_DIR);
const MAX_SIZE_BYTES = env.MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Asigurăm că directorul de upload există
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${uuidv4()}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(new AppError(400, 'Tip de fișier neacceptat. Acceptăm: JPG, PNG, WebP.', 'INVALID_FILE_TYPE'));
    return;
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE_BYTES },
});

const router = Router();

// POST /api/uploads/image
router.post(
  '/image',
  upload.single('image'),
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.file) {
      return next(new AppError(400, 'Niciun fișier trimis.', 'NO_FILE'));
    }

    const fileUrl = `/uploads/${req.file.filename}`;

    res.status(201).json({
      url: fileUrl,
      originalName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype,
    });
  }
);

export default router;
