import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ShoppingBag, Wallet, ArrowRight } from "lucide-react";
import api, { assetUrl, getError } from "../api";
import { formatPrice } from "../price";
import Loader from "../components/Loader";

export default function MyBooks() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ count: 0, totalSpent: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .get("/purchases/my")
      .then((r) => {
        setItems(r.data.data || []);
        setSummary(r.data.summary || { count: 0, totalSpent: 0 });
      })
      .catch((e) => setError(getError(e)))
      .finally(() => setLoading(false));
  }, []);
  return (
    <section className="container page-section">
      <div className="page-intro">
        <div className="eyebrow">PURCHASED LIBRARY</div>
        <h1>Миний ном</h1>
        <p>
          Худалдан авсан ботиуд энд хадгалагдаж, хүссэн үедээ уншиж болно.
        </p>
      </div>
      {loading ? (
        <Loader />
      ) : error ? (
        <div className="notice error">{error}</div>
      ) : items.length ? (
        <>
          <div className="purchase-summary">
            <div>
              <ShoppingBag />
              <span>
                <b>{summary.count}</b>
                <small>Худалдан авсан боть</small>
              </span>
            </div>
            <div>
              <Wallet />
              <span>
                <b>{`${(Number(summary.totalSpent) || 0).toLocaleString()} ₮`}</b>
                <small>Нийт төлсөн дүн</small>
              </span>
            </div>
          </div>
          <div className="reading-list">
            {items.map((item) => {
              // Ботьдөө нүүр зураг байвал түүнийг, эс бөгөөс номын нүүр зургийг харуулна
              const cover = item.volume?.image || item.book?.image;

              return (
                <div className="reading-card" key={item._id}>
                  <div className="reading-cover">
                    {cover ? (
                      <img
                        src={assetUrl(cover)}
                        alt={item.volume?.title || item.book?.title}
                      />
                    ) : (
                      <BookOpen />
                    )}
                  </div>
                  <div className="reading-content">
                    <div className="reading-tags">
                      <span className="category-pill">
                        {item.book?.category || "Ерөнхий"}
                      </span>
                      {item.isGift ? (
                        <span className="category-pill pill-gift">Бэлэг</span>
                      ) : null}
                      {item.discountAmount > 0 ? (
                        <span className="category-pill pill-discount">
                          −{formatPrice(item.discountAmount)}
                        </span>
                      ) : null}
                    </div>
                    <h3>{item.book?.title || "Ном"}</h3>
                    <p>
                      {item.volume?.volumeNumber}-р боть ·{" "}
                      {item.volume?.title || "Боть"}
                    </p>
                    <small>
                      {formatPrice(item.amount)} ·{" "}
                      {new Date(item.createdAt).toLocaleDateString()}
                      {item.isGift && item.giftedBy?.name
                        ? ` · ${item.giftedBy.name}-аас бэлэг`
                        : ""}
                    </small>
                    {item.isGift && item.giftMessage ? (
                      <p className="gift-quote">“{item.giftMessage}”</p>
                    ) : null}
                  </div>
                  <Link
                    to={`/read/${item.volume?._id}`}
                    className="button button-dark button-small"
                  >
                    Унших <ArrowRight size={15} />
                  </Link>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <ShoppingBag size={32} />
          <h3>Худалдан авсан ном алга</h3>
          <p>
            Номын сангаас сонгосон номоо худалдан аваад үргэлжлүүлэн уншина уу.
          </p>
          <Link className="button button-dark" to="/library">
            Ном үзэх
          </Link>
        </div>
      )}
    </section>
  );
}
