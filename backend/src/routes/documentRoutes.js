import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { env } from '../config/env.js';
import { upload, getDocument, getDocumentFile, listDocuments } from '../controllers/documentController.js';
import { asyncHandler } from '../utils/errors.js';

fs.mkdirSync(path.resolve(env.uploadDir), { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.resolve(env.uploadDir)),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});
const allowed = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, allowed.has(file.mimetype))
});

const router = Router();
router.post('/upload', uploadMiddleware.single('file'), asyncHandler(upload));
router.get('/', asyncHandler(listDocuments));
router.get('/:id/file', asyncHandler(getDocumentFile));
router.get('/:id', asyncHandler(getDocument));
export default router;
