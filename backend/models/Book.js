const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    author: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    category: {
      type: String,
      default: "General",
    },

    // "single" = бие даасан ганц ном, "series" = боть бүхий ном
    bookType: {
      type: String,
      enum: ["single", "series"],
      default: "series",
    },

    price: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Номын нийт хуудасны тоо (бие даасан номд номын түвшинд хадгална)
    totalPages: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Бүх ботиийг хамт авахад өгөх хөнгөлөлтийн хувь
    bundleDiscount: {
      type: Number,
      default: 15,
      min: 0,
      max: 90,
    },

    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Book", bookSchema);
