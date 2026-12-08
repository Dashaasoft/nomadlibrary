const mongoose = require("mongoose");

const volumeSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },

    volumeNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    pdfUrl: {
      type: String,
      required: true,
    },

    pdfOriginalName: {
      type: String,
      default: "",
    },

    pdfSize: {
      type: Number,
      default: 0,
    },

    // Боть тус бүрийн нүүр зураг
    image: {
      type: String,
      default: "",
    },

    price: {
      type: Number,
      default: 0,
      min: 0,
    },

    previewPages: {
      type: Number,
      default: 10,
      min: 0,
    },

    // Ботийн нийт хуудасны тоо
    totalPages: {
      type: Number,
      default: 0,
      min: 0,
    },

    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

volumeSchema.index({ book: 1, volumeNumber: 1 }, { unique: true });

module.exports = mongoose.model("Volume", volumeSchema);
