import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Clock3,
  ArrowRight,
  Trash2,
  CheckCircle2,
  Bookmark,
} from "lucide-react";
import api, { assetUrl, getError } from "../api";
import Loader from "../components/Loader";
import { useToast } from "../context/ToastContext";

const TABS = [
  { key: "all", label: "Бүгд", icon: BookOpen },
  { key: "reading", label: "Уншиж байгаа", icon: Bookmark },
  { key: "completed", label: "Уншсан", icon: CheckCircle2 },
];

export default function MyReading() {
  const { notify, confirm } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [busy, setBusy] = useState("");
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get("/reading/my-progress")
      .then((r) => setItems(r.data.data || []))
      .catch((e) => setError(getError(e)))
      .finally(() => setLoading(false));
    api
      .get("/reading/stats")
      .then((r) => setStats(r.data.data))
      .catch(() => {});
  }, []);

  const completed = items.filter((item) => item.isCompleted);
  const reading = items.filter((item) => !item.isCompleted);
  const visible =
    tab === "completed" ? completed : tab === "reading" ? reading : items;
  const counts = {
    all: items.length,
    reading: reading.length,
    completed: completed.length,
  };

  const removeItem = async (item) => {
    const confirmed = await confirm({
      title: "Уншсан түүх устгах",
      message: `"${item.book?.title || "Ном"}" номыг уншсан түүхээс устгах уу?`,
      confirmText: "Устгах",
    });

    if (!confirmed) return;

    setBusy(item._id);

    try {
      await api.delete(`/reading/progress/${item._id}`);
      setItems((prev) => prev.filter((row) => row._id !== item._id));
      notify.info("Уншсан түүх устгагдлаа.");
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setBusy("");
    }
  };

  const clearCompleted = async () => {
    if (!completed.length) return;

    const confirmed = await confirm({
      title: "Уншиж дууссан түүхүүд устгах",
      message: `Уншиж дууссан ${completed.length} бичлэгийг бүгдийг устгах уу?`,
      confirmText: "Бүгдийг устгах",
    });

    if (!confirmed) return;

    setBusy("all");

    try {
      const { data } = await api.delete("/reading/completed");
      setItems((prev) => prev.filter((row) => !row.isCompleted));
      notify.success(data.message || "Уншиж дууссан түүхүүд устгагдлаа.");
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setBusy("");
    }
  };

  const emptyText =
    tab === "completed"
      ? "Уншиж дууссан ном алга"
      : tab === "reading"
        ? "Уншиж буй ном алга"
        : "Уншсан түүх алга";

  return (
    <section className="container page-section">
      <div className="page-intro">
        <div className="eyebrow">YOUR PERSONAL SHELF</div>
        <h1>Миний уншлага</h1>
        <p>Уншиж буй ном болон өмнөх явцаа эндээс хараарай.</p>
      </div>

      {stats ? (
        <div className="reading-stats">
          <div className="reading-stats-tiles">
            <div>
              <b>{stats.week.minutes}</b>
              <small>энэ долоо хоногийн минут</small>
            </div>
            <div>
              <b>{stats.week.pages}</b>
              <small>энэ долоо хоногийн хуудас</small>
            </div>
            <div>
              <b>{stats.streak}</b>
              <small>өдөр дараалан</small>
            </div>
            <div>
              <b>{stats.totals.minutes}</b>
              <small>нийт минут</small>
            </div>
          </div>
          <div className="week-bars week-bars-large">
            {stats.days.map((day) => {
              const max = Math.max(
                1,
                ...stats.days.map((row) => row.minutes || row.pages),
              );
              const value = day.minutes || day.pages;
              return (
                <i
                  key={day.day}
                  style={{ height: `${12 + (value / max) * 56}px` }}
                  title={`${day.day}: ${day.minutes} минут · ${day.pages} хуудас`}
                />
              );
            })}
          </div>
        </div>
      ) : null}

      {loading ? (
        <Loader />
      ) : error ? (
        <div className="notice error">{error}</div>
      ) : (
        <>
          <div className="shelf-toolbar">
            <div className="shelf-tabs">
              {TABS.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  className={tab === key ? "shelf-tab active" : "shelf-tab"}
                  onClick={() => setTab(key)}
                >
                  <Icon size={14} />
                  {label}
                  <b>{counts[key]}</b>
                </button>
              ))}
            </div>

            {completed.length > 0 && (
              <button
                type="button"
                className="button button-outline button-small shelf-clear"
                onClick={clearCompleted}
                disabled={busy === "all"}
              >
                <Trash2 size={15} />
                {busy === "all" ? "Устгаж байна..." : "Уншсаныг устгах"}
              </button>
            )}
          </div>

          {visible.length ? (
            <div className="reading-list">
              {visible.map((item) => {
                const total =
                  item.totalPages || item.volume?.totalPages || 0;
                const percent = total
                  ? Math.min(100, (item.currentPage / total) * 100)
                  : 0;
                // Ботьдөө нүүр зураг байвал түүнийг, эс бөгөөс номын нүүр зургийг харуулна
                const cover = item.volume?.image || item.book?.image;

                return (
                  <div className="reading-card" key={item._id}>
                    <div className="reading-cover">
                      {cover ? (
                        <img src={assetUrl(cover)} alt="" />
                      ) : (
                        <BookOpen />
                      )}
                    </div>

                    <div className="reading-content">
                      <span
                        className={
                          item.isCompleted
                            ? "category-pill pill-done"
                            : "category-pill"
                        }
                      >
                        {item.isCompleted ? "Дууссан" : "Үргэлжлүүлэн унших"}
                      </span>
                      <h3>{item.book?.title || "Ном"}</h3>
                      <p>
                        {item.volume?.title || "Боть"} ·{" "}
                        {item.book?.author || ""}
                      </p>
                      <div className="progress-track">
                        <span style={{ width: `${percent}%` }} />
                      </div>
                      <small>
                        {item.currentPage} / {total || "—"} хуудас
                      </small>
                    </div>

                    <div className="reading-actions">
                      {item.volume?._id ? (
                        <Link
                          to={`/read/${item.volume._id}${item.isCompleted ? "?restart=1" : ""}`}
                          className="button button-dark button-small"
                        >
                          {item.isCompleted ? "Дахин унших" : "Үргэлжлүүлэх"}
                          <ArrowRight size={15} />
                        </Link>
                      ) : (
                        <span className="reading-missing">Боть олдсонгүй</span>
                      )}

                      <button
                        type="button"
                        className="reading-remove"
                        onClick={() => removeItem(item)}
                        disabled={busy === item._id}
                        title="Уншсан түүхээс устгах"
                      >
                        <Trash2 size={14} />
                        {item.isCompleted ? "Устгах" : "Түүхээс устгах"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <Clock3 size={32} />
              <h3>{emptyText}</h3>
              <p>Ном уншиж эхэлмэгц таны явц энд хадгалагдана.</p>
              <Link className="button button-dark" to="/library">
                Ном үзэх
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}
