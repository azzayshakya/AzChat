const sharp = require("sharp");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const {
  MAX_FILE_SIZE_MB,
  MAX_FILE_SIZE_BYTES,
} = require("../config/uploadConfig");

// ─── Upload folder paths ──────────────────────────────────────────────────────
const UPLOAD_ROOT = path.join(__dirname, "..", "..", "db", "uploads");

const UPLOAD_DIRS = {
  image: path.join(UPLOAD_ROOT, "images"),
  video: path.join(UPLOAD_ROOT, "videos"),
  audio: path.join(UPLOAD_ROOT, "audio"),
  pdf: path.join(UPLOAD_ROOT, "documents"),
  document: path.join(UPLOAD_ROOT, "documents"),
  spreadsheet: path.join(UPLOAD_ROOT, "documents"),
  presentation: path.join(UPLOAD_ROOT, "documents"),
  archive: path.join(UPLOAD_ROOT, "others"),
  file: path.join(UPLOAD_ROOT, "others"),
};

// Create all directories on startup
function ensureUploadDirs() {
  Object.values(UPLOAD_DIRS).forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
}
ensureUploadDirs();

// ─── Validate ─────────────────────────────────────────────────────────────────
function validateFile(file) {
  if (!file) return "No file provided";
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File too large. Max size is ${MAX_FILE_SIZE_MB}MB`;
  }
  // Allow all file types
  return null;
}

// ─── Category ─────────────────────────────────────────────────────────────────
function getFileCategory(mimetype = "", originalname = "") {
  const ext = path.extname(originalname).toLowerCase();

  if (mimetype.startsWith("image/")) return "image";
  if (mimetype.startsWith("video/")) return "video";
  if (mimetype.startsWith("audio/")) return "audio";
  if (mimetype === "application/pdf" || ext === ".pdf") return "pdf";

  // Documents
  if (
    mimetype.includes("word") ||
    mimetype.includes("document") ||
    [".doc", ".docx", ".odt", ".rtf", ".txt"].includes(ext)
  ) {
    return "document";
  }

  // Spreadsheets (including .ods, .csv, excel)
  if (
    mimetype.includes("sheet") ||
    mimetype.includes("excel") ||
    mimetype.includes("opendocument.spreadsheet") ||
    mimetype === "text/csv" ||
    [".xls", ".xlsx", ".ods", ".csv"].includes(ext)
  ) {
    return "spreadsheet";
  }

  // Presentations
  if (
    mimetype.includes("presentation") ||
    mimetype.includes("powerpoint") ||
    [".ppt", ".pptx", ".odp"].includes(ext)
  ) {
    return "presentation";
  }

  // Archives
  if (
    mimetype.includes("zip") ||
    mimetype.includes("rar") ||
    mimetype.includes("7z") ||
    mimetype.includes("tar") ||
    mimetype.includes("gzip") ||
    [".zip", ".rar", ".7z", ".tar", ".gz"].includes(ext)
  ) {
    return "archive";
  }

  return "file";
}

// ─── Save file to disk — returns { url, mimetype, size } ─────────────────────
async function saveFileToDisk(file) {
  const category = getFileCategory(file.mimetype, file.originalname);
  const saveDir = UPLOAD_DIRS[category] || UPLOAD_DIRS.file;

  let buffer = file.buffer;
  let mimetype = file.mimetype || "application/octet-stream";
  let ext = path.extname(file.originalname) || "";

  // Optimize raster images → WebP (Skip SVG and non-raster formats)
  const isRasterImage = ["image/jpeg", "image/png", "image/webp"].includes(
    mimetype,
  );
  if (isRasterImage) {
    try {
      buffer = await sharp(buffer)
        .resize({
          width: 1920,
          height: 1920,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 80 })
        .toBuffer();
      mimetype = "image/webp";
      ext = ".webp";
    } catch (err) {
      console.warn(
        "Sharp image processing skipped/failed, saving original:",
        err.message,
      );
    }
  }

  // Unique filename: timestamp-randomhex.ext
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const filepath = path.join(saveDir, filename);

  fs.writeFileSync(filepath, buffer);

  const urlPath =
    "/uploads/" + path.relative(UPLOAD_ROOT, filepath).replace(/\\/g, "/");

  return { url: urlPath, mimetype, size: buffer.length };
}

// ─── Delete file from disk ────────────────────────────────────────────────────
function deleteFileFromDisk(urlPath) {
  try {
    if (!urlPath) return;
    const relative = urlPath.replace(/^\/uploads\//, "");
    const filepath = path.join(UPLOAD_ROOT, relative);
    if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
  } catch (err) {
    console.error("[deleteFileFromDisk]", err.message);
  }
}

module.exports = {
  validateFile,
  saveFileToDisk,
  deleteFileFromDisk,
  getFileCategory,
};
