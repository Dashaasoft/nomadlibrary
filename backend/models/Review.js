// Номын сэтгэгдэл ба үнэлгээ. Нэг хэрэглэгч нэг номд нэг л сэтгэгдэл үлдээнэ.
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // 1-5 од
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    comment: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },

    // Админ зохисгүй сэтгэгдлийг нуух боломжтой
    isHidden: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

reviewSchema.index({ book: 1, user: 1 }, { unique: true });
reviewSchema.index({ book: 1, createdAt: -1 });

module.exports = mongoose.model("Review", reviewSchema);
