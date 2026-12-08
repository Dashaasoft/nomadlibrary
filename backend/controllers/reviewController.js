const Review = require("../models/Review");
const Book = require("../models/Book");
const Volume = require("../models/Volume");
const Purchase = require("../models/Purchase");
const ReviewVote = require("../models/ReviewVote");
const ReviewReport = require("../models/ReviewReport");

const REPORT_REASONS = ["spam", "abuse", "offtopic", "other"];

const summaryOf = (reviews) => {
  const count = reviews.length;
  const sum = reviews.reduce((total, review) => total + (review.rating || 0), 0);

  return {
    count,
    average: count ? Number((sum / count).toFixed(1)) : 0,
  };
};

// Сэтгэгдэл үлдээхийн тулд тухайн номын дор хаяж нэг ботийг
// унших эрхтэй (үнэгүй боть эсвэл худалдан авсан) байх шаардлагатай
const canReviewBook = async (user, book) => {
  if (!user) return false;
  if (user.role === "admin") return true;

  const volumes = await Volume.find({
    book: book._id,
    isPublished: true,
  }).select("price");

  if (!volumes.length) return false;

  const bookPrice = Number(book.price) || 0;
  const free = volumes.some(
    (volume) => (Number(volume.price) > 0 ? Number(volume.price) : bookPrice) <= 0,
  );

  if (free) return true;

  return Boolean(
    await Purchase.exists({
      user: user.id,
      book: book._id,
      paymentStatus: { $ne: "refunded" },
    }),
  );
};

// GET BOOK REVIEWS — унших нээлттэй, нэвтэрсэн бол өөрийн саналаа харуулна
exports.getBookReviews = async (req, res) => {
  try {
    const book = await Book.findById(req.params.bookId).select("_id price");

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    const reviews = await Review.find({
      book: book._id,
      // Админаас нуусан сэтгэгдлийг нийтэд харуулахгүй
      isHidden: { $ne: true },
    })
      .populate("user", "name")
      .sort({ updatedAt: -1 })
      .lean();

    const ids = reviews.map((review) => review._id);
    const authorIds = reviews
      .map((review) => review.user?._id)
      .filter(Boolean);

    const [voteData, myVotes, purchases, canReview] = await Promise.all([
      ReviewVote.aggregate([
        { $match: { review: { $in: ids } } },
        { $group: { _id: "$review", count: { $sum: 1 } } },
      ]),
      req.user && ids.length
        ? ReviewVote.find({ review: { $in: ids }, user: req.user.id }).lean()
        : [],
      authorIds.length
        ? Purchase.find({
            book: book._id,
            user: { $in: authorIds },
            paymentStatus: { $ne: "refunded" },
          })
            .select("user")
            .lean()
        : [],
      canReviewBook(req.user, book),
    ]);

    const voteMap = new Map(
      voteData.map((row) => [String(row._id), row.count]),
    );
    const mine = new Set(myVotes.map((vote) => String(vote.review)));
    const buyers = new Set(purchases.map((item) => String(item.user)));

    const data = reviews.map((review) => ({
      ...review,
      helpfulCount: voteMap.get(String(review._id)) || 0,
      iVoted: mine.has(String(review._id)),
      // "Худалдан авсан" тэмдэг
      verified: buyers.has(String(review.user?._id)),
    }));

    res.json({
      success: true,
      ...summaryOf(reviews),
      access: { canReview, loggedIn: Boolean(req.user) },
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// CREATE OR UPDATE MY REVIEW
exports.saveReview = async (req, res) => {
  try {
    const book = await Book.findById(req.params.bookId).select("_id price");

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    if (!(await canReviewBook(req.user, book))) {
      return res.status(403).json({
        success: false,
        message:
          "Сэтгэгдэл үлдээхийн тулд эхлээд энэ номын дор хаяж нэг ботийг уншина уу",
      });
    }

    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || "").trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Үнэлгээг 1-5 одны хооронд сонгоно уу",
      });
    }

    if (comment.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Сэтгэгдэл 1000 тэмдэгтээс хэтрэхгүй байна",
      });
    }

    const review = await Review.findOneAndUpdate(
      { book: book._id, user: req.user.id },
      { rating, comment },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    ).populate("user", "name");

    res.json({
      success: true,
      message: "Сэтгэгдэл хадгалагдлаа",
      data: review,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE MY REVIEW
exports.deleteMyReview = async (req, res) => {
  try {
    const review = await Review.findOneAndDelete({
      book: req.params.bookId,
      user: req.user.id,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Сэтгэгдэл олдсонгүй",
      });
    }

    await Promise.all([
      ReviewVote.deleteMany({ review: review._id }),
      ReviewReport.deleteMany({ review: review._id }),
    ]);

    res.json({
      success: true,
      message: "Сэтгэгдэл устгагдлаа",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// POST /reviews/:reviewId/helpful — "Тус болсон" санал (toggle)
exports.voteHelpful = async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId).select(
      "user isHidden",
    );

    if (!review || review.isHidden) {
      return res
        .status(404)
        .json({ success: false, message: "Сэтгэгдэл олдсонгүй" });
    }

    if (String(review.user) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: "Өөрийн сэтгэгдэлд санал өгөх боломжгүй",
      });
    }

    const existing = await ReviewVote.findOne({
      review: review._id,
      user: req.user.id,
    });

    if (existing) await existing.deleteOne();
    else await ReviewVote.create({ review: review._id, user: req.user.id });

    const helpfulCount = await ReviewVote.countDocuments({
      review: review._id,
    });

    res.json({
      success: true,
      data: { voted: !existing, helpfulCount },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// POST /reviews/:reviewId/report — зохисгүй сэтгэгдлийг мэдэгдэх
exports.reportReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId).select(
      "user isHidden",
    );

    if (!review || review.isHidden) {
      return res
        .status(404)
        .json({ success: false, message: "Сэтгэгдэл олдсонгүй" });
    }

    if (String(review.user) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: "Өөрийн сэтгэгдлийг мэдэгдэх боломжгүй",
      });
    }

    const reason = REPORT_REASONS.includes(req.body.reason)
      ? req.body.reason
      : "other";
    const note = String(req.body.note || "").trim().slice(0, 500);

    try {
      await ReviewReport.create({
        review: review._id,
        user: req.user.id,
        reason,
        note,
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: "Та энэ сэтгэгдлийг аль хэдийн мэдэгдсэн байна",
        });
      }
      throw error;
    }

    res.status(201).json({
      success: true,
      message: "Мэдэгдэл илгээгдлээ. Админ удахгүй шалгана.",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
