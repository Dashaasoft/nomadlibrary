import { BookOpen, Gift, Layers3, Megaphone } from "lucide-react";

// Мэдэгдлийн төрөл бүрийн дүрс ба шошго
export const TYPE_META = {
  gift: { icon: Gift, label: "Бэлэг" },
  book: { icon: BookOpen, label: "Шинэ ном" },
  volume: { icon: Layers3, label: "Шинэ боть" },
  system: { icon: Megaphone, label: "Систем" },
};

export const typeMeta = (type) => TYPE_META[type] || TYPE_META.system;

export const timeAgo = (value) => {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return "";

  const minutes = Math.floor((Date.now() - time) / 60000);
  if (minutes < 1) return "Яг саяхан";
  if (minutes < 60) return `${minutes} минут өмнө`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} цаг өмнө`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} өдөр өмнө`;

  return new Date(value).toLocaleDateString();
};
