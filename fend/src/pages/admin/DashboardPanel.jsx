import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Users,
  BookOpen,
  Layers3,
  ShoppingBag,
  Wallet,
  CalendarDays,
  TrendingUp,
  Eye,
} from "lucide-react";
import api, { assetUrl, getError } from "../../api";
import Loader from "../../components/Loader";
import { LineChart, BarList } from "../../components/Charts";
import {
  money,
  num,
  dateOnly,
  initials,
  PAYMENT_STATUS_LABELS,
} from "../../adminUtils";

const CARDS = [
  { key: "users", label: "Нийт хэрэглэгч", icon: Users, format: num },
  { key: "books", label: "Нийт ном", icon: BookOpen, format: num },
  { key: "volumes", label: "Нийт боть", icon: Layers3, format: num },
  { key: "purchases", label: "Нийт худалдан авалт", icon: ShoppingBag, format: num },
  { key: "revenue", label: "Нийт орлого", icon: Wallet, format: money },
  { key: "todayRevenue", label: "Өнөөдрийн орлого", icon: CalendarDays, format: money },
  { key: "monthRevenue", label: "Энэ сарын орлого", icon: TrendingUp, format: money },
  { key: "activeReaders", label: "Идэвхтэй уншигч", icon: Eye, format: num },
];

export default function DashboardPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [, setParams] = useSearchParams();

  useEffect(() => {
    let cancelled = false;

    api
      .get("/admin/stats")
      .then(({ data: payload }) => !cancelled && setData(payload.data))
      .catch((err) => !cancelled && setError(getError(err)))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <Loader />;
  if (error) return <div className="notice error">{error}</div>;

  const totals = data?.totals || {};
  const topBooks = (data?.topBooks || []).map((book) => ({
    key: book._id,
    label: book.title || "Устсан ном",
    note: `${money(book.revenue)} · ${num(book.sales)} борлуулалт`,
    value: book.sales,
  }));

  return (
    <div className="dash">
      <div className="admin-stats grid">
        {CARDS.map(({ key, label, icon: Icon, format }) => (
          <div key={key}>
            <Icon />
            <span>
              <b>{format(totals[key])}</b>
              <small>{label}</small>
            </span>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h3>Сарын орлогын график</h3>
              <p>Сүүлийн 12 сарын төлөгдсөн орлого</p>
            </div>
            <b>{money(totals.revenue)}</b>
          </div>
          <LineChart
            data={(data?.revenueSeries || []).map((row) => ({
              label: row.label,
              value: row.value,
            }))}
            format={money}
          />
        </div>

        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h3>Хэрэглэгчийн бүртгэлийн өсөлт</h3>
              <p>Сүүлийн 12 сард бүртгүүлсэн хэрэглэгч</p>
            </div>
            <b>{num(totals.users)}</b>
          </div>
          <LineChart
            data={(data?.signupSeries || []).map((row) => ({
              label: row.label,
              value: row.value,
            }))}
            color="#344b3b"
            format={(value) => `${num(value)} хэрэглэгч`}
          />
        </div>

        <div className="dash-panel span-2">
          <div className="dash-panel-head">
            <div>
              <h3>Хамгийн их борлуулалттай номууд</h3>
              <p>Төлөгдсөн худалдан авалтаар</p>
            </div>
          </div>
          <BarList
            items={topBooks}
            format={(value) => `${num(value)}`}
            emptyText="Худалдан авалт бүртгэгдээгүй байна"
          />
        </div>

        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h3>Сүүлийн бүртгэлүүд</h3>
              <p>Шинээр нэгдсэн хэрэглэгчид</p>
            </div>
          </div>
          <div className="dash-list">
            {(data?.latestUsers || []).map((user) => (
              <button
                key={user._id}
                type="button"
                className="dash-row dash-user"
                onClick={() => setParams({ tab: "users", user: user._id })}
              >
                <span className="user-avatar-sm">
                  {user.avatar ? <img src={assetUrl(user.avatar)} alt="" /> : initials(user.name)}
                </span>
                <span className="dash-row-main">
                  <b>{user.name}</b>
                  <small>{user.email}</small>
                </span>
                <small>{dateOnly(user.createdAt)}</small>
              </button>
            ))}
            {!data?.latestUsers?.length && <p className="dash-empty">Хэрэглэгч алга</p>}
          </div>
        </div>

        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h3>Сүүлийн төлбөрүүд</h3>
              <p>Хамгийн сүүлийн гүйлгээ</p>
            </div>
          </div>
          <div className="dash-list">
            {(data?.latestPayments || []).map((payment) => (
              <div key={payment._id} className="dash-row">
                <span className="dash-row-main">
                  <b>{payment.user?.name || "Хэрэглэгч"}</b>
                  <small>{payment.book?.title || "Ном"}</small>
                </span>
                <span className="dash-row-side">
                  <b>{money(payment.amount)}</b>
                  <small className={`status-pill ${payment.paymentStatus}`}>
                    {PAYMENT_STATUS_LABELS[payment.paymentStatus] || payment.paymentStatus}
                  </small>
                </span>
              </div>
            ))}
            {!data?.latestPayments?.length && <p className="dash-empty">Төлбөр алга</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
