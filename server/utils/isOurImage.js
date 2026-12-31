import { env } from "../config/env.js";

// Only images uploaded to our own Cloudinary account are accepted.
export function isOurImage(url) {
  const prefix = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
  return url.startsWith(prefix) && url.length <= 500;
}