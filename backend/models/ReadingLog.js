// Өдөр тутмын уншилтын бүртгэл: хэдэн минут, хэдэн хуудас уншсаныг хуримтлуулна.
const mongoose = require("mongoose");

const readingLogSchema = new mongoose.Schema(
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
    // "YYYY-MM-DD" — цагийн бүсээс хамаарахгүй тул клиент өдрөө илгээнэ
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    seconds: { type: Number, default: 0, min: 0 },
    pages: { type: Number, default: 0, min: 0 },
    lastPage: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true },
);

readingLogSchema.index({ user: 1, volume: 1, day: 1 }, { unique: true });
readingLogSchema.index({ user: 1, day: -1 });

module.exports = mongoose.model("ReadingLog", readingLogSchema);
