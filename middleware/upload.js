// middleware/upload.js
const multer = require("multer");
const multerS3 = require("multer-s3");
const s3 = require("../config/s3");
const config = require("../config");

const upload = multer({
  storage: multerS3({
    s3,
    bucket: config.AWS_S3_BUCKET_NAME,

    metadata: (req, file, cb) => {
      cb(null, { fieldName: file.fieldname });
    },
    key: (req, file, cb) => {
      const timestamp = Date.now();
      cb(null, `uploads/${timestamp}-${file.originalname}`);
    },
  }),
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
});


module.exports = upload;
