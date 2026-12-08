const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Нэвтрэх шаардлагатай",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Хэрэглэгчийн эрх, төлөвийг DB-ээс шалгана (блоклогдсон бол шууд хаана)
    const user = await User.findById(decoded.id).select("role status");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Хэрэглэгч олдсонгүй",
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Бүртгэл хаагдсан байна. Админтай холбогдоно уу.",
      });
    }

    req.user = {
      id: String(user._id),
      role: user.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token хүчингүй эсвэл хугацаа дууссан",
    });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin эрх шаардлагатай",
    });
  }

  next();
};

// Токен байвал хэрэглэгчийг танина, байхгүй/хүчингүй бол зүгээр үргэлжлүүлнэ
const optionalAuth = async (req, res, next) => {
  const token = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.split(" ")[1]
    : null;

  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("role status");

    if (user && user.status !== "blocked") {
      req.user = { id: String(user._id), role: user.role };
    }
  } catch {}

  next();
};

module.exports = { protect, adminOnly, optionalAuth };
