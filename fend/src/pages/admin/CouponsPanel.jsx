import { useCallback, useEffect, useState } from "react";
import { Plus, Tag, Power, Trash2, TicketPercent } from "lucide-react";
import api, { getError } from "../../api";
import Loader from "../../components/Loader";
import { useToast } from "../../context/ToastContext";
import { dateOnly, money, num } from "../../adminUtils";

const EMPTY_FORM = {
  code: "",
  description: "",
  type: "percent",
  value: "",
  minAmount: "",
  maxUses: "",
  expiresAt: "",
};

const discountLabel = (coupon) =>
  coupon.type === "amount"
    ? money(coupon.value)
    : `${Number(coupon.value)}%`;

export default function CouponsPanel() {
  const { notify, confirm } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/coupons");
      setRows(data.data || []);
    } catch (error) {
      notify.error(getError(error));
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (event) => {
    event.preventDefault();
    setCreating(true);

    try {
      await api.post("/admin/coupons", {
        code: form.code,
        description: form.description,
        type: form.type,
        value: Number(form.value) || 0,
        minAmount: Number(form.minAmount) || 0,
        maxUses: Number(form.maxUses) || 0,
        expiresAt: form.expiresAt || undefined,
      });
      setForm(EMPTY_FORM);
      notify.success("Промо код үүсгэгдлээ.");
      load();
    } catch (error) {
      notify.error(getError(error));
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (coupon) => {
    setBusy(coupon._id);
    try {
      await api.put(`/admin/coupons/${coupon._id}`, {
        active: !coupon.active,
      });
      setRows((prev) =>
        prev.map((row) =>
          row._id === coupon._id ? { ...row, active: !row.active } : row,
        ),
      );
      notify.success(coupon.active ? "Код идэвхгүй боллоо." : "Код идэвхжлээ.");
    } catch (error) {
      notify.error(getError(error));
    } finally {
      setBusy("");
    }
  };

  const remove = async (coupon) => {
    const ok = await confirm({
      title: "Промо код устгах",
      message: `${coupon.code} кодыг устгах уу?`,
      confirmText: "Устгах",
    });
    if (!ok) return;

    setBusy(coupon._id);
    try {
      await api.delete(`/admin/coupons/${coupon._id}`);
      setRows((prev) => prev.filter((row) => row._id !== coupon._id));
      notify.success("Промо код устгагдлаа.");
    } catch (error) {
      notify.error(getError(error));
    } finally {
      setBusy("");
    }
  };

  const activeCount = rows.filter((row) => row.active).length;
  const usage = rows.reduce((sum, row) => sum + (row.usedCount || 0), 0);

  return (
    <div className="admin-panel">
      <div className="pay-summary">
        <div className="pay-tile">
          <TicketPercent />
          <span>
            <b>{num(rows.length)}</b>
            <small>Нийт промо код</small>
          </span>
        </div>
        <div className="pay-tile paid">
          <Power />
          <span>
            <b>{num(activeCount)}</b>
            <small>Идэвхтэй</small>
          </span>
        </div>
        <div className="pay-tile pending">
          <Tag />
          <span>
            <b>{num(usage)}</b>
            <small>Ашигласан тоо</small>
          </span>
        </div>
      </div>

      <form className="coupon-form" onSubmit={create}>
        <label className="field-label">
          Код
          <input
            value={form.code}
            onChange={(event) =>
              setForm({ ...form, code: event.target.value.toUpperCase() })
            }
            placeholder="SUMMER15"
            required
          />
        </label>
        <label className="field-label">
          Тайлбар
          <input
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
            placeholder="Зуны урамшуулал"
          />
        </label>
        <label className="field-label">
          Төрөл
          <select
            value={form.type}
            onChange={(event) => setForm({ ...form, type: event.target.value })}
          >
            <option value="percent">Хувь (%)</option>
            <option value="amount">Дүн (₮)</option>
          </select>
        </label>
        <label className="field-label">
          Утга
          <input
            type="number"
            min="1"
            value={form.value}
            onChange={(event) => setForm({ ...form, value: event.target.value })}
            placeholder={form.type === "percent" ? "15" : "5000"}
            required
          />
        </label>
        <label className="field-label">
          Доод дүн (₮)
          <input
            type="number"
            min="0"
            value={form.minAmount}
            onChange={(event) =>
              setForm({ ...form, minAmount: event.target.value })
            }
            placeholder="0"
          />
        </label>
        <label className="field-label">
          Хэрэглээний хязгаар
          <input
            type="number"
            min="0"
            value={form.maxUses}
            onChange={(event) =>
              setForm({ ...form, maxUses: event.target.value })
            }
            placeholder="0 = хязгааргүй"
          />
        </label>
        <label className="field-label">
          Дуусах огноо
          <input
            type="date"
            value={form.expiresAt}
            onChange={(event) =>
              setForm({ ...form, expiresAt: event.target.value })
            }
          />
        </label>
        <button
          className="button button-dark button-small"
          disabled={creating}
        >
          <Plus size={14} />
          {creating ? "Үүсгэж байна..." : "Код нэмэх"}
        </button>
      </form>

      {loading ? (
        <Loader />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table coupon-table">
            <thead>
              <tr>
                <th>Код</th>
                <th>Хөнгөлөлт</th>
                <th>Доод дүн</th>
                <th>Ашиглалт</th>
                <th>Дуусах</th>
                <th>Төлөв</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((coupon) => {
                const limit = coupon.maxUses || 0;
                const used = coupon.usedCount || 0;
                const expired =
                  coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
                return (
                  <tr key={coupon._id}>
                    <td>
                      <span className="coupon-code">{coupon.code}</span>
                      {coupon.description ? (
                        <small className="table-sub">
                          {coupon.description}
                        </small>
                      ) : null}
                    </td>
                    <td className="table-strong">{discountLabel(coupon)}</td>
                    <td>{coupon.minAmount ? money(coupon.minAmount) : "—"}</td>
                    <td>
                      {num(used)}
                      {limit ? ` / ${num(limit)}` : " / ∞"}
                    </td>
                    <td>{coupon.expiresAt ? dateOnly(coupon.expiresAt) : "—"}</td>
                    <td>
                      <span
                        className={
                          !coupon.active || expired
                            ? "status-pill failed"
                            : "status-pill active"
                        }
                      >
                        {!coupon.active
                          ? "Идэвхгүй"
                          : expired
                            ? "Хугацаа дууссан"
                            : "Идэвхтэй"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          title={coupon.active ? "Идэвхгүй болгох" : "Идэвхжүүлэх"}
                          disabled={busy === coupon._id}
                          onClick={() => toggleActive(coupon)}
                        >
                          <Power size={14} />
                        </button>
                        <button
                          type="button"
                          className="danger-icon"
                          title="Устгах"
                          disabled={busy === coupon._id}
                          onClick={() => remove(coupon)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && (
            <div className="empty-state small-empty">Промо код байхгүй</div>
          )}
        </div>
      )}
    </div>
  );
}
