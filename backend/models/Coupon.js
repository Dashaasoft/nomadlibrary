// Промо код: хувь эсвэл дүнгээр хөнгөлөх, хэрэглээний хязгаартай.
const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: { type: String, default: "", trim: true },
    type: {
      type: String,
      enum: ["percent", "amount"],
      default: "percent",
    },
    // percent бол 1-100, amount бол төгрөгийн дүн
    value: { type: Number, required: true, min: 0 },
    minAmount: { type: Number, default: 0, min: 0 },
    maxUses: { type: Number, default: 0, min: 0 }, // 0 = хязгааргүй
    usedCount: { type: Number, default: 0, min: 0 },
    usedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    expiresAt: { type: Date },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

couponSchema.methods.isUsable = function isUsable(userId, amount = 0) {
  if (!this.active) return { ok: false, message: "Промо код идэвхгүй байна" };
  if (this.expiresAt && this.expiresAt.getTime() < Date.now()) {
    return { ok: false, message: "Промо кодын хугацаа дууссан" };
  }
  if (this.maxUses > 0 && this.usedCount >= this.maxUses) {
    return { ok: false, message: "Промо кодын хязгаар дууссан" };
  }
  if (userId && this.usedBy.some((id) => String(id) === String(userId))) {
    return { ok: false, message: "Та энэ промо кодыг аль хэдийн ашигласан" };
  }
  if (this.minAmount > 0 && Number(amount) < this.minAmount) {
    return {
      ok: false,
      message: `Хамгийн багадаа ${this.minAmount.toLocaleString()} ₮-ийн худалдан авалтад хүчинтэй`,
    };
  }
  return { ok: true };
};

couponSchema.methods.discountFor = function discountFor(amount) {
  const total = Math.max(0, Number(amount) || 0);
  const raw =
    this.type === "percent"
      ? Math.round((total * Math.min(100, this.value)) / 100)
      : Math.min(total, this.value);

  return Math.min(total, Math.max(0, raw));
};

module.exports = mongoose.model("Coupon", couponSchema);
