// Номын төрөл: "single" = бие даасан ганц ном, "series" = боть бүхий ном.
// Хуучин бичлэгт bookType хадгалагдаагүй тул нэг ботьтой бол бие даасан гэж үзнэ.
export const isSingleBook = (book) => {
  if (!book) return false;
  if (book.bookType === "single") return true;
  if (book.bookType === "series") return false;

  const volumeCount = book.volumeCount ?? book.volumes?.length ?? 0;
  return volumeCount === 1;
};

export const bookTypeLabel = (book) =>
  isSingleBook(book) ? "Бие даасан" : "Ботьтой";
