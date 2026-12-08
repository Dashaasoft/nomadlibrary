// Сагсны төлөв: localStorage-д хадгалж, бүх компонентод нэг эх сурвалжаас өгнө
import { useEffect, useState } from "react";

const KEY = "book_cart";
const EVENT = "cart-updated";

const read = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => item?.volumeId) : [];
  } catch {
    return [];
  }
};

const write = (items) => {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
};

export const getCart = read;

export const addToCart = (item) => {
  const items = read();
  if (!items.some((row) => row.volumeId === item.volumeId)) items.push(item);
  write(items);
  return items;
};

export const removeFromCart = (volumeId) =>
  write(read().filter((row) => row.volumeId !== volumeId));

export const clearCart = () => write([]);

export const cartTotal = (items) =>
  items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

export const useCart = () => {
  const [items, setItems] = useState(read);

  useEffect(() => {
    const sync = () => setItems(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return items;
};
