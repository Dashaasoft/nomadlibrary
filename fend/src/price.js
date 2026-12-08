// Ном болон ботийн үнийг нэг ижил дүрмээр тооцно.
// Ботийн үнэ байхгүй бол номын үнийг ашиглана.
export const priceOf = (book, volume) => {
  const picked = volume
    ? Number(volume.price) || 0
    : book?.volumes?.length === 1
      ? Number(book.volumes[0].price) || 0
      : 0;

  return picked > 0 ? picked : Number(book?.price) || 0;
};

export const formatPrice = (value) =>
  Number(value) > 0 ? `${Number(value).toLocaleString()} ₮` : "Үнэгүй";

// Жагсаалтад харуулах хамгийн бага үнэ
export const lowestPriceOf = (book) => {
  const prices = (book?.volumes || [])
    .map((volume) => priceOf(book, volume))
    .filter((value) => value > 0);

  return prices.length ? Math.min(...prices) : Number(book?.price) || 0;
};
