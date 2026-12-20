const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../Configs/cloudinary");

const logProfileImageError = (stage, user, file, error) => {
  const redactSignature = (value) =>
    typeof value === "string"
      ? value.replace(/Invalid Signature [a-f\d]+/gi, "Invalid Signature [redacted]")
      : value;
  const details =
    error instanceof Error
      ? {
          name: error.name,
          message: redactSignature(error.message),
          stack: redactSignature(error.stack),
          code: error.code,
          httpCode: error.http_code,
        }
      : {
          name: typeof error?.name === "string" ? error.name : undefined,
          message: redactSignature(
            typeof error?.message === "string" ? error.message : String(error)
          ),
          code: error?.code,
          httpCode: error?.http_code,
        };

  console.error(`Profile image ${stage} failed`, {
    userId: user?._id ? String(user._id) : undefined,
    requestFieldNames: file?.fieldname ? [file.fieldname] : [],
    mimeType: file?.mimetype,
    size: file?.size,
    error: details,
  });
};

const setProfileImage = async (
  user,
  file,
  { upload = uploadToCloudinary, destroy = deleteFromCloudinary } = {}
) => {
  let uploaded;
  try {
    uploaded = await upload(file.buffer);
  } catch (error) {
    logProfileImageError("Cloudinary upload", user, file, error);
    throw error;
  }
  if (!uploaded?.secure_url || !uploaded.public_id) {
    throw new Error("Cloudinary returned incomplete image metadata.");
  }
  const previousPublicId = user.profilePicPublicId;
  user.profilePic = uploaded.secure_url;
  user.profilePicPublicId = uploaded.public_id;

  try {
    await user.save();
  } catch (error) {
    logProfileImageError("MongoDB profile reference save", user, file, error);
    try {
      await destroy(uploaded.public_id);
    } catch (cleanupError) {
      console.error("Could not clean up an unreferenced profile image:", cleanupError.message);
    }
    throw error;
  }

  if (previousPublicId && previousPublicId !== uploaded.public_id) {
    try {
      await destroy(previousPublicId);
    } catch (error) {
      console.error("Could not clean up a replaced profile image:", error.message);
      return "Profile updated, but the previous image could not be removed from Cloudinary.";
    }
  }
  return null;
};

const removeProfileImage = async (
  user,
  { destroy = deleteFromCloudinary } = {}
) => {
  const previousPublicId = user.profilePicPublicId;
  user.profilePic = "";
  user.profilePicPublicId = "";
  await user.save();

  if (!previousPublicId) return null;
  try {
    await destroy(previousPublicId);
  } catch (error) {
    console.error("Could not clean up a removed profile image:", error.message);
    return "Profile image was removed, but its Cloudinary file could not be deleted.";
  }
  return null;
};

module.exports = { setProfileImage, removeProfileImage };
