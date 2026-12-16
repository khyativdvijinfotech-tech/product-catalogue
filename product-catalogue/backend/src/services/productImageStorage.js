import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { getCloudinary } from '../config/cloudinary.js';
import ApiError from '../utils/ApiError.js';

const productImageFolder = 'product-catalogue';
const productImagePublicIdPattern =
  /^product-catalogue\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function uploadImage(file) {
  const cloudinary = getCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: productImageFolder,
        public_id: randomUUID(),
        resource_type: 'image'
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (typeof result?.secure_url !== 'string') {
          reject(new Error('Cloudinary returned no secure image URL.'));
          return;
        }

        resolve(result.secure_url);
      }
    );

    uploadStream.end(file.buffer);
  });
}

function getManagedPublicId(imageUrl) {
  if (
    typeof imageUrl !== 'string' ||
    !env.cloudinaryCloudName
  ) {
    return null;
  }

  let url;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }

  const pathParts = url.pathname.split('/').filter(Boolean);
  if (
    url.hostname !== 'res.cloudinary.com' ||
    pathParts[0] !== env.cloudinaryCloudName ||
    pathParts[1] !== 'image' ||
    pathParts[2] !== 'upload'
  ) {
    return null;
  }

  const assetPath = pathParts.slice(3);
  if (/^v\d+$/.test(assetPath[0] ?? '')) {
    assetPath.shift();
  }

  const lastPart = assetPath.at(-1);
  if (!lastPart) {
    return null;
  }

  assetPath[assetPath.length - 1] = lastPart.replace(/\.[^.]+$/, '');
  const publicId = assetPath.join('/');

  return productImagePublicIdPattern.test(publicId) ? publicId : null;
}

export async function uploadProductImages(files) {
  const imageUrls = [];

  try {
    for (const file of files ?? []) {
      imageUrls.push(await uploadImage(file));
    }

    return imageUrls;
  } catch (error) {
    console.error('Unable to upload product images to Cloudinary:', error);
    await deleteCloudinaryImages(imageUrls);

    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(502, 'Unable to upload product images.');
  }
}

export async function deleteCloudinaryImages(imageUrls) {
  const publicIds = [
    ...new Set((imageUrls ?? []).map(getManagedPublicId).filter(Boolean))
  ];

  if (publicIds.length === 0) {
    return;
  }

  let cloudinary;
  try {
    cloudinary = getCloudinary();
  } catch (error) {
    console.error('Unable to configure Cloudinary image cleanup:', error);
    return;
  }

  await Promise.all(
    publicIds.map(async (publicId) => {
      try {
        const result = await cloudinary.uploader.destroy(publicId, {
          resource_type: 'image',
          type: 'upload',
          invalidate: true
        });

        if (result.result !== 'ok' && result.result !== 'not found') {
          console.error(
            `Cloudinary did not delete product image ${publicId}:`,
            result.result
          );
        }
      } catch (error) {
        console.error(
          `Unable to delete product image ${publicId} from Cloudinary:`,
          error
        );
      }
    })
  );
}
