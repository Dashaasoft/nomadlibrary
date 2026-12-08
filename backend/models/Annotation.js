// Уншигчийн тэмдэглэл: хавчуурга (bookmark), онцлох (highlight), тэмдэглэл (note).
const mongoose = require("mongoose");

const rectSchema = new mongoose.Schema(
  {
    // Хуудасны харьцангуй координат (0-1) тул zoom өөрчлөгдөхөд байрлал зөв гарна
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    w: { type: Number, required: true },
    h: { type: Number, required: true },
  },
  { _id: false },
);

const annotationSchema = new mongoose.Schema(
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
    page: {
      type: Number,
      required: true,
      min: 1,
    },
    kind: {
      type: String,
      enum: ["bookmark", "highlight", "note"],
      default: "bookmark",
    },
    // Сонгосон эх бичвэр (highlight/note үед)
    quote: { type: String, default: "", trim: true, maxlength: 2000 },
    // Хэрэглэгчийн бичсэн тэмдэглэл
    note: { type: String, default: "", trim: true, maxlength: 2000 },
    color: {
      type: String,
      enum: ["yellow", "green", "blue", "pink"],
      default: "yellow",
    },
    rects: { type: [rectSchema], default: [] },
  },
  { timestamps: true },
);

annotationSchema.index({ user: 1, volume: 1, page: 1 });
annotationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Annotation", annotationSchema);
