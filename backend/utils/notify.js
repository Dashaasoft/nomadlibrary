const Notification = require("../models/Notification");

// Мэдэгдэл үүсгэх. Алдаа гарлаа гээд үндсэн үйлдлийг (жишээ нь бэлэглэх)
// унагахгүй — зөвхөн лог үлдээнэ.
const push = async (payload) => {
  try {
    return await Notification.create(payload);
  } catch (error) {
    console.error("Notification create failed:", error.message);
    return null;
  }
};

// Нэг хэрэглэгчид (жишээ нь бэлэг хүлээн авсан)
const notifyUser = (userId, payload) => push({ ...payload, user: userId });

// Бүх хэрэглэгчид. actor нь өөрийн үүсгэсэн мэдэгдлийг харахгүй.
const notifyEveryone = (payload) => push({ ...payload, user: null });

const announceBook = (book, actorId) =>
  notifyEveryone({
    type: "book",
    title: "Шинэ ном нэмэгдлээ",
    message: `"${book.title}" — ${book.author}`,
    link: `/books/${book._id}`,
    book: book._id,
    actor: actorId,
  });

const announceVolume = (book, volume, actorId) =>
  notifyEveryone({
    type: "volume",
    title: "Номд шинэ боть нэмэгдлээ",
    message: `"${book.title}" — ${volume.volumeNumber}-р боть: ${volume.title}`,
    link: `/books/${book._id}`,
    book: book._id,
    volume: volume._id,
    actor: actorId,
  });

module.exports = { notifyUser, notifyEveryone, announceBook, announceVolume };
