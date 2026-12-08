import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellOff, CheckCheck } from "lucide-react";
import { useNotifications } from "../context/NotificationContext";
import { timeAgo, typeMeta } from "../notifications";
import Loader from "../components/Loader";

const TABS = [
  { key: "all", label: "Бүгд" },
  { key: "unread", label: "Уншаагүй" },
];

export default function Notifications() {
  const { items, unread, ready, markRead, markAllRead } = useNotifications();
  const [tab, setTab] = useState("all");
  const navigate = useNavigate();

  const list =
    tab === "unread" ? items.filter((item) => !item.isRead) : items;

  const open = (item) => {
    if (!item.isRead) markRead(item._id);
    if (item.link) navigate(item.link);
  };

  if (!ready) return <Loader />;

  return (
    <section className="container page-section notif-page">
      <div className="page-intro">
        <div className="eyebrow">YOUR UPDATES</div>
        <h1>Мэдэгдэл</h1>
        <p>
          Бэлэг ном, шинэ ном болон шинээр нэмэгдсэн ботиудын мэдээлэл энд
          хадгалагдана.
        </p>
      </div>

      <div className="notif-toolbar">
        <div className="shelf-tabs">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={tab === key ? "shelf-tab active" : "shelf-tab"}
              onClick={() => setTab(key)}
            >
              {label}
              <b>{key === "unread" ? unread : items.length}</b>
            </button>
          ))}
        </div>

        {unread > 0 && (
          <button
            type="button"
            className="button button-outline button-small"
            onClick={markAllRead}
          >
            <CheckCheck size={15} /> Бүгдийг уншсан болгох
          </button>
        )}
      </div>

      {list.length ? (
        <div className="notif-cards">
          {list.map((item) => {
            const { icon: Icon, label } = typeMeta(item.type);

            return (
              <button
                key={item._id}
                type="button"
                className={item.isRead ? "notif-card" : "notif-card unread"}
                onClick={() => open(item)}
              >
                <span className={`notif-icon ${item.type}`}>
                  <Icon size={17} />
                </span>
                <span className="notif-body">
                  <small className="notif-type">{label}</small>
                  <b>{item.title}</b>
                  {item.message ? <span>{item.message}</span> : null}
                  <small>{timeAgo(item.createdAt)}</small>
                </span>
                {!item.isRead && <i className="notif-mark" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <BellOff size={30} />
          <h3>
            {tab === "unread" ? "Уншаагүй мэдэгдэл алга" : "Мэдэгдэл алга"}
          </h3>
          <p>Шинэ ном, боть эсвэл бэлэг ирэхэд энд харагдана.</p>
        </div>
      )}
    </section>
  );
}
