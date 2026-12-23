// Change default MB here, or override it in your .env via MAX_FILE_SIZE_MB=200
const MAX_FILE_SIZE_MB = Number(process.env.MAX_FILE_SIZE_MB) || 200;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

module.exports = {
  MAX_FILE_SIZE_MB,
  MAX_FILE_SIZE_BYTES,
};
