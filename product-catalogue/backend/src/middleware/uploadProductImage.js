import { mkdirSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const middlewareDirectory = dirname(fileURLToPath(import.meta.url));

export const uploadsDirectory = resolve(middlewareDirectory, '../../uploads');
export const MAX_PRODUCT_IMAGES = 8;

mkdirSync(uploadsDirectory, { recursive: true });

const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp'
]);
const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.diskStorage({
  destination(_req, _file, callback) {
    callback(null, uploadsDirectory);
  },
  filename(_req, file, callback) {
    const extension = extname(file.originalname).toLowerCase();
    callback(null, `${randomUUID()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: MAX_PRODUCT_IMAGES
  },
  fileFilter(_req, file, callback) {
    const extension = extname(file.originalname).toLowerCase();

    if (
      !allowedMimeTypes.has(file.mimetype) ||
      !allowedExtensions.has(extension)
    ) {
      callback(
        new ApiError(
          400,
          'Only JPG, JPEG, PNG, and WEBP image files are allowed.'
        )
      );
      return;
    }

    callback(null, true);
  }
});

export async function deleteUploadedFile(file) {
  if (!file?.path) {
    return;
  }

  try {
    await unlink(file.path);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      console.error('Unable to delete uploaded product image:', error);
    }
  }
}

async function deleteUploadedFiles(files) {
  await Promise.all((files ?? []).map((file) => deleteUploadedFile(file)));
}

export function uploadProductImage(req, res, next) {
  upload.any()(req, res, async (error) => {
    if (!error) {
      const invalidFile = (req.files ?? []).find(
        (file) =>
          file.fieldname !== 'product_images' &&
          file.fieldname !== 'product_image'
      );

      if (invalidFile) {
        await deleteUploadedFiles(req.files);
        next(
          new ApiError(
            400,
            'Use the product_images file field for bulk uploads or product_image for one image.'
          )
        );
        return;
      }

      req.productImageFiles = req.files ?? [];
      next();
      return;
    }

    await deleteUploadedFiles(req.files);

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        next(
          new ApiError(400, 'Each product image must be 5 MB or smaller.')
        );
        return;
      }

      if (error.code === 'LIMIT_FILE_COUNT') {
        next(
          new ApiError(400, 'A product can have at most 8 images.')
        );
        return;
      }

      if (error.code === 'LIMIT_UNEXPECTED_FILE') {
        next(
          new ApiError(
            400,
            'Use the product_images file field for bulk uploads or product_image for one image.'
          )
        );
        return;
      }

      next(new ApiError(400, error.message));
      return;
    }

    next(error);
  });
}
