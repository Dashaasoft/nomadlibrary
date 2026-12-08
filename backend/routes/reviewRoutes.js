const express = require("express");
const router = express.Router();

const {
  getBookReviews,
  saveReview,
  deleteMyReview,
  voteHelpful,
  reportReview,
} = require("../controllers/reviewController");

const { protect, optionalAuth } = require("../middleware/auth");

// Сэтгэгдэл унших нээлттэй; нэвтэрсэн бол iVoted/canReview ирнэ
router.get("/book/:bookId", optionalAuth, getBookReviews);
router.post("/book/:bookId", protect, saveReview);
router.delete("/book/:bookId", protect, deleteMyReview);

// "Тус болсон" санал ба мэдэгдэл
router.post("/:reviewId/helpful", protect, voteHelpful);
router.post("/:reviewId/report", protect, reportReview);

module.exports = router;
