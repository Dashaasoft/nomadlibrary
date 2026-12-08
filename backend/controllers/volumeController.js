const Volume = require("../models/Volume");
const Book = require("../models/Book");
const Notification = require("../models/Notification");
const { countUploadedPdf, countPdfUrl } = require("../utils/pdfPages");
const { announceBook, announceVolume } = require("../utils/notify");
const fs = require("fs");
const path = require("path");

const removePdf = (url) => {
  if (!url) return;

  const filename = path.basename(url);
  const filePath = path.join(__dirname, "../uploads/books", filename);

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

const removeCover = (url) => {
  if (!url) return;

  const filename = path.basename(url);
  const filePath = path.join(__dirname, "../uploads/covers", filename);

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// upload.fields() ашигладаг тул файлуудыг талбараар нь авна
const uploadedFile = (req, field) => req.files?.[field]?.[0] || null;

// CREATE VOLUME
exports.createVolume = async (req, res) => {
  const pdfFile = uploadedFile(req, "pdf");
  const cover = uploadedFile(req, "image");

  try {
    const { book, volumeNumber, title } = req.body;

    if (!book || !volumeNumber || !title || !pdfFile) {
      removePdf(pdfFile && `/uploads/books/${pdfFile.filename}`);
      removeCover(cover && `/uploads/covers/${cover.filename}`);

      return res.status(400).json({
        success: false,
        message: "Book ID, volume number, title and PDF are required",
      });
    }

    const parentBook = await Book.findById(book);

    if (!parentBook) {
      removePdf(pdfFile && `/uploads/books/${pdfFile.filename}`);
      removeCover(cover && `/uploads/covers/${cover.filename}`);

      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    // Бие даасан номын PDF-ийг зөвхөн номын мэдээлэл дотор удирдана
    if (parentBook.bookType === "single") {
      removePdf(`/uploads/books/${pdfFile.filename}`);
      removeCover(cover && `/uploads/covers/${cover.filename}`);

      return res.status(400).json({
        success: false,
        message:
          "Бие даасан номд боть нэмэх боломжгүй. Номын төрлийг «Боть ном» болгосны дараа нэмнэ үү.",
      });
    }

    const volume = await Volume.create({
      book,
      volumeNumber: Number(volumeNumber),
      title,
      price: Number(req.body.price || 0),
      previewPages: Number(req.body.previewPages ?? 10),
      // PDF-ээс хуудасны тоог автоматаар тоолно
      totalPages:
        (await countUploadedPdf(pdfFile)) || Number(req.body.totalPages || 0),
      pdfUrl: `/uploads/books/${pdfFile.filename}`,
      pdfOriginalName: pdfFile.originalname,
      pdfSize: pdfFile.size,
      image: cover ? `/uploads/covers/${cover.filename}` : "",
    });

    // Эхний боть бол "шинэ ном", дараагийнх бол "шинэ боть" мэдэгдэл
    if (volume.isPublished) {
      const publishedCount = await Volume.countDocuments({
        book: parentBook._id,
        isPublished: true,
      });

      if (publishedCount <= 1) {
        await announceBook(parentBook, req.user.id);
      } else {
        await announceVolume(parentBook, volume, req.user.id);
      }
    }

    res.status(201).json({
      success: true,
      message: "Volume uploaded successfully",
      data: volume,
    });
  } catch (error) {
    if (pdfFile) {
      removePdf(`/uploads/books/${pdfFile.filename}`);
    }

    if (cover) {
      removeCover(`/uploads/covers/${cover.filename}`);
    }

    res.status(400).json({
      success: false,
      message:
        error.code === 11000
          ? "Энэ боть аль хэдийн бүртгэгдсэн байна"
          : error.message,
    });
  }
};

// GET VOLUMES BY BOOK
exports.getVolumesByBook = async (req, res) => {
  try {
    const book = await Book.findOne({
      _id: req.params.bookId,
      isPublished: true,
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    const volumes = await Volume.find({
      book: req.params.bookId,
      isPublished: true,
    })
      .select("-pdfUrl")
      .sort({ volumeNumber: 1 });

    res.json({
      success: true,
      count: volumes.length,
      data: volumes,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// GET SINGLE VOLUME
exports.getVolumeById = async (req, res) => {
  try {
    const volume = await Volume.findOne({
      _id: req.params.id,
      isPublished: true,
    })
      .select("-pdfUrl")
      .populate("book", "title author image");

    if (!volume) {
      return res.status(404).json({
        success: false,
        message: "Volume not found",
      });
    }

    res.json({
      success: true,
      data: volume,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE VOLUME
exports.updateVolume = async (req, res) => {
  const pdfFile = uploadedFile(req, "pdf");
  const cover = uploadedFile(req, "image");

  try {
    const volume = await Volume.findById(req.params.id);

    if (!volume) {
      if (pdfFile) {
        removePdf(`/uploads/books/${pdfFile.filename}`);
      }

      if (cover) {
        removeCover(`/uploads/covers/${cover.filename}`);
      }

      return res.status(404).json({
        success: false,
        message: "Volume not found",
      });
    }

    const oldPdf = volume.pdfUrl;
    const oldImage = volume.image;
    const wasPublished = volume.isPublished;

    if (req.body.title !== undefined) {
      volume.title = req.body.title;
    }

    if (req.body.volumeNumber !== undefined) {
      volume.volumeNumber = Number(req.body.volumeNumber);
    }

    if (req.body.price !== undefined) {
      volume.price = Number(req.body.price || 0);
    }

    if (req.body.previewPages !== undefined) {
      volume.previewPages = Number(req.body.previewPages ?? 10);
    }

    if (req.body.isPublished !== undefined) {
      volume.isPublished = req.body.isPublished === "true";
    }

    if (pdfFile) {
      volume.pdfUrl = `/uploads/books/${pdfFile.filename}`;
      volume.pdfOriginalName = pdfFile.originalname;
      volume.pdfSize = pdfFile.size;
      // Шинэ PDF орсон бол хуудасны тоог дахин тоолно
      volume.totalPages =
        (await countUploadedPdf(pdfFile)) || volume.totalPages || 0;
    } else if (!volume.totalPages) {
      // Хуучин бичлэгт хуудасны тоо байхгүй бол одоогийн PDF-ээс тоолно
      volume.totalPages = await countPdfUrl(volume.pdfUrl);
    }

    if (cover) {
      volume.image = `/uploads/covers/${cover.filename}`;
    }

    await volume.save();

    if (pdfFile) {
      removePdf(oldPdf);
    }

    if (cover && oldImage) {
      removeCover(oldImage);
    }

    // Ноорогоос нийтлэгдсэн ботийг хэрэглэгчдэд мэдэгдэнэ
    if (!wasPublished && volume.isPublished) {
      const parentBook = await Book.findById(volume.book).select(
        "title author",
      );
      const otherPublished = await Volume.countDocuments({
        book: volume.book,
        isPublished: true,
        _id: { $ne: volume._id },
      });

      if (parentBook) {
        if (otherPublished === 0) {
          await announceBook(parentBook, req.user.id);
        } else {
          await announceVolume(parentBook, volume, req.user.id);
        }
      }
    }

    res.json({
      success: true,
      message: "Volume updated successfully",
      data: volume,
    });
  } catch (error) {
    if (pdfFile) {
      removePdf(`/uploads/books/${pdfFile.filename}`);
    }

    if (cover) {
      removeCover(`/uploads/covers/${cover.filename}`);
    }

    res.status(400).json({
      success: false,
      message:
        error.code === 11000
          ? "Энэ боть аль хэдийн бүртгэгдсэн байна"
          : error.message,
    });
  }
};

// DELETE VOLUME
exports.deleteVolume = async (req, res) => {
  try {
    const volume = await Volume.findById(req.params.id);

    if (!volume) {
      return res.status(404).json({
        success: false,
        message: "Volume not found",
      });
    }

    removePdf(volume.pdfUrl);
    removeCover(volume.image);

    await Notification.deleteMany({ volume: volume._id });
    await volume.deleteOne();

    res.json({
      success: true,
      message: "Volume deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = exports;
