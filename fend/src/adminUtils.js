export const money = (value) => `${Number(value || 0).toLocaleString("mn-MN")} ₮`;

export const num = (value) => Number(value || 0).toLocaleString("mn-MN");

export const compact = (value) => {
  const number = Number(value || 0);
  if (number >= 1000000) return `${(number / 1000000).toFixed(1)}сая`;
  if (number >= 1000) return `${Math.round(number / 1000)}мян`;
  return String(number);
};

export const dateOnly = (value) =>
  value ? new Date(value).toLocaleDateString("mn-MN") : "—";

export const dateTime = (value) =>
  value
    ? new Date(value).toLocaleString("mn-MN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("") || "U";

export const METHOD_LABELS = {
  qpay: "QPay",
  socialpay: "SocialPay",
  bank: "Дансаар",
  manual: "Гараар",
  free: "Үнэгүй",
};

export const METHOD_OPTIONS = Object.entries(METHOD_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export const PAYMENT_STATUS_LABELS = {
  paid: "Төлөгдсөн",
  pending: "Хүлээгдэж буй",
  failed: "Амжилтгүй",
  refunded: "Буцаагдсан",
};

export const STATUS_LABELS = {
  active: "Идэвхтэй",
  blocked: "Хаагдсан",
};
