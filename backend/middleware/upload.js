const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const booksDir = path.join(__dirname, "../uploads/books");
const coversDir = path.join(__dirname, "../uploads/covers");
const avatarsDir = path.join(__dirname, "../uploads/avatars");

fs.mkdirSync(booksDir, { recursive: true });
fs.mkdirSync(coversDir, { recursive: true });
fs.mkdirSync(avatarsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === "pdf") {
      cb(null, booksDir);
    } else if (file.fieldname === "image") {
      cb(null, coversDir);
    } else if (file.fieldname === "avatar") {
      cb(null, avatarsDir);
    } else {
      cb(new Error("Invalid file field"));
    }
  },

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (file.fieldname === "pdf") {
    if (ext === ".pdf" && file.mimetype === "application/pdf") {
      return cb(null, true);
    }
    return cb(new Error("Зөвхөн PDF файл зөвшөөрнө."));
  }

  if (file.fieldname === "image" || file.fieldname === "avatar") {
    const allowed = [".jpg", ".jpeg", ".png", ".webp"];

    if (allowed.includes(ext) && file.mimetype.startsWith("image/")) {
      return cb(null, true);
    }
    return cb(new Error("Зөвхөн JPG, PNG, WEBP зураг зөвшөөрнө."));
  }

  cb(new Error("Буруу файлын төрөл"));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 150 * 1024 * 1024,
  },
});

// Профайлын аватар: жижиг хэмжээтэй зураг
upload.avatar = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

module.exports = upload;
