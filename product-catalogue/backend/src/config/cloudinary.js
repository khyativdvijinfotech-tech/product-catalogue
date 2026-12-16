import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';
import ApiError from '../utils/ApiError.js';

let isConfigured = false;

export function getCloudinary() {
  const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = env;

  if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
    throw new ApiError(
      503,
      'Cloudinary image storage is not configured.'
    );
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name: cloudinaryCloudName,
      api_key: cloudinaryApiKey,
      api_secret: cloudinaryApiSecret,
      secure: true
    });
    isConfigured = true;
  }

  return cloudinary;
}
