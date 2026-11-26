import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import type { FileAttachment } from '../types.ts';

export const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'assignment-connect-uploads')
  : path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.md',
  '.csv',
  '.xlsx',
  '.xls',
  '.ppt',
  '.pptx',
  '.png',
  '.jpg',
  '.jpeg',
  '.zip',
]);

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
]);

function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per file
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIMES.has(file.mimetype)) {
      cb(
        new Error(
          `Unsupported file type (${ext || file.mimetype}). Allowed: PDF, Word, Excel, PowerPoint, TXT, CSV, PNG, JPG, ZIP.`
        )
      );
      return;
    }
    cb(null, true);
  },
});

export function sanitizeFilename(name: string): string {
  const base = path.basename(name || 'document');
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

export function resolveSafeUploadPath(storedName: string): string | null {
  if (!storedName || storedName.includes('..') || storedName.includes('/') || storedName.includes('\\')) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, storedName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export async function saveUploadedFile(
  file: Express.Multer.File,
  uploadedBy: string,
  orderId: string
): Promise<FileAttachment> {
  const fileId = crypto.randomBytes(12).toString('hex');
  const cleanOriginal = sanitizeFilename(file.originalname);
  const ext = path.extname(cleanOriginal).toLowerCase();
  const storedName = `${fileId}${ext}`;

  if (isCloudinaryConfigured()) {
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `assignment-connect/${orderId}`,
          resource_type: 'auto',
          public_id: fileId,
        },
        (error, res) => {
          if (error || !res) reject(error || new Error('Cloudinary upload failed'));
          else resolve(res);
        }
      );
      stream.end(file.buffer);
    });

    return {
      fileId,
      originalName: cleanOriginal,
      mimeType: file.mimetype,
      size: file.size,
      url: result.secure_url,
      storage: 'cloudinary',
      uploadedBy,
      uploadedAt: new Date().toISOString(),
    };
  }

  const targetPath = resolveSafeUploadPath(storedName);
  if (!targetPath) {
    throw new Error('Invalid upload target path.');
  }
  fs.writeFileSync(targetPath, file.buffer);

  return {
    fileId,
    originalName: cleanOriginal,
    storedName,
    mimeType: file.mimetype,
    size: file.size,
    url: `/api/orders/${orderId}/files/${fileId}`,
    storage: 'local',
    uploadedBy,
    uploadedAt: new Date().toISOString(),
  };
}
