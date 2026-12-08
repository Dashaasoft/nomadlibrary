import { useCallback, useEffect, useState } from "react";
import { Search, Star, Eye, EyeOff, Trash2, MessageSquare, TrendingUp, Flag, Check } from "lucide-react";
import api, { assetUrl, getError } from "../../api";
import Loader from "../../components/Loader";
import { useToast } from "../../context/ToastContext";
import { dateTime, initials, num } from "../../adminUtils";
import { Link } from "react-router-dom";

const EMPTY_FILTERS = { search: "", hidden: "" };

const Stars = ({ rating = 0 }) => (
  <span className="stars">
    {[1, 2, 3, 4, 5].map((value) => (
      <Star key={value} size={12} className={value <= rating ? "star on" : "star"} />
    ))}
  </span>
);

export default function ReviewsPanel() {
  const { notify, confirm } = useToast();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState({ total: 0, hidden: 0, average: 0, distribution: {} });
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [reports, setReports] = useState([]);
  const [reportBusy, setReportBusy] = useState("");

  const load = useCallback(async (targetPage, targetFilters) => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/reviews", {
        params: { ...targetFilters, page: targetPage, limit: 10 },
      });
      setRows(data.data || []);
      setStats(data.stats || {});
      setMeta({ total: data.total || 0, pages: data.pages || 1 });
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load(1, EMPTY_FILTERS);
  }, [load]);

  const loadReports = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/review-reports");
      setReports(data.data || []);
    } catch {
      setReports([]);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const resolveReport = async (report) => {
    setReportBusy(report._id);
    try {
      const { data } = await api.put(`/admin/review-reports/${report._id}`, {
        status: "resolved",
      });
      setReports((prev) => prev.filter((row) => row._id !== report._id));
      notify.success(data.message || "Мэдэгдэл хаагдлаа");
    } catch (error) {
      notify.error(getError(error));
    } finally {
      setReportBusy("");
    }
  };

  const applyFilters = (patch = {}) => {
    const next = { ...applied, ...patch };
    setApplied(next);
    setPage(1);
    load(1, next);
  };

  const goPage = (nextPage) => {
    setPage(nextPage);
    load(nextPage, applied);
  };

  const toggleHidden = async (review) => {
    setBusyId(review._id);
    try {
      const { data } = await api.put(`/admin/reviews/${review._id}`, {
        hidden: !review.isHidden,
      });
      notify.success(data.message);
      load(page, applied);
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setBusyId("");
    }
  };

  const removeReview = async (review) => {
    const ok = await confirm({
      title: "Сэтгэгдэл устгах",
      message: `${review.user?.name || "Хэрэглэгч"}-ийн сэтгэгдлийг бүрмөсөн устгах уу?`,
      confirmText: "Устгах",
    });
    if (!ok) return;

    setBusyId(review._id);
    try {
      const { data } = await api.delete(`/admin/reviews/${review._id}`);
      notify.success(data.message);
      load(page, applied);
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setBusyId("");
    }
  };

  const distribution = stats.distribution || {};
  const distributionTotal = Object.values(distribution).reduce(
    (sum, value) => sum + Number(value || 0),
    0,
  );

  return (
    <div className="admin-panel">
      <div className="pay-summary">
        <div className="pay-tile">
          <MessageSquare />
          <span>
            <b>{num(stats.total)}</b>
            <small>Нийт сэтгэгдэл</small>
          </span>
        </div>
        <div className="pay-tile paid">
          <TrendingUp />
          <span>
            <b>{stats.average || 0}</b>
            <small>Дундаж үнэлгээ</small>
          </span>
        </div>
        <div className="pay-tile refunded">
          <EyeOff />
          <span>
            <b>{num(stats.hidden)}</b>
            <small>Нуугдсан</small>
          </span>
        </div>
      </div>

      {reports.length ? (
        <section className="reports-block">
          <div className="dash-panel-head">
            <div>
              <h3>
                <Flag size={15} /> Илгээсэн мэдэгдэл
              </h3>
              <p>Хэрэглэгчдийн мэдэгдсэн сэтгэгдлүүд</p>
            </div>
            <b>{reports.length}</b>
          </div>
          <div className="dash-list">
            {reports.map((report) => (
              <div className="report-row" key={report._id}>
                <div className="dash-row-main">
                  <b>{report.review?.book?.title || "Устсан ном"}</b>
                  <small>
                    {report.review?.user?.name || "Уншигч"} · {report.reason || "other"} ·{" "}
                    {dateTime(report.createdAt)}
                  </small>
                  <p className="report-snippet">
                    {(report.review?.comment || "Тайлбаргүй үнэлгээ").slice(0, 160)}
                  </p>
                  <small>
                    Мэдэгдсэн: {report.user?.name || "Хэрэглэгч"}{" "}
                    {report.user?.email ? `(${report.user.email})` : ""}
                  </small>
                </div>
                <button
                  type="button"
                  className="button button-outline button-small"
                  disabled={reportBusy === report._id}
                  onClick={() => resolveReport(report)}
                >
                  <Check size={14} /> Хаах
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="review-stat-grid">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = Number(distribution[star] || 0);
          const percent = distributionTotal ? Math.round((count / distributionTotal) * 100) : 0;
          return (
            <div key={star} className="review-stat-row">
              <span className="review-stat-star">
                {star} <Star size={11} className="star on" />
              </span>
              <span className="bar-track">
                <span className="bar-fill" style={{ width: `${percent}%` }} />
              </span>
              <b>{num(count)}</b>
            </div>
          );
        })}
      </div>

      <div className="admin-filters">
        <form
          className="search-box"
          onSubmit={(event) => {
            event.preventDefault();
            applyFilters({ search: filters.search });
          }}
        >
          <Search size={16} />
          <input
            value={filters.search}
            onChange={(event) => setFilters({ ...filters, search: event.target.value })}
            placeholder="Хэрэглэгч, ном, сэтгэгдлээр хайх"
          />
        </form>

        <select
          className="select-box"
          value={filters.hidden}
          onChange={(event) => {
            setFilters({ ...filters, hidden: event.target.value });
            applyFilters({ hidden: event.target.value });
          }}
        >
          <option value="">Бүх сэтгэгдэл</option>
          <option value="false">Харагдаж буй</option>
          <option value="true">Нуугдсан</option>
        </select>

        <span className="filter-count">{num(meta.total)} сэтгэгдэл</span>
      </div>

      {loading ? (
        <Loader />
      ) : (
        <div className="admin-reviews">
          {rows.map((review) => (
            <article key={review._id} className={review.isHidden ? "review-card hidden" : "review-card"}>
              <header>
                <div className="review-author">
                  <span className="user-avatar-sm">
                    {review.user?.avatar ? (
                      <img src={assetUrl(review.user.avatar)} alt="" />
                    ) : (
                      initials(review.user?.name || "?")
                    )}
                  </span>
                  <span>
                    <b>{review.user?.name || "Устсан хэрэглэгч"}</b>
                    <small>{review.user?.email || "—"}</small>
                  </span>
                </div>

                <div className="review-card-side">
                  <Stars rating={review.rating} />
                  <small>{dateTime(review.createdAt)}</small>
                </div>
              </header>

              <p className="review-card-book">
                <Link to={`/books/${review.book?._id}`}>{review.book?.title || "Устсан ном"}</Link>
                {review.isHidden && <span className="status-pill failed">Нуугдсан</span>}
              </p>

              <p className="review-card-body">{review.comment || "Тайлбаргүй үнэлгээ"}</p>

              <footer>
                <button
                  type="button"
                  className="button button-outline button-small"
                  disabled={busyId === review._id}
                  onClick={() => toggleHidden(review)}
                >
                  {review.isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                  {review.isHidden ? "Харуулах" : "Нуух"}
                </button>
                <button
                  type="button"
                  className="button button-outline button-small danger-outline"
                  disabled={busyId === review._id}
                  onClick={() => removeReview(review)}
                >
                  <Trash2 size={14} /> Устгах
                </button>
              </footer>
            </article>
          ))}

          {!rows.length && <div className="empty-state small-empty">Сэтгэгдэл олдсонгүй</div>}
        </div>
      )}

      <div className="pager">
        <button
          type="button"
          className="button button-outline button-small"
          disabled={page <= 1 || loading}
          onClick={() => goPage(page - 1)}
        >
          Өмнөх
        </button>
        <span>
          {page} / {meta.pages}
        </span>
        <button
          type="button"
          className="button button-outline button-small"
          disabled={page >= meta.pages || loading}
          onClick={() => goPage(page + 1)}
        >
          Дараах
        </button>
      </div>
    </div>
  );
}
