import multer from "multer";

const MAX_PROFILE_PICTURE_BYTES = 2.5 * 1024 * 1024; // 2.5 MB
const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];

class InvalidImageTypeError extends Error {
  constructor() {
    super("Only PNG, JPEG, WebP or GIF images are allowed");
    this.name = "InvalidImageTypeError";
  }
}

class InvalidMultipartError extends Error {
  constructor(message = "Invalid multipart upload payload") {
    super(message);
    this.name = "InvalidMultipartError";
  }
}

const MULTER_ERROR_MESSAGES = {
  LIMIT_FILE_SIZE: "Profile picture must be smaller than 2.5 MB",
  LIMIT_FILE_COUNT: "Only one file can be uploaded",
  LIMIT_UNEXPECTED_FILE: "Unexpected upload field",
};

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function hasSupportedImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer)) return false;

  const isPng =
    buffer.length >= PNG_SIGNATURE.length &&
    PNG_SIGNATURE.every((byte, index) => buffer[index] === byte);
  if (isPng) return true;

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  if (isJpeg) return true;

  const gifHeader = buffer.length >= 6 ? buffer.subarray(0, 6).toString("ascii") : "";
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") return true;

  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
  return isWebp;
}

// Store the file in memory as a Buffer so it can be streamed to Cloudinary.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PROFILE_PICTURE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new InvalidImageTypeError());
  },
});

const singleProfilePicture = upload.single("profilePic");

// Wrap multer so malformed multipart/Busboy errors become clean 400 JSON errors,
// and verify the buffered file's magic bytes match an allowed image format.
export function uploadProfilePicture(req, res, next) {
  singleProfilePicture(req, res, (error) => {
    if (error) {
      if (
        error instanceof multer.MulterError ||
        error instanceof InvalidImageTypeError
      ) {
        return next(error);
      }
      return next(new InvalidMultipartError());
    }

    if (req.file && !hasSupportedImageSignature(req.file.buffer)) {
      return next(new InvalidImageTypeError());
    }

    return next();
  });
}

export function handleUploadErrors(error, _req, res, next) {
  if (
    error instanceof InvalidImageTypeError ||
    error instanceof InvalidMultipartError
  ) {
    return res.status(400).json({ message: error.message });
  }

  if (!(error instanceof multer.MulterError)) {
    return next(error);
  }

  const message =
    MULTER_ERROR_MESSAGES[error.code] ??
    (error.message || "Invalid file upload");

  return res.status(400).json({ message });
}
