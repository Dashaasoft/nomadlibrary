// const express = require("express");
// const router = express.Router();
// require("dotenv").config(); // .env түлхүүрийг энд шууд уншуулна

// const wireModule = require("@buildry-wire/wire");
// const Wire = wireModule.Wire || wireModule.default || wireModule;

// const wire = new Wire(process.env.WIRE_SECRET_KEY);

// // 1. QPay QR код үүсгэх: POST /api/payments/create-qpay
// router.post("/create-qpay", async (req, res) => {
//   try {
//     const { amount, volumeId, userId } = req.body;

//     if (!amount) {
//       return res.status(400).json({ success: false, message: "Дүн оруулна уу" });
//     }

//     // Алхам 1: PaymentIntent үүсгэх
//     const paymentIntent = await wire.paymentIntents.create({
//       amount: Number(amount),
//       currency: "MNT",
//       metadata: {
//         volumeId: volumeId || "",
//         userId: userId || "",
//       },
//     });

//     // Алхам 2: QPay оператороор баталгаажуулж QR авах
//     const confirmedIntent = await wire.paymentIntents.confirm(paymentIntent.id, {
//       operator: "qpay",
//     });

//     res.json({
//       success: true,
//       data: confirmedIntent,
//     });
//   } catch (error) {
//     console.error("Wire QR үүсгэх алдаа:", error);
//     res.status(500).json({
//       success: false,
//       message: error.message || "Төлбөр үүсгэхэд алдаа гарлаа",
//     });
//   }
// });

// // 2. Төлбөр төлөгдсөн эсэхийг шалгах: GET /api/payments/status/:id
// router.get("/status/:id", async (req, res) => {
//   try {
//     const paymentIntent = await wire.paymentIntents.retrieve(req.params.id);

//     res.json({
//       success: true,
//       id: paymentIntent.id,
//       status: paymentIntent.status,
//     });
//   } catch (error) {
//     console.error("Wire төлөв шалгах алдаа:", error);
//     res.status(500).json({
//       success: false,
//       message: error.message || "Төлөв шалгахад алдаа гарлаа",
//     });
//   }
// });

// module.exports = router;








// const express = require("express");
// const router = express.Router();
// require("dotenv").config();

// const User = require("../models/User");
// const Volume = require("../models/Volume");

// const wireModule = require("@buildry-wire/wire");
// const Wire = wireModule.Wire || wireModule.default || wireModule;

// const wire = new Wire(process.env.WIRE_SECRET_KEY);

// // 1. QPay QR код үүсгэх: POST /api/payments/create-qpay
// router.post("/create-qpay", async (req, res) => {
//   try {
//     const { amount, volumeId, userId, description, metadata } = req.body;

//     if (!amount || Number(amount) <= 0) {
//       return res.status(400).json({ success: false, message: "Дүн оруулна уу" });
//     }

//     // Хэрэглэгч болон ботийн мэдээллийг татаж Wire.mn дээр харагдах тайлбар бэлдэх
//     const actualUserId = req.user?._id || userId;
//     const [buyer, volume] = await Promise.all([
//       actualUserId ? User.findById(actualUserId).select("name email").lean() : null,
//       volumeId
//         ? Volume.findById(volumeId).populate("book", "title").select("title volumeNumber book").lean()
//         : null,
//     ]);

//     const itemTitle =
//       description ||
//       (volume
//         ? `${volume.book?.title || "Ном"} (${volume.volumeNumber}-р боть)`
//         : "Ном худалдан авалт");

//     const payerLabel = buyer
//       ? `${buyer.name || ""}${buyer.email ? ` - ${buyer.email}` : ""}`.trim()
//       : "";

//     const fullDescription = payerLabel ? `${itemTitle} | ${payerLabel}` : itemTitle;

//     // Алхам 1: PaymentIntent үүсгэх
//     const paymentIntent = await wire.paymentIntents.create({
//       amount: Math.round(Number(amount)),
//       currency: "MNT",
//       description: fullDescription,
//       metadata: {
//         volumeId: volumeId ? String(volumeId) : "",
//         userId: actualUserId ? String(actualUserId) : "",
//         payerName: payerLabel,
//         ...(metadata || {}),
//       },
//     });

//     // Алхам 2: QPay оператороор баталгаажуулж QR авах
//     const confirmedIntent = await wire.paymentIntents.confirm(paymentIntent.id, {
//       operator: "qpay",
//     });

