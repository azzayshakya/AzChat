const multer = require("multer");
const { MAX_FILE_SIZE_BYTES } = require("../config/uploadConfig");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter(req, file, cb) {
    // Accepts all file types
    cb(null, true);
  },
});

module.exports = upload;
