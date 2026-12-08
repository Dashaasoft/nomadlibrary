const User = require("../models/User");
const Book = require("../models/Book");
const Volume = require("../models/Volume");
const Purchase = require("../models/Purchase");
const ReadingProgress = require("../models/ReadingProgress");
const SavedBook = require("../models/SavedBook");
const Review = require("../models/Review");
const ReviewReport = require("../models/ReviewReport");
const Coupon = require("../models/Coupon");

const PAID_MATCH = {
  $or: [
    { paymentStatus: "paid" },
    { paymentStatus: { $exists: false } },
    { paymentStatus: null },
  ],
};

const PAYMENT_STATUSES = ["paid", "pending", "failed", "refunded"];
const PAYMENT_METHODS = ["qpay", "socialpay", "bank", "manual", "free"];

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const startOfMonth = () => {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date;
};

const daysAgo = (days) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const lastMonths = (count) => {
  const now = new Date();
  const months = [];

  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    months.push({
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      label: `${date.getMonth() + 1}/${String(date.getFullYear()).slice(2)}`,
    });
  }

  return months;
};

const withSeriesValues = (rows, months) =>
  months.map((month) => {
    const row = rows.find(
      (item) => item._id.year === month.year && item._id.month === month.month,
    );
    return { ...month, value: row?.total || 0 };
  });

const normalizePayment = (payment) => ({
  ...payment,
  paymentMethod: payment.paymentMethod || "manual",
  paymentStatus: payment.paymentStatus || "paid",
  transactionId:
    payment.transactionId || `LEGACY-${String(payment._id).slice(-6).toUpperCase()}`,
  paidAt: payment.paidAt || payment.createdAt,
});

const publicUserRow = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status || "active",
  avatar: user.avatar || "",
  createdAt: user.createdAt,
  hasGoogle: Boolean(user.googleId),
});

// ХҮЧИНТЭЙ ТӨЛБӨРИЙН ФИЛЬТЕР (хайлт, төлөв, арга)
const buildPaymentFilter = async (query) => {
  const filter = {};
  const search = String(query.search || "").trim();
  const status = String(query.status || "");
  const method = String(query.method || "");

  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const [userIds, bookIds] = await Promise.all([
      User.find({ $or: [{ name: regex }, { email: regex }] })
        .select("_id")
        .lean(),
      Book.find({ title: regex }).select("_id").lean(),
    ]);

    filter.$or = [
      { user: { $in: userIds.map((row) => row._id) } },
      { book: { $in: bookIds.map((row) => row._id) } },
      { transactionId: regex },
      { payerName: regex },
      { bank: regex },
    ];
  }

  if (PAYMENT_STATUSES.includes(status)) {
    filter.paymentStatus = status === "paid" ? { $in: ["paid", null] } : status;
  }

  if (PAYMENT_METHODS.includes(method)) filter.paymentMethod = method;

  return filter;
};