//     res.json({
//       success: true,
//       data: confirmedIntent,
//     });
//   } catch (error) {
//     console.error("Wire QR үүсгэх алдаа:", error);
//     res.status(500).json({
//       success: false,
//       message: error.message || "Төлбөр үүсгэхэд алдаа гарлаа",
//     });
//   }
// });

// // 2. Төлбөр төлөгдсөн эсэхийг шалгах: GET /api/payments/status/:id
// router.get("/status/:id", async (req, res) => {
//   try {
//     const paymentIntent = await wire.paymentIntents.retrieve(req.params.id);

//     res.json({
//       success: true,
//       id: paymentIntent.id,
//       status: paymentIntent.status,
//       amount: paymentIntent.amount,
//     });
//   } catch (error) {
//     console.error("Wire төлөв шалгах алдаа:", error);
//     res.status(500).json({
//       success: false,
//       message: error.message || "Төлөв шалгахад алдаа гарлаа",
//     });
//   }
// });

// module.exports = router;




// const express = require("express");
// const router = express.Router();
// require("dotenv").config();

// const { protect } = require("../middleware/auth");
// const User = require("../models/User");
// const Volume = require("../models/Volume");
// const Book = require("../models/Book");

// const wireModule = require("@buildry-wire/wire");
// const Wire = wireModule.Wire || wireModule.default || wireModule;

// const wire = new Wire(process.env.WIRE_SECRET_KEY);

// // 1. QPay QR код үүсгэх: POST /api/payments/create-qpay
// router.post("/create-qpay", protect, async (req, res) => {
//   try {
//     const body = req.body || {};
//     const meta = body.metadata || {};
//     const amount = body.amount;

//     if (!amount || Number(amount) <= 0) {
//       return res.status(400).json({ success: false, message: "Дүн оруулна уу" });
//     }

//     // Хэрэглэгчийн мэдээллийг token-оос (req.user) шууд авах
//     const actualUserId = req.user?._id || req.user?.id || body.userId;
//     const buyer = actualUserId
//       ? await User.findById(actualUserId).select("name email").lean()
//       : null;

//     // body болон metadata аль алинаас нь боть/номын ID-г хайх
//     const rawVolumeIds = body.volumeIds || meta.volumeIds;
//     const rawVolumeId = body.volumeId || meta.volumeId;
//     const rawBookId = body.bookId || meta.bookId;

//     const ids = Array.isArray(rawVolumeIds) && rawVolumeIds.length
//       ? rawVolumeIds
//       : rawVolumeId
//       ? [rawVolumeId]
//       : [];

//     // --- ЭНЭ ХЭСЭГ ШИНЭЧЛЭГДСЭН (50 тэмдэгтэд багтаах) ---
//     let itemTitle = "Ном";

//     if (ids.length > 0) {
//       const volumes = await Volume.find({ _id: { $in: ids } })
//         .populate("book", "title")
//         .select("title volumeNumber book")
//         .lean();

//       if (volumes.length === 1) {
//         const v = volumes;
//         itemTitle = `${v.book?.title || "Ном"} (${v.volumeNumber}-р)`;
//       } else if (volumes.length > 1) {
//         itemTitle = `${volumes.book?.title || "Ном"} (${volumes.length} боть)`;
//       }
//     } else if (rawBookId) {
//       const book = await Book.findById(rawBookId).select("title").lean();
//       if (book) {
//         itemTitle = `${book.title} (Багц)`;
//       }
//     }

//     const payerLabel = buyer
//       ? `${buyer.name || ""}${buyer.email ? ` - ${buyer.email}` : ""}`.trim()
//       : "";

//     const payerShort = buyer?.email || buyer?.name || "";
//     const fullDescription = (payerShort ? `${payerShort} | ${itemTitle}` : itemTitle)
//       .replace(/\s+/g, " ")
//       .slice(0, 50);
//     // --- ШИНЭЧЛЭГДСЭН ХЭСЭГ ДУУСАВ ---

//     const paymentIntent = await wire.paymentIntents.create({
//       amount: Math.round(Number(amount)),
//       currency: "MNT",
//       description: fullDescription,
//       metadata: {
//         volumeIds: ids.join(","),
//         bookId: rawBookId ? String(rawBookId) : "",
//         userId: actualUserId ? String(actualUserId) : "",
//         payerName: payerLabel,
//         ...meta,
//       },
//     });

//     const confirmedIntent = await wire.paymentIntents.confirm(paymentIntent.id, {
//       operator: "qpay",
//     });

