import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X, ShieldCheck, Ban, CheckCircle2, BookOpen } from "lucide-react";
import api, { assetUrl, getError } from "../../api";
import Loader from "../../components/Loader";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  money,
  num,
  dateOnly,
  dateTime,
  initials,
  STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "../../adminUtils";

const EMPTY_FILTERS = { search: "", role: "", status: "" };

export default function UsersPanel() {
  const { user: me } = useAuth();
  const { notify } = useToast();
  const [params, setParams] = useSearchParams();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [roleDraft, setRoleDraft] = useState("user");
  const [statusDraft, setStatusDraft] = useState("active");
  const [saving, setSaving] = useState(false);

  const load = async (targetPage, targetFilters) => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/users", {
        params: { ...targetFilters, page: targetPage, limit: 10 },
      });
      setRows(data.data || []);
      setMeta({ total: data.total || 0, pages: data.pages || 1 });
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = (patch = {}) => {
    const next = { ...applied, ...patch };
    setApplied(next);
    setPage(1);
    load(1, next);
  };

  const openDetail = async (id) => {
    setDetail({ loading: true });
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/admin/users/${id}`);
      setDetail(data.data);
      setRoleDraft(data.data.user.role);
      setStatusDraft(data.data.user.status || "active");
    } catch (err) {
      notify.error(getError(err));
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setDetail(null);
    if (params.get("user")) {
      const next = new URLSearchParams(params);
      next.delete("user");
      setParams(next, { replace: true });
    }
  };

  useEffect(() => {
    load(1, applied);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = params.get("user");
    if (id && id !== detail?.user?._id) openDetail(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const goPage = (nextPage) => {
    setPage(nextPage);
    load(nextPage, applied);
  };

  const saveUser = async () => {
    if (!detail || detail.loading) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/admin/users/${detail.user._id}`, {
        role: roleDraft,
        status: statusDraft,
      });
      notify.success(data.message || "Хэрэглэгчийн мэдээлэл шинэчлэгдлээ.");
      setDetail({ ...detail, user: { ...detail.user, ...data.data } });
      setRows((prev) =>
        prev.map((row) => (row._id === data.data._id ? { ...row, ...data.data } : row)),
      );
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const isSelf = detail?.user?._id && me && String(detail.user._id) === String(me._id || me.id);

  return (
    <div className="admin-panel">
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
            placeholder="Нэр эсвэл имэйлээр хайх"
          />
        </form>

        <select
          className="select-box"
          value={filters.role}
          onChange={(event) => {
            setFilters({ ...filters, role: event.target.value });
            applyFilters({ role: event.target.value });
          }}
        >
          <option value="">Бүх эрх</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>

        <select
          className="select-box"
          value={filters.status}
          onChange={(event) => {
            setFilters({ ...filters, status: event.target.value });
            applyFilters({ status: event.target.value });
          }}
        >
          <option value="">Бүх төлөв</option>
          <option value="active">Идэвхтэй</option>
          <option value="blocked">Хаагдсан</option>
        </select>

        <span className="filter-count">{num(meta.total)} хэрэглэгч</span>
      </div>

      {loading ? (
        <Loader />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Хэрэглэгч</th>
                <th>Эрх</th>
                <th>Төлөв</th>
                <th>Худалдан авалт</th>
                <th>Уншилт</th>
                <th>Сүүлд уншсан</th>
                <th>Бүртгэсэн</th>
                <th>Үйлдэл</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row._id}>
                  <td>
                    <div className="table-book">
                      <span className="user-avatar-sm">
                        {row.avatar ? (
                          <img src={assetUrl(row.avatar)} alt="" />
                        ) : (
                          initials(row.name)
                        )}
                      </span>
                      <span className="table-user">
                        <b>{row.name}</b>
                        <small>{row.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={row.role === "admin" ? "role-pill admin" : "role-pill"}>
                      {row.role === "admin" ? "Admin" : "User"}
                    </span>
                  </td>
                  <td>
                    <span className={`status-pill ${row.status || "active"}`}>
                      {STATUS_LABELS[row.status || "active"]}
                    </span>
                  </td>
                  <td>
                    <b className="table-strong">{num(row.purchaseCount)}</b>
                    <small className="table-sub">{money(row.spent)}</small>
                  </td>
                  <td>
                    <b className="table-strong">{num(row.readingCount)}</b>
                    <small className="table-sub">{num(row.completedCount)} дууссан</small>
                  </td>
                  <td>{dateOnly(row.lastRead)}</td>
                  <td>{dateOnly(row.createdAt)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => openDetail(row._id)}
                      >
                        Дэлгэрэнгүй
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!rows.length && <div className="empty-state small-empty">Хэрэглэгч олдсонгүй</div>}

          <div className="pager">
            <button
              type="button"
              className="button button-outline button-small"
              disabled={page <= 1}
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
              disabled={page >= meta.pages}
              onClick={() => goPage(page + 1)}
            >
              Дараах
            </button>
          </div>
        </div>
      )}

      {detail && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => event.target === event.currentTarget && closeDetail()}
        >
          <div className="modal detail-modal">
            {detail.loading ? (
              <Loader />
            ) : (
              <>
                <div className="modal-head">
                  <div className="detail-identity">
                    <span className="user-avatar-sm large">
                      {detail.user.avatar ? (
                        <img src={assetUrl(detail.user.avatar)} alt="" />
                      ) : (
                        initials(detail.user.name)
                      )}
                    </span>
                    <div>
                      <div className="eyebrow">USER DETAILS</div>
                      <h2>{detail.user.name}</h2>
                      <p>{detail.user.email}</p>
                    </div>
                  </div>
                  <button type="button" className="icon-button" onClick={closeDetail}>
                    <X />
                  </button>
                </div>

                <div className="detail-stats">
                  <div>
                    <small>Худалдан авалт</small>
                    <b>{num(detail.summary.purchaseCount)}</b>
                  </div>
                  <div>
                    <small>Нийт зарцуулсан</small>
                    <b>{money(detail.summary.totalSpent)}</b>
                  </div>
                  <div>
                    <small>Уншилт</small>
                    <b>{num(detail.summary.readingCount)}</b>
                  </div>
                  <div>
                    <small>Дууссан</small>
                    <b>{num(detail.summary.completedCount)}</b>
                  </div>
                  <div>
                    <small>Хадгалсан</small>
                    <b>{num(detail.summary.savedCount)}</b>
                  </div>
                  <div>
                    <small>Сэтгэгдэл</small>
                    <b>{num(detail.summary.reviewCount)}</b>
                  </div>
                </div>

                <div className="detail-controls">
                  <label className="field-label">
                    Эрх
                    <select
                      value={roleDraft}
                      disabled={isSelf || detailLoading}
                      onChange={(event) => setRoleDraft(event.target.value)}
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>

                  <label className="field-label">
                    Төлөв
                    <select
                      value={statusDraft}
                      disabled={isSelf || detailLoading}
                      onChange={(event) => setStatusDraft(event.target.value)}
                    >
                      <option value="active">Идэвхтэй</option>
                      <option value="blocked">Хаагдсан</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    className="button button-dark"
                    onClick={saveUser}
                    disabled={saving || isSelf || detailLoading}
                  >
                    {saving ? "Хадгалж байна..." : "Хадгалах"}
                  </button>
                  {isSelf && (
                    <p className="detail-hint">
                      Өөрийн бүртгэлийн эрх, төлөвийг өөрчлөх боломжгүй.
                    </p>
                  )}
                </div>

                <div className="detail-columns">
                  <div className="detail-block">
                    <h3>
                      <ShieldCheck size={16} /> Худалдан авалтын түүх
                    </h3>
                    <div className="detail-list">
                      {detail.purchases.map((item) => (
                        <div key={item._id} className="detail-row">
                          <span>
                            <b>{item.book?.title || "Ном"}</b>
                            <small>{item.volume?.title || "Боть"}</small>
                          </span>
                          <span className="detail-row-side">
                            <b>{money(item.amount)}</b>
                            <small className={`status-pill ${item.paymentStatus}`}>
                              {PAYMENT_STATUS_LABELS[item.paymentStatus] || item.paymentStatus}
                            </small>
                          </span>
                        </div>
                      ))}
                      {!detail.purchases.length && (
                        <p className="dash-empty">Худалдан авалт алга</p>
                      )}
                    </div>
                  </div>

                  <div className="detail-block">
                    <h3>
                      <BookOpen size={16} /> Уншилтын идэвх
                    </h3>
                    <div className="detail-list">
                      {detail.progress.map((item) => {
                        const total = item.totalPages || item.volume?.totalPages || 0;
                        const percent = total
                          ? Math.min(100, Math.round((item.currentPage / total) * 100))
                          : 0;
                        return (
                          <div key={item._id} className="detail-row">
                            <span>
                              <b>{item.book?.title || "Ном"}</b>
                              <small>
                                {item.volume?.title || "Боть"} · {item.currentPage}
                                {total ? ` / ${total}` : ""} хуудас
                              </small>
                            </span>
                            <span className="detail-row-side">
                              <b>{percent}%</b>
                              <small>{dateTime(item.updatedAt)}</small>
                            </span>
                          </div>
                        );
                      })}
                      {!detail.progress.length && (
                        <p className="dash-empty">Уншилтын түүх алга</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="detail-foot">
                  <span>
                    {statusDraft === "blocked" ? (
                      <>
                        <Ban size={14} /> Хаагдсан бол нэвтрэх боломжгүй
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={14} /> Идэвхтэй бүртгэл
                      </>
                    )}
                  </span>
                  <span>Бүртгэсэн: {dateOnly(detail.user.createdAt)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
