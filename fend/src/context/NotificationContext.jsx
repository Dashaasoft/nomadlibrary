import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import api from "../api";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const NotificationContext = createContext(null);

export const useNotifications = () => useContext(NotificationContext);

// Шинэ мэдэгдлийг шалгах давтамж (ms)
const POLL_MS = 60000;

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setItems([]);
      setUnread(0);
      setReady(false);
      return;
    }

    try {
      const { data } = await api.get("/notifications", {
        params: { limit: 60 },
      });
      setItems(data.data || []);
      setUnread(Number(data.unread) || 0);
    } catch {
      // Мэдэгдэл ачаалагдахгүй байсан ч хуудсыг унагахгүй
    } finally {
      setReady(true);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  // Нээлттэй байх хугацаанд 60 секунд тутам, мөн таб руу буцаж ирэхэд шалгана
  useEffect(() => {
    if (!user) return;

    const timer = setInterval(load, POLL_MS);
    const onFocus = () => load();

    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [user, load]);

  // Нэвтэрсний дараа session бүрт нэг удаа уншаагүй мэдэгдлийг сануулна
  useEffect(() => {
    if (!user || !ready || !unread) return;

    const key = `book_notified_${user._id || user.email}`;
    if (sessionStorage.getItem(key)) return;

    sessionStorage.setItem(key, "1");
    notify.info(`Танд ${unread} шинэ мэдэгдэл байна.`);
  }, [user, ready, unread, notify]);

  const markRead = useCallback(
    async (id) => {
      setItems((prev) =>
        prev.map((item) =>
          item._id === id ? { ...item, isRead: true } : item,
        ),
      );

      try {
        const { data } = await api.post(`/notifications/${id}/read`);
        if (typeof data?.unread === "number") setUnread(data.unread);
      } catch {
        load();
      }
    },
    [load],
  );

  const markAllRead = useCallback(async () => {
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnread(0);

    try {
      await api.post("/notifications/read-all");
    } catch {
      load();
    }
  }, [load]);

  const value = useMemo(
    () => ({ items, unread, ready, load, markRead, markAllRead }),
    [items, unread, ready, load, markRead, markAllRead],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}
