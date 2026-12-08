import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Bell, CheckCheck } from "lucide-react";
import { useNotifications } from "../context/NotificationContext";
import { timeAgo, typeMeta } from "../notifications";

export default function NotificationBell() {
  const { items, unread, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const openItem = (item) => {
    setOpen(false);
    if (!item.isRead) markRead(item._id);
    if (item.link) navigate(item.link);
  };

  return (
    <div className="notif" ref={wrapRef}>
      <button
        type="button"
        className={open ? "notif-bell open" : "notif-bell"}
        onClick={() => setOpen((value) => !value)}
        aria-label="Мэдэгдэл"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Bell size={19} />
        {unread > 0 ? <b>{unread > 9 ? "9+" : unread}</b> : null}
      </button>

      {open && (
        <div className="notif-menu" role="dialog" aria-label="Мэдэгдэл">
          <div className="notif-head">
            <div>
              <b>Мэдэгдэл</b>
              <small>{unread ? `${unread} уншаагүй` : "Бүгдийг уншсан"}</small>
            </div>
            {unread > 0 && (
              <button type="button" onClick={markAllRead}>
                <CheckCheck size={14} /> Бүгдийг унших
              </button>
            )}
          </div>

          <div className="notif-list">
            {items.length ? (
              items.slice(0, 6).map((item) => {
                const { icon: Icon } = typeMeta(item.type);

                return (
                  <button
                    key={item._id}
                    type="button"
                    className={item.isRead ? "notif-item" : "notif-item unread"}
                    onClick={() => openItem(item)}
                  >
                    <span className={`notif-icon ${item.type}`}>
                      <Icon size={15} />
                    </span>
                    <span className="notif-body">
                      <b>{item.title}</b>
                      {item.message ? <span>{item.message}</span> : null}
                      <small>{timeAgo(item.createdAt)}</small>
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="notif-empty">
                <Bell size={20} />
                <span>Одоогоор мэдэгдэл байхгүй.</span>
              </div>
            )}
          </div>

          <Link
            to="/notifications"
            className="notif-all"
            onClick={() => setOpen(false)}
          >
            Бүх мэдэгдэл <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </div>
  );
}
