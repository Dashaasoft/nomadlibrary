// PDF файлын хуудасны тоог автоматаар тодорхойлох туслах функцууд
const fs = require("fs/promises");
const path = require("path");
const { PDFDocument } = require("pdf-lib");

const BOOKS_DIR = path.join(__dirname, "../uploads/books");

// Файлын бүтэн замаар хуудасны тоог тоолно
const countPdfFile = async (filePath) => {
  try {
    const bytes = await fs.readFile(filePath);
    const pdf = await PDFDocument.load(bytes, {
      updateMetadata: false,
      ignoreEncryption: true,
    });

    return pdf.getPageCount();
  } catch (error) {
    console.error(
      "PDF page count failed:",
      path.basename(filePath),
      error.message,
    );

    return 0;
  }
};

// Multer-ийн хадгалсан файлаар тоолно
const countUploadedPdf = (file) =>
  file ? countPdfFile(path.join(BOOKS_DIR, file.filename)) : Promise.resolve(0);

// Хадгалагдсан PDF-ийн URL-аар тоолно (/uploads/books/xxx.pdf)
const countPdfUrl = (pdfUrl) =>
  pdfUrl
    ? countPdfFile(path.join(BOOKS_DIR, path.basename(pdfUrl)))
    : Promise.resolve(0);

module.exports = { countPdfFile, countUploadedPdf, countPdfUrl };