//     res.json({
//       success: true,
//       data: confirmedIntent,
//     });
//   } catch (error) {
//     console.error("Wire QR үүсгэх алдаа:", error);
//     res.status(500).json({
//       success: false,
//       message: error.message || "Төлбөр үүсгэхэд алдаа гарлаа",
//     });
//   }
// });

// // 2. Төлбөр төлөгдсөн эсэхийг шалгах: GET /api/payments/status/:id
// router.get("/status/:id", protect, async (req, res) => {
//   try {
//     const paymentIntent = await wire.paymentIntents.retrieve(req.params.id);

//     res.json({
//       success: true,
//       id: paymentIntent.id,
//       status: paymentIntent.status,
//       amount: paymentIntent.amount,
//     });
//   } catch (error) {
//     console.error("Wire төлөв шалгах алдаа:", error);
//     res.status(500).json({
//       success: false,
//       message: error.message || "Төлөв шалгахад алдаа гарлаа",
//     });
//   }
// });

// module.exports = router;


const express = require("express");
const router = express.Router();
require("dotenv").config();

const { protect } = require("../middleware/auth");
const User = require("../models/User");
const Volume = require("../models/Volume");
const Book = require("../models/Book");

const wireModule = require("@buildry-wire/wire");
const Wire = wireModule.Wire || wireModule.default || wireModule;

const wire = new Wire(process.env.WIRE_SECRET_KEY);

// 1. QPay QR код үүсгэх: POST /api/payments/create-qpay
router.post("/create-qpay", protect, async (req, res) => {
  try {
    const body = req.body || {};
    const meta = body.metadata || {};
    const amount = body.amount;

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: "Дүн оруулна уу" });
    }

    const actualUserId = req.user?._id || req.user?.id || body.userId;
    const buyer = actualUserId
      ? await User.findById(actualUserId).select("name email").lean()
      : null;

    const rawVolumeIds = body.volumeIds || meta.volumeIds;
    const rawVolumeId = body.volumeId || meta.volumeId;
    const rawBookId = body.bookId || meta.bookId;

    const ids = Array.isArray(rawVolumeIds) && rawVolumeIds.length
      ? rawVolumeIds
      : rawVolumeId
      ? [rawVolumeId]
      : [];

    let itemTitle = "Ном";

    if (ids.length > 0) {
      const volumes = await Volume.find({ _id: { $in: ids } })
        .populate("book", "title")
        .select("title volumeNumber book")
        .lean();

      if (volumes.length === 1) {
        const v = volumes[0];
        itemTitle = `${v.book?.title || "Ном"} (${v.volumeNumber}-р боть)`;
      } else if (volumes.length > 1) {
        itemTitle = `${volumes[0].book?.title || "Ном"} (${volumes.length} боть)`;
      }
    } else if (rawBookId) {
      const book = await Book.findById(rawBookId).select("title").lean();
      if (book) {
        itemTitle = `${book.title} (Багц)`;
      }
    }

    const userName = buyer?.name || (buyer?.email ? buyer.email.split("@")[0] : "");
    const payerLabel = buyer
      ? `${buyer.name || ""}${buyer.email ? ` - ${buyer.email}` : ""}`.trim()
      : "";

    const fullDescription = (userName ? `${userName} | ${itemTitle}` : itemTitle)
      .replace(/\s+/g, " ")
      .slice(0, 50);

    const paymentIntent = await wire.paymentIntents.create({
      amount: Math.round(Number(amount)),
      currency: "MNT",
      description: fullDescription,
      metadata: {
        volumeIds: ids.join(","),
        bookId: rawBookId ? String(rawBookId) : "",
        userId: actualUserId ? String(actualUserId) : "",
        payerName: payerLabel,
        ...meta,
      },
    });

    const confirmedIntent = await wire.paymentIntents.confirm(paymentIntent.id, {
      operator: "qpay",
    });

    res.json({
      success: true,
      data: confirmedIntent,
    });
  } catch (error) {
    console.error("Wire QR үүсгэх алдаа:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Төлбөр үүсгэхэд алдаа гарлаа",
    });
  }
});

// 2. Төлбөр төлөгдсөн эсэхийг шалгах: GET /api/payments/status/:id
router.get("/status/:id", protect, async (req, res) => {
  try {
    const paymentIntent = await wire.paymentIntents.retrieve(req.params.id);

    res.json({
      success: true,
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
    });
  } catch (error) {
    console.error("Wire төлөв шалгах алдаа:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Төлөв шалгахад алдаа гарлаа",
    });
  }
});

module.exports = router;
