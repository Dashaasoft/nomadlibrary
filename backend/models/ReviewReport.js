// Зохисгүй сэтгэгдлийн мэдэгдэл. Админ шалгаж шийдвэрлэнэ.
const mongoose = require("mongoose");

const reviewReportSchema = new mongoose.Schema(
  {
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Review",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reason: {
      type: String,
      enum: ["spam", "abuse", "offtopic", "other"],
      default: "other",
    },
    note: { type: String, default: "", trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
    },
  },
  { timestamps: true },
);

reviewReportSchema.index({ review: 1, user: 1 }, { unique: true });
reviewReportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("ReviewReport", reviewReportSchema);
