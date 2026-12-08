const mongoose = require("mongoose");

const purchaseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
    volume: { type: mongoose.Schema.Types.ObjectId, ref: "Volume", required: true },
    amount: { type: Number, required: true, min: 0 },

    // Төлбөрийн мэдээлэл (гадаад системээс ирээгүй тохиолдолд гараар бүртгэгдэнэ)
    paymentMethod: {
      type: String,
      enum: ["qpay", "socialpay", "bank", "manual", "free"],
      default: "manual",
    },

    paymentStatus: {
      type: String,
      enum: ["paid", "pending", "failed", "refunded"],
      default: "paid",
    },

    bank: { type: String, default: "", trim: true },
    payerName: { type: String, default: "", trim: true },
    transactionId: { type: String, default: "", trim: true },
    paidAt: { type: Date, default: Date.now },
    refundedAt: { type: Date },

    // Сагс/багц худалдан авалтын нэмэлт мэдээлэл
    originalAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: "", trim: true, uppercase: true },
    orderId: { type: String, default: "", trim: true },

    // Бэлэглэсэн худалдан авалт
    isGift: { type: Boolean, default: false },
    giftedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    giftMessage: { type: String, default: "", trim: true, maxlength: 300 },
  },
  { timestamps: true },
);

purchaseSchema.index({ user: 1, volume: 1 }, { unique: true });

module.exports = mongoose.model("Purchase", purchaseSchema);
