import { useCallback, useEffect, useState } from "react";
import {
  Search,
  X,
  Download,
  CheckCircle2,
  RotateCcw,
  Wallet,
  Clock,
  Receipt,
} from "lucide-react";
import api, { assetUrl, getError } from "../../api";
import Loader from "../../components/Loader";
import { useToast } from "../../context/ToastContext";
import {
  money,
  num,
  dateOnly,
  dateTime,
  initials,
  METHOD_LABELS,
  METHOD_OPTIONS,
  PAYMENT_STATUS_LABELS,
} from "../../adminUtils";

const EMPTY_FILTERS = { search: "", status: "", method: "" };

const STATUS_OPTIONS = [
  { value: "paid", label: "Төлөгдсөн" },
  { value: "pending", label: "Хүлээгдэж буй" },
  { value: "failed", label: "Амжилтгүй" },
  { value: "refunded", label: "Буцаагдсан" },
];

const shortId = (id) => String(id || "").slice(-8).toUpperCase();

export default function PaymentsPanel() {
  const { notify, confirm } = useToast();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ paid: 0, pending: 0, failed: 0, refunded: 0, count: 0 });
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [detail, setDetail] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (targetPage, targetFilters) => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/payments", {
        params: { ...targetFilters, page: targetPage, limit: 10 },
      });
      setRows(data.data || []);
      setSummary(data.summary || {});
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

  const openDetail = (payment) => {
    setDetail(payment);
    setDraft({
      paymentStatus: payment.paymentStatus,
      paymentMethod: payment.paymentMethod,
      bank: payment.bank || "",
      payerName: payment.payerName || "",
      transactionId: payment.transactionId || "",
    });
  };

  const closeDetail = () => {
    setDetail(null);
    setDraft(null);
  };

  const syncPayment = (updated) => {
    setRows((prev) => prev.map((row) => (row._id === updated._id ? { ...row, ...updated } : row)));
    setDetail((prev) => (prev ? { ...prev, ...updated } : prev));
  };

  const saveDetail = async () => {
    if (!detail || !draft) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/admin/payments/${detail._id}`, draft);
      syncPayment(data.data);
      notify.success(data.message || "Төлбөрийн мэдээлэл шинэчлэгдлээ.");
      load(page, applied);
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (paymentStatus, question) => {
    if (!detail) return;
    const ok = await confirm({
      title: PAYMENT_STATUS_LABELS[paymentStatus],
      message: question,
      confirmText: "Тийм",
    });
    if (!ok) return;

    setSaving(true);
    try {
      const { data } = await api.put(`/admin/payments/${detail._id}`, { paymentStatus });
      syncPayment(data.data);
      setDraft((prev) => (prev ? { ...prev, paymentStatus } : prev));
      notify.success(data.message || "Төлөв шинэчлэгдлээ.");
      load(page, applied);
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const downloadReport = async () => {
    setExporting(true);
    try {
      const response = await api.get("/admin/payments/export", {
        params: applied,
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `payments-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify.success("Excel тайлан татагдлаа.");
    } catch {
      notify.error("Тайлан татахад алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="admin-panel">
      <div className="pay-summary">
        <div className="pay-tile paid">
          <Wallet />
          <span>
            <b>{money(summary.paid)}</b>
            <small>Төлөгдсөн орлого</small>
          </span>
        </div>
        <div className="pay-tile pending">
          <Clock />
          <span>
            <b>{money(summary.pending)}</b>
            <small>Хүлээгдэж буй</small>
          </span>
        </div>
        <div className="pay-tile refunded">
          <RotateCcw />
          <span>
            <b>{money(summary.refunded)}</b>
            <small>Буцаагдсан</small>
          </span>
        </div>
        <div className="pay-tile">
          <Receipt />
          <span>
            <b>{num(summary.count)}</b>
            <small>Нийт гүйлгээ</small>
          </span>
        </div>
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
            placeholder="Нэр, имэйл, гүйлгээний дугаар, банк"
          />
        </form>

        <select
          className="select-box"
          value={filters.status}
          onChange={(event) => {
            setFilters({ ...filters, status: event.target.value });
            applyFilters({ status: event.target.value });
          }}
        >
          <option value="">Бүх төлөв</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          className="select-box"
          value={filters.method}
          onChange={(event) => {
            setFilters({ ...filters, method: event.target.value });
            applyFilters({ method: event.target.value });
          }}
        >
          <option value="">Бүх систем</option>
          {METHOD_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <span className="filter-count">{num(meta.total)} гүйлгээ</span>

        <button
          type="button"
          className="button button-dark button-small"
          onClick={downloadReport}
          disabled={exporting}
        >
          <Download size={14} />
          {exporting ? "Татаж байна..." : "Excel тайлан"}
        </button>
      </div>

      {loading ? (
        <Loader />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table pay-table">
            <thead>
              <tr>
                <th>Төлбөр</th>
                <th>Хэрэглэгч</th>
                <th>Ном / Боть</th>
                <th>Дүн</th>
                <th>Систем</th>
                <th>Төлөв</th>
                <th>Огноо</th>
                <th>Үйлдэл</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row._id}>
                  <td>
                    <b className="table-strong mono">{shortId(row._id)}</b>
                    <small className="table-sub">{row.transactionId}</small>
                  </td>
                  <td>
                    <div className="table-book">
                      <span className="user-avatar-sm">
                        {row.user?.avatar ? (
                          <img src={assetUrl(row.user.avatar)} alt="" />
                        ) : (
                          initials(row.user?.name || "?")
                        )}
                      </span>
                      <span className="table-user">
                        <b>{row.user?.name || "Устсан хэрэглэгч"}</b>
                        <small>{row.user?.email || "—"}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <b className="table-strong">{row.book?.title || "Ном"}</b>
                    <small className="table-sub">{row.volume?.title || "Боть"}</small>
                  </td>
                  <td>
                    <b className="table-strong">{money(row.amount)}</b>
                  </td>
                  <td>{METHOD_LABELS[row.paymentMethod] || row.paymentMethod}</td>
                  <td>
                    <span className={`status-pill ${row.paymentStatus}`}>
                      {PAYMENT_STATUS_LABELS[row.paymentStatus] || row.paymentStatus}
                    </span>
                  </td>
                  <td>
                    <b className="table-strong small-strong">{dateOnly(row.paidAt)}</b>
                    <small className="table-sub">{dateTime(row.createdAt)}</small>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button type="button" className="link-button" onClick={() => openDetail(row)}>
                        Дэлгэрэнгүй
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!rows.length && <div className="empty-state small-empty">Гүйлгээ олдсонгүй</div>}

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

      {detail && draft && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => event.target === event.currentTarget && closeDetail()}
        >
          <div className="modal detail-modal">
            <div className="modal-head">
              <div>
                <div className="eyebrow">PAYMENT DETAILS</div>
                <h2>{money(detail.amount)}</h2>
                <p>
                  {detail.book?.title || "Ном"} · {detail.volume?.title || "Боть"}
                </p>
              </div>
              <button type="button" className="icon-button" onClick={closeDetail}>
                <X />
              </button>
            </div>

            <div className="pay-facts">
              <div>
                <small>Payment ID</small>
                <b className="mono">{String(detail._id)}</b>
              </div>
              <div>
                <small>Гүйлгээний дугаар</small>
                <b className="mono">{detail.transactionId || "—"}</b>
              </div>
              <div>
                <small>Хэрэглэгч</small>
                <b>{detail.user?.name || "Устсан хэрэглэгч"}</b>
              </div>
              <div>
                <small>Имэйл</small>
                <b>{detail.user?.email || "—"}</b>
              </div>
              <div>
                <small>Төлбөрийн систем</small>
                <b>{METHOD_LABELS[detail.paymentMethod] || detail.paymentMethod}</b>
              </div>
              <div>
                <small>Төлсөн банк</small>
                <b>{detail.bank || "—"}</b>
              </div>
              <div>
                <small>Төлөгчийн нэр</small>
                <b>{detail.payerName || "—"}</b>
              </div>
              <div>
                <small>Төлсөн огноо</small>
                <b>{dateTime(detail.paidAt)}</b>
              </div>
              <div>
                <small>Үүссэн огноо</small>
                <b>{dateTime(detail.createdAt)}</b>
              </div>
              <div>
                <small>Буцаасан огноо</small>
                <b>{detail.refundedAt ? dateTime(detail.refundedAt) : "—"}</b>
              </div>
            </div>

            <div className="pay-actions">
              <button
                type="button"
                className="button button-dark button-small"
                disabled={saving || detail.paymentStatus === "paid"}
                onClick={() =>
                  changeStatus("paid", "Энэ гүйлгээг төлөгдсөн гэж баталгаажуулах уу?")
                }
              >
                <CheckCircle2 size={14} /> Төлбөр баталгаажуулах
              </button>
              <button
                type="button"
                className="button button-outline button-small"
                disabled={saving || detail.paymentStatus === "refunded"}
                onClick={() => changeStatus("refunded", "Гүйлгээг буцаах уу? Буцаалтын огноо бүртгэгдэнэ.")}
              >
                <RotateCcw size={14} /> Буцаалт хийх
              </button>
              <span className={`status-pill ${detail.paymentStatus}`}>
                {PAYMENT_STATUS_LABELS[detail.paymentStatus] || detail.paymentStatus}
              </span>
            </div>

            <div className="pay-form">
              <label className="field-label">
                Төлөв
                <select
                  value={draft.paymentStatus}
                  onChange={(event) => setDraft({ ...draft, paymentStatus: event.target.value })}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Төлбөрийн систем
                <select
                  value={draft.paymentMethod}
                  onChange={(event) => setDraft({ ...draft, paymentMethod: event.target.value })}
                >
                  {METHOD_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Банк
                <input
                  value={draft.bank}
                  onChange={(event) => setDraft({ ...draft, bank: event.target.value })}
                  placeholder="Хаан банк"
                />
              </label>
              <label className="field-label">
                Төлөгчийн нэр
                <input
                  value={draft.payerName}
                  onChange={(event) => setDraft({ ...draft, payerName: event.target.value })}
                  placeholder="Дансаар шилжүүлсэн нэр"
                />
              </label>
              <label className="field-label span-2">
                Гүйлгээний дугаар
                <input
                  value={draft.transactionId}
                  onChange={(event) => setDraft({ ...draft, transactionId: event.target.value })}
                  placeholder="TXN-..."
                />
              </label>
            </div>

            <div className="detail-foot">
              <button
                type="button"
                className="button button-dark button-small"
                onClick={saveDetail}
                disabled={saving}
              >
                {saving ? "Хадгалж байна..." : "Хадгалах"}
              </button>
              <span>Шинэчлэгдсэн: {dateTime(detail.updatedAt)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
