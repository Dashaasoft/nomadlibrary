// Ботийн эрх шалгах нийтлэг логик (уншилт, тэмдэглэл, сэтгэгдэл бүгд ашиглана)
const Book = require("../models/Book");
const Purchase = require("../models/Purchase");

// Ботийн бодит үнэ: ботийн үнэ 0 бол номын үнийг өвлөнө
const effectiveVolumePrice = async (volume) => {
  if (Number(volume.price) > 0) return Number(volume.price);

  const book = await Book.findById(volume.book).select("price").lean();
  return Number(book?.price) || 0;
};

const hasVolumeAccess = async (user, volume) => {
  if (!user) return false;
  if (user.role === "admin") return true;

  const price = await effectiveVolumePrice(volume);
  if (price <= 0) return true;

  const purchase = await Purchase.exists({
    user: user.id || user._id,
    volume: volume._id,
    paymentStatus: { $ne: "refunded" },
  });

  return Boolean(purchase);
};

module.exports = { effectiveVolumePrice, hasVolumeAccess };
