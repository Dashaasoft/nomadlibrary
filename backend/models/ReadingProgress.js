// Хэрэглэгч хамгийн сүүлд хаана уншсаныг хадгална.
const mongoose = require("mongoose");

const readingProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },

    volume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Volume",
      required: true,
    },

    currentPage: {
      type: Number,
      default: 1,
      min: 1,
    },

    totalPages: {
      type: Number,
      default: 0,
      min: 0,
    },

    isCompleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

readingProgressSchema.index({ user: 1, volume: 1 }, { unique: true });

module.exports = mongoose.model("ReadingProgress", readingProgressSchema);
