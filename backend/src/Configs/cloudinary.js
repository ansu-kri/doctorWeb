const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_API_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ensureCloudinaryConfiguration = () => {
  if (
    !process.env.CLOUDINARY_API_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    throw new Error("Cloudinary is not configured on the backend.");
  }
};

const redactCloudinarySignature = (value) =>
  typeof value === "string"
    ? value.replace(/Invalid Signature [a-f\d]+/gi, "Invalid Signature [redacted]")
    : value;

const normalizeCloudinaryError = (error) => {
  if (error instanceof Error) {
    const message = redactCloudinarySignature(error.message);
    if (message === error.message) return error;
    const normalized = new Error(message);
    normalized.name = error.name;
    normalized.stack = redactCloudinarySignature(error.stack);
    if (error.code !== undefined) normalized.code = error.code;
    if (error.http_code !== undefined) normalized.http_code = error.http_code;
    return normalized;
  }

  const details = error && typeof error === "object" ? error : {};
  const nestedError =
    details.error && typeof details.error === "object" ? details.error : {};
  const message =
    (typeof details.message === "string" && details.message) ||
    (typeof nestedError.message === "string" && nestedError.message) ||
    (typeof error === "string" && error) ||
    "Cloudinary image upload failed.";
  const normalized = new Error(redactCloudinarySignature(message));
  if (typeof details.name === "string") normalized.name = details.name;
  if (details.code !== undefined) normalized.code = details.code;
  if (details.http_code !== undefined) normalized.http_code = details.http_code;
  return normalized;
};

const uploadToCloudinary = async (fileBuffer, options = {}) => {
  ensureCloudinaryConfiguration();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "medicare/profiles",
        resource_type: "image",
        ...options,
      },
      (error, result) => {
        if (error) return reject(normalizeCloudinaryError(error));
        if (!result?.secure_url || !result.public_id) {
          return reject(new Error("Cloudinary returned incomplete image metadata."));
        }
        return resolve(result);
      }
    );
    uploadStream.end(fileBuffer);
  });
};

const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return { result: "not found" };
  ensureCloudinaryConfiguration();
  return cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });
};

module.exports = {
  cloudinary,
  uploadToCloudinary,
  deleteFromCloudinary,
  ensureCloudinaryConfiguration,
  normalizeCloudinaryError,
};