const express = require("express");
const router = express.Router();

const { protect, adminOnly } = require("../middleware/auth");
const {
  getStats,
  getUsers,
  getUserDetail,
  updateUser,
  getPayments,
  updatePayment,
  exportPayments,
  getReading,
  getReviews,
  updateReviewVisibility,
  deleteReview,
  getReviewReports,
  resolveReviewReport,
  getCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} = require("../controllers/adminController");

router.use(protect, adminOnly);

// Хяналтын самбар
router.get("/stats", getStats);

// Хэрэглэгчид
router.get("/users", getUsers);
router.get("/users/:id", getUserDetail);
router.put("/users/:id", updateUser);

// Төлбөр
router.get("/payments/export", exportPayments);
router.get("/payments", getPayments);
router.put("/payments/:id", updatePayment);

// Уншилт
router.get("/reading", getReading);

// Сэтгэгдэл
router.get("/reviews", getReviews);
router.put("/reviews/:id", updateReviewVisibility);
router.delete("/reviews/:id", deleteReview);

// Сэтгэгдлийн мэдэгдэл
router.get("/review-reports", getReviewReports);
router.put("/review-reports/:id", resolveReviewReport);

// Промо код
router.get("/coupons", getCoupons);
router.post("/coupons", createCoupon);
router.put("/coupons/:id", updateCoupon);
router.delete("/coupons/:id", deleteCoupon);

module.exports = router;
