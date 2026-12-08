const SavedBook = require("../models/SavedBook");
const Book = require("../models/Book");
const Volume = require("../models/Volume");

// Жагсаалтад ботийн тоо, үнэ харуулахын тулд ботиудыг нэгтгэнэ
const withVolumes = async (books) => {
  if (!books.length) return [];

  const bookIds = books.map((book) => book._id);

  const volumeData = await Volume.aggregate([
    {
      $match: {
        book: { $in: bookIds },
        isPublished: true,
      },
    },
    {
      $group: {
        _id: "$book",
        count: { $sum: 1 },
        volumes: {
          $push: {
            _id: "$_id",
            book: "$book",
            volumeNumber: "$volumeNumber",
            title: "$title",
            pdfOriginalName: "$pdfOriginalName",
            pdfSize: "$pdfSize",
            image: "$image",
            price: "$price",
            previewPages: "$previewPages",
            totalPages: "$totalPages",
            isPublished: "$isPublished",
          },
        },
      },
    },
  ]);

  const volumeMap = new Map(
    volumeData.map((item) => [item._id.toString(), item]),
  );

  return books.map((book) => {
    const entry = volumeMap.get(book._id.toString());

    return {
      ...book,
      volumeCount: entry?.count || 0,
      volumes: entry?.volumes || [],
    };
  });
};

// GET MY SAVED BOOKS
exports.getSavedBooks = async (req, res) => {
  try {
    const saved = await SavedBook.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    if (!saved.length) {
      return res.json({ success: true, count: 0, data: [] });
    }

    const ids = saved.map((item) => item.book);
    const books = await Book.find({
      _id: { $in: ids },
      isPublished: true,
    }).lean();

    const bookMap = new Map(books.map((book) => [String(book._id), book]));
    // Хадгалсан дарааллаар нь буцаана
    const ordered = ids.map((id) => bookMap.get(String(id))).filter(Boolean);

    res.json({
      success: true,
      count: ordered.length,
      data: await withVolumes(ordered),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET SAVED BOOK IDS (товчны төлөвийг тодорхойлоход)
exports.getSavedIds = async (req, res) => {
  try {
    const saved = await SavedBook.find({ user: req.user.id })
      .select("book")
      .lean();

    res.json({
      success: true,
      data: saved.map((item) => String(item.book)),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// SAVE BOOK
exports.saveBook = async (req, res) => {
  try {
    const book = await Book.findOne({
      _id: req.params.bookId,
      isPublished: true,
    }).select("_id");

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    await SavedBook.updateOne(
      { user: req.user.id, book: book._id },
      { $setOnInsert: { user: req.user.id, book: book._id } },
      { upsert: true },
    );

    res.status(201).json({
      success: true,
      message: "Номыг дараа уншихаар хадгаллаа",
      data: { book: book._id },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// REMOVE SAVED BOOK
exports.removeSavedBook = async (req, res) => {
  try {
    const saved = await SavedBook.findOneAndDelete({
      user: req.user.id,
      book: req.params.bookId,
    });

    if (!saved) {
      return res.status(404).json({
        success: false,
        message: "Хадгалсан ном олдсонгүй",
      });
    }

    res.json({
      success: true,
      message: "Ном хадгалснаас хасагдлаа",
      data: { book: saved.book },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
