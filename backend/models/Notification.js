const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    // null => бүх хэрэглэгчид харагдах мэдэгдэл (шинэ ном, шинэ боть)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    type: {
      type: String,
      enum: ["gift", "book", "volume", "system"],
      default: "system",
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },

    message: {
      type: String,
      default: "",
      trim: true,
      maxlength: 400,
    },

    // Дарж орох хаяг (жишээ нь /books/:id)
    link: {
      type: String,
      default: "",
      trim: true,
    },

    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book" },
    volume: { type: mongoose.Schema.Types.ObjectId, ref: "Volume" },

    // Бэлэг илгээсэн хэрэглэгч эсвэл контент нэмсэн админ
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Уншсан хэрэглэгчид (broadcast мэдэгдэлд олон хүн байж болно)
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
