// Дараа уншихаар хадгалсан номнуудыг удирдах hook
import { useCallback, useEffect, useState } from "react";
import api from "./api";
import { useAuth } from "./context/AuthContext";

export function useSavedBooks() {
  const { user } = useAuth();
  const [savedIds, setSavedIds] = useState([]);

  useEffect(() => {
    if (!user) {
      setSavedIds([]);
      return;
    }

    let active = true;

    api
      .get("/saved/ids")
      .then((r) => {
        if (active) setSavedIds((r.data.data || []).map(String));
      })
      .catch(() => {
        if (active) setSavedIds([]);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const isSaved = (bookId) => savedIds.includes(String(bookId));

  // Хадгалах / хасах — эхлээд дэлгэц дээр тусгаад, алдаа гарвал буцаана
  const toggle = useCallback(
    async (bookId) => {
      const id = String(bookId);
      const saved = savedIds.includes(id);

      setSavedIds((prev) =>
        saved ? prev.filter((item) => item !== id) : [...prev, id],
      );

      try {
        if (saved) {
          await api.delete(`/saved/${id}`);
        } else {
          await api.post(`/saved/${id}`);
        }

        return !saved;
      } catch (error) {
        setSavedIds((prev) =>
          saved ? [...prev, id] : prev.filter((item) => item !== id),
        );

        throw error;
      }
    },
    [savedIds],
  );

  return { savedIds, isSaved, toggle };
}