// ХЯНАЛТЫН САМБАР
exports.getStats = async (req, res) => {
  try {
    const [users, books, volumes, purchases, revenue, today, month, activeReaderIds] =
      await Promise.all([
        User.countDocuments(),
        Book.countDocuments(),
        Volume.countDocuments(),
        Purchase.countDocuments(),
        Purchase.aggregate([
          { $match: PAID_MATCH },
          { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
        ]),
        Purchase.aggregate([
          { $match: { ...PAID_MATCH, createdAt: { $gte: startOfToday() } } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        Purchase.aggregate([
          { $match: { ...PAID_MATCH, createdAt: { $gte: startOfMonth() } } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        ReadingProgress.distinct("user", { updatedAt: { $gte: daysAgo(30) } }),
      ]);

    const [revenueRows, signupRows, topBooks, latestUsers, latestPayments] =
      await Promise.all([
        Purchase.aggregate([
          { $match: PAID_MATCH },
          {
            $group: {
              _id: {
                year: { $year: { $ifNull: ["$paidAt", "$createdAt"] } },
                month: { $month: { $ifNull: ["$paidAt", "$createdAt"] } },
              },
              total: { $sum: "$amount" },
            },
          },
        ]),
        User.aggregate([
          {
            $group: {
              _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
              total: { $sum: 1 },
            },
          },
        ]),
        Purchase.aggregate([
          { $match: PAID_MATCH },
          { $group: { _id: "$book", sales: { $sum: 1 }, revenue: { $sum: "$amount" } } },
          { $sort: { sales: -1, revenue: -1 } },
          { $limit: 5 },
          {
            $lookup: {
              from: Book.collection.name,
              localField: "_id",
              foreignField: "_id",
              as: "bookDoc",
            },
          },
          { $unwind: { path: "$bookDoc", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 1,
              sales: 1,
              revenue: 1,
              title: "$bookDoc.title",
              author: "$bookDoc.author",
              image: "$bookDoc.image",
            },
          },
        ]),
        User.find()
          .sort({ createdAt: -1 })
          .limit(5)
          .select("name email avatar role status createdAt")
          .lean(),
        Purchase.find()
          .sort({ createdAt: -1 })
          .limit(5)
          .populate("user", "name email")
          .populate("book", "title")
          .populate("volume", "title volumeNumber")
          .lean(),
      ]);

    const months = lastMonths(12);

    res.json({
      success: true,
      data: {
        totals: {
          users,
          books,
          volumes,
          purchases,
          revenue: revenue[0]?.total || 0,
          paidPurchases: revenue[0]?.count || 0,
          todayRevenue: today[0]?.total || 0,
          monthRevenue: month[0]?.total || 0,
          activeReaders: activeReaderIds.length,
        },
        revenueSeries: withSeriesValues(revenueRows, months),
        signupSeries: withSeriesValues(signupRows, months),
        topBooks,
        latestUsers,
        latestPayments: latestPayments.map(normalizePayment),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ХЭРЭГЛЭГЧДИЙН ЖАГСААЛТ
exports.getUsers = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const role = String(req.query.role || "");
    const status = String(req.query.status || "");
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 10));

    const filter = {};

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }
    if (["user", "admin"].includes(role)) filter.role = role;
    if (["active", "blocked"].includes(status)) filter.status = status;

    const [total, rows] = await Promise.all([
      User.countDocuments(filter),
      User.aggregate([
        { $match: filter },
        { $sort: { createdAt: -1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        {
          $lookup: {
            from: Purchase.collection.name,
            localField: "_id",
            foreignField: "user",
            as: "purchases",
          },
        },
        {
          $lookup: {
            from: ReadingProgress.collection.name,
            localField: "_id",
            foreignField: "user",
            as: "progress",
          },
        },
        {
          $lookup: {
            from: SavedBook.collection.name,
            localField: "_id",
            foreignField: "user",
            as: "saved",
          },
        },
        {
          $addFields: {
            purchaseCount: { $size: "$purchases" },
            spent: { $sum: "$purchases.amount" },
            readingCount: { $size: "$progress" },
            completedCount: {
              $size: {
                $filter: {
                  input: "$progress",
                  as: "item",
                  cond: "$$item.isCompleted",
                },
              },
            },
            savedCount: { $size: "$saved" },
            lastRead: { $max: "$progress.updatedAt" },
          },
        },
        {
          $project: {
            name: 1,
            email: 1,
            role: 1,
            avatar: { $ifNull: ["$avatar", ""] },
            status: { $ifNull: ["$status", "active"] },
            createdAt: 1,
            updatedAt: 1,
            purchaseCount: 1,
            spent: 1,
            readingCount: 1,
            completedCount: 1,
            savedCount: 1,
            lastRead: 1,
          },
        },
      ]),
    ]);

    res.json({
      success: true,
      data: rows,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      total,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// НЭГ ХЭРЭГЛЭГЧИЙН ДЭЛГЭРЭНГҮЙ
exports.getUserDetail = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("+googleId");

    if (!user) {
      return res.status(404).json({ success: false, message: "Хэрэглэгч олдсонгүй" });
    }

    const [purchases, progress, savedCount, reviewCount] = await Promise.all([
      Purchase.find({ user: user._id })
        .populate("book", "title author image")
        .populate("volume", "title volumeNumber")
        .sort({ createdAt: -1 })
        .lean(),
      ReadingProgress.find({ user: user._id })
        .populate("book", "title author image")
        .populate("volume", "title volumeNumber totalPages")
        .sort({ updatedAt: -1 })
        .lean(),
      SavedBook.countDocuments({ user: user._id }),
      Review.countDocuments({ user: user._id }),
    ]);

    const payments = purchases.map(normalizePayment);
    const paid = payments.filter((item) => item.paymentStatus === "paid");

    res.json({
      success: true,
      data: {
        user: publicUserRow(user),
        purchases: payments,
        progress,
        summary: {
          purchaseCount: payments.length,
          totalSpent: paid.reduce((sum, item) => sum + (item.amount || 0), 0),
          readingCount: progress.length,
          completedCount: progress.filter((item) => item.isCompleted).length,
          savedCount,
          reviewCount,
        },
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ХЭРЭГЛЭГЧИЙН ЭРХ / ТӨЛӨВ ӨӨРЧЛӨХ
exports.updateUser = async (req, res) => {
  try {
    if (String(req.user.id) === String(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Өөрийн эрх, төлөвийг өөрчлөх боломжгүй",
      });
    }

    const patch = {};

    if (req.body?.role !== undefined) {
      if (!["user", "admin"].includes(req.body.role)) {
        return res.status(400).json({ success: false, message: "Эрх буруу байна" });
      }
      patch.role = req.body.role;
    }

    if (req.body?.status !== undefined) {
      if (!["active", "blocked"].includes(req.body.status)) {
        return res.status(400).json({ success: false, message: "Төлөв буруу байна" });
      }
      patch.status = req.body.status;
    }

    if (!Object.keys(patch).length) {
      return res.status(400).json({ success: false, message: "Өөрчлөх мэдээлэл ирээгүй" });
    }

    const user = await User.findByIdAndUpdate(req.params.id, patch, {
      new: true,
      runValidators: true,
    }).select("+googleId");

    if (!user) {
      return res.status(404).json({ success: false, message: "Хэрэглэгч олдсонгүй" });
    }

    res.json({
      success: true,
      message: "Хэрэглэгчийн мэдээлэл шинэчлэгдлээ",
      data: publicUserRow(user),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ТӨЛБӨРИЙН ЖАГСААЛТ
exports.getPayments = async (req, res) => {
  try {
    const filter = await buildPaymentFilter(req.query);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 10));

    const [total, items, grouped] = await Promise.all([
      Purchase.countDocuments(filter),
      Purchase.find(filter)
        .populate("user", "name email avatar")
        .populate("book", "title author image")
        .populate("volume", "title volumeNumber price")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Purchase.aggregate([
        { $match: filter },
        {
          $group: {
            _id: { $ifNull: ["$paymentStatus", "paid"] },
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = { paid: 0, pending: 0, failed: 0, refunded: 0, count: 0 };

    grouped.forEach((row) => {
      summary[row._id] = row.total;
      summary.count += row.count;
    });

    res.json({
      success: true,
      data: items.map(normalizePayment),
      summary,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      total,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ТӨЛБӨРИЙН ТӨЛӨВ / МЭДЭЭЛЭЛ ШИНЭЧЛЭХ
exports.updatePayment = async (req, res) => {
  try {
    const purchase = await Purchase.findById(req.params.id);

    if (!purchase) {
      return res.status(404).json({ success: false, message: "Төлбөр олдсонгүй" });
    }

    const { paymentStatus, paymentMethod, bank, payerName, transactionId } =
      req.body || {};

    if (paymentStatus !== undefined) {
      if (!PAYMENT_STATUSES.includes(paymentStatus)) {
        return res.status(400).json({ success: false, message: "Төлбөрийн төлөв буруу" });
      }

      purchase.paymentStatus = paymentStatus;

      if (paymentStatus === "paid") {
        purchase.paidAt = purchase.paidAt || new Date();
        purchase.refundedAt = undefined;
      }

      if (paymentStatus === "refunded") {
        purchase.refundedAt = new Date();
      }
    }

    if (paymentMethod !== undefined) {
      if (!PAYMENT_METHODS.includes(paymentMethod)) {
        return res.status(400).json({ success: false, message: "Төлбөрийн систем буруу" });
      }
      purchase.paymentMethod = paymentMethod;
    }

    if (bank !== undefined) purchase.bank = String(bank).trim();
    if (payerName !== undefined) purchase.payerName = String(payerName).trim();
    if (transactionId !== undefined) purchase.transactionId = String(transactionId).trim();

    await purchase.save();

    res.json({
      success: true,
      message: "Төлбөрийн мэдээлэл шинэчлэгдлээ",
      data: normalizePayment(purchase.toObject()),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// EXCEL (CSV) ТАЙЛАН
exports.exportPayments = async (req, res) => {
  try {
    const filter = await buildPaymentFilter(req.query);
    const items = await Purchase.find(filter)
      .populate("user", "name email")
      .populate("book", "title")
      .populate("volume", "title volumeNumber")
      .sort({ createdAt: -1 })
      .lean();

    const header = [
      "Payment ID",
      "Transaction ID",
      "Хэрэглэгч",
      "Имэйл",
      "Ном",
      "Боть",
      "Дүн",
      "Төлбөрийн систем",
      "Банк",
      "Төлөгчийн нэр",
      "Төлөв",
      "Төлсөн огноо",
      "Үүссэн огноо",
    ];

    const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const formatDate = (value) => (value ? new Date(value).toISOString() : "");

    const rows = items.map((item) => {
      const payment = normalizePayment(item);
      return [
        payment._id,
        payment.transactionId,
        payment.user?.name || "",
        payment.user?.email || "",
        payment.book?.title || "",
        payment.volume?.title || "",
        payment.amount,
        payment.paymentMethod,
        payment.bank,
        payment.payerName,
        payment.paymentStatus,
        formatDate(payment.paidAt),
        formatDate(payment.createdAt),
      ]
        .map(escape)
        .join(",");
    });

    const csv = `\uFEFF${header.map(escape).join(",")}\n${rows.join("\n")}`;
    const filename = `payments-${new Date().toISOString().slice(0, 10)}.csv`;

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// УНШИЛТЫН СТАТИСТИК
exports.getReading = async (req, res) => {
  try {
    const percentExpr = {
      $cond: [
        { $gt: ["$totalPages", 0] },
        { $multiply: [{ $divide: ["$currentPage", "$totalPages"] }, 100] },
        0,
      ],
    };

    const [records, readerIds, todayReaderIds, bookIds, books, volumes, bookmarks] =
      await Promise.all([
        ReadingProgress.countDocuments(),
        ReadingProgress.distinct("user"),
        ReadingProgress.distinct("user", { updatedAt: { $gte: startOfToday() } }),
        ReadingProgress.distinct("book"),
        ReadingProgress.aggregate([
          {
            $group: {
              _id: "$book",
              readers: { $addToSet: "$user" },
              completed: { $sum: { $cond: ["$isCompleted", 1, 0] } },
              avgPercent: { $avg: percentExpr },
              lastRead: { $max: "$updatedAt" },
            },
          },
          { $addFields: { readerCount: { $size: "$readers" } } },
          { $sort: { readerCount: -1 } },
          { $limit: 20 },
          {
            $lookup: {
              from: Book.collection.name,
              localField: "_id",
              foreignField: "_id",
              as: "bookDoc",
            },
          },
          { $unwind: { path: "$bookDoc", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              readerCount: 1,
              completed: 1,
              avgPercent: 1,
              lastRead: 1,
              title: "$bookDoc.title",
              author: "$bookDoc.author",
              image: "$bookDoc.image",
            },
          },
        ]),
        ReadingProgress.aggregate([
          {
            $group: {
              _id: "$volume",
              readers: { $addToSet: "$user" },
              completed: { $sum: { $cond: ["$isCompleted", 1, 0] } },
              avgPercent: { $avg: percentExpr },
              lastRead: { $max: "$updatedAt" },
            },
          },
          { $addFields: { readerCount: { $size: "$readers" } } },
          { $sort: { readerCount: -1 } },
          { $limit: 20 },
          {
            $lookup: {
              from: Volume.collection.name,
              localField: "_id",
              foreignField: "_id",
              as: "volumeDoc",
            },
          },
          { $unwind: { path: "$volumeDoc", preserveNullAndEmptyArrays: true } },
          {
            $lookup: {
              from: Book.collection.name,
              localField: "volumeDoc.book",
              foreignField: "_id",
              as: "bookDoc",
            },
          },
          { $unwind: { path: "$bookDoc", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              readerCount: 1,
              completed: 1,
              avgPercent: 1,
              lastRead: 1,
              title: "$volumeDoc.title",
              volumeNumber: "$volumeDoc.volumeNumber",
              bookTitle: "$bookDoc.title",
            },
          },
        ]),
        SavedBook.aggregate([
          { $group: { _id: "$book", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 },
          {
            $lookup: {
              from: Book.collection.name,
              localField: "_id",
              foreignField: "_id",
              as: "bookDoc",
            },
          },
          { $unwind: { path: "$bookDoc", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              count: 1,
              title: "$bookDoc.title",
              author: "$bookDoc.author",
              image: "$bookDoc.image",
            },
          },
        ]),
      ]);

    res.json({
      success: true,
      data: {
        summary: {
          readers: readerIds.length,
          todayReaders: todayReaderIds.length,
          records,
          books: bookIds.length,
          bookmarks: bookmarks.reduce((sum, row) => sum + row.count, 0),
        },
        books,
        volumes,
        bookmarks,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// СЭТГЭГДЭЛ / ҮНЭЛГЭЭ
exports.getReviews = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const hidden = String(req.query.hidden || "");
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 10));

    const filter = {};

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const [userIds, bookIds] = await Promise.all([
        User.find({ $or: [{ name: regex }, { email: regex }] })
          .select("_id")
          .lean(),
        Book.find({ title: regex }).select("_id").lean(),
      ]);

      filter.$or = [
        { user: { $in: userIds.map((row) => row._id) } },
        { book: { $in: bookIds.map((row) => row._id) } },
        { comment: regex },
      ];
    }

    if (hidden === "true" || hidden === "false") filter.isHidden = hidden === "true";

    const [total, hiddenCount, distribution, rows] = await Promise.all([
      Review.countDocuments(filter),
      Review.countDocuments({ ...filter, isHidden: true }),
      Review.aggregate([{ $group: { _id: "$rating", count: { $sum: 1 } } }]),
      Review.find(filter)
        .populate("user", "name email avatar")
        .populate("book", "title image")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const distributionMap = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let ratingSum = 0;
    let ratingCount = 0;

    distribution.forEach((row) => {
      distributionMap[row._id] = row.count;
      ratingSum += row._id * row.count;
      ratingCount += row.count;
    });

    res.json({
      success: true,
      data: rows,
      stats: {
        total: ratingCount,
        hidden: hiddenCount,
        average: ratingCount ? Number((ratingSum / ratingCount).toFixed(1)) : 0,
        distribution: distributionMap,
      },
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      total,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// СЭТГЭГДЭЛ НУУХ / ХАРУУЛАХ
exports.updateReviewVisibility = async (req, res) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isHidden: req.body?.hidden === true },
      { new: true },
    )
      .populate("user", "name email")
      .populate("book", "title");

    if (!review) {
      return res.status(404).json({ success: false, message: "Сэтгэгдэл олдсонгүй" });
    }

    res.json({
      success: true,
      message: review.isHidden ? "Сэтгэгдэл нуугдлаа" : "Сэтгэгдэл харагдах боллоо",
      data: review,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// СЭТГЭГДЭЛ УСТГАХ
exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);

    if (!review) {
      return res.status(404).json({ success: false, message: "Сэтгэгдэл олдсонгүй" });
    }

    res.json({ success: true, message: "Сэтгэгдэл устгагдлаа" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ============================================================
// ПРОМО КОД (COUPON)
// ============================================================

exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();

    res.json({ success: true, count: coupons.length, data: coupons });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.createCoupon = async (req, res) => {
  try {
    const code = String(req.body.code || "").trim().toUpperCase();
    const type = req.body.type === "amount" ? "amount" : "percent";
    const value = Number(req.body.value);

    // if (!code || !/^[A-Z0-9_-]{3,24}$/.test(code)) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "Код 3-24 тэмдэгт, зөвхөн үсэг, тоо, - ба _ агуулна",
    //   });
    // }
    const normalizedCode = typeof code === "string" ? code.trim().toUpperCase() : "";
const CODE_REGEX = /^[\p{L}\p{N}_-]{3,24}$/u;

if (!normalizedCode || !CODE_REGEX.test(normalizedCode)) {
  return res.status(400).json({
    success: false,
    message:
      "Промо код 3-24 тэмдэгтийн урттай байх ба зөвхөн үсэг (Монгол/Латин), тоо, зураас (-), доогуур зураас (_) агуулна. Хоосон зай болон бусад тэмдэгт оруулахгүй.",
  });
}

    if (!Number.isFinite(value) || value <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Хөнгөлөлтийн утга буруу байна" });
    }

    if (type === "percent" && value > 100) {
      return res
        .status(400)
        .json({ success: false, message: "Хувь 100-аас хэтрэхгүй байна" });
    }

    const coupon = await Coupon.create({
      code,
      description: String(req.body.description || "").trim().slice(0, 200),
      type,
      value,
      minAmount: Math.max(0, Number(req.body.minAmount) || 0),
      maxUses: Math.max(0, Number(req.body.maxUses) || 0),
      expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : undefined,
      active: req.body.active !== false,
    });

    res.status(201).json({
      success: true,
      message: "Промо код үүсгэгдлээ",
      data: coupon,
    });
  } catch (error) {
    res.status(error.code === 11000 ? 400 : 400).json({
      success: false,
      message:
        error.code === 11000 ? "Энэ код аль хэдийн бүртгэгдсэн" : error.message,
    });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    const patch = {};

    if (req.body.description !== undefined) {
      patch.description = String(req.body.description).trim().slice(0, 200);
    }
    if (req.body.value !== undefined) patch.value = Math.max(0, Number(req.body.value) || 0);
    if (req.body.minAmount !== undefined) {
      patch.minAmount = Math.max(0, Number(req.body.minAmount) || 0);
    }
    if (req.body.maxUses !== undefined) {
      patch.maxUses = Math.max(0, Number(req.body.maxUses) || 0);
    }
    if (req.body.expiresAt !== undefined) {
      patch.expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : null;
    }
    if (req.body.active !== undefined) patch.active = req.body.active === true;

    const coupon = await Coupon.findByIdAndUpdate(req.params.id, patch, {
      new: true,
      runValidators: true,
    });

    if (!coupon) {
      return res
        .status(404)
        .json({ success: false, message: "Промо код олдсонгүй" });
    }

    res.json({
      success: true,
      message: "Промо код шинэчлэгдлээ",
      data: coupon,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);

    if (!coupon) {
      return res
        .status(404)
        .json({ success: false, message: "Промо код олдсонгүй" });
    }

    res.json({ success: true, message: "Промо код устгагдлаа" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ============================================================
// СЭТГЭГДЛИЙН МЭДЭГДЭЛ
// ============================================================

exports.getReviewReports = async (req, res) => {
  try {
    const reports = await ReviewReport.find({ status: { $ne: "resolved" } })
      .populate({
        path: "review",
        select: "rating comment book user isHidden",
        populate: [
          { path: "book", select: "title" },
          { path: "user", select: "name" },
        ],
      })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const items = reports.filter((report) => report.review);

    res.json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.resolveReviewReport = async (req, res) => {
  try {
    const report = await ReviewReport.findByIdAndUpdate(
      req.params.id,
      { status: "resolved" },
      { new: true },
    );

    if (!report) {
      return res
        .status(404)
        .json({ success: false, message: "Мэдэгдэл олдсонгүй" });
    }

    res.json({ success: true, message: "Мэдэгдэл хаагдлаа" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
