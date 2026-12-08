import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, ShoppingBag, X, Zap } from "lucide-react";
import { assetUrl } from "../api";
import { cartTotal, removeFromCart, useCart } from "../cart";
import { formatPrice } from "../price";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import CheckoutModal from "../components/CheckoutModal";

export default function Cart() {
  const items = useCart();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useToast();
  const [checkout, setCheckout] = useState(null);
  const total = cartTotal(items);

  // Бүх сагсыг нэг дор авах
  const openCartCheckout = () => {
    if (!user) {
      navigate("/login", { state: { from: "/cart" } });
      return;
    }

    setCheckout({
      eyebrow: "SHOPPING CART",
      title: `${items.length} боть авах`,
      items: items.map((item) => ({
        key: item.volumeId,
        label: item.title,
        note: item.bookTitle,
        price: Number(item.price) || 0,
      })),
      total,
      endpoint: "/purchases/cart",
      payload: { volumeIds: items.map((item) => item.volumeId) },
      removeIds: items.map((item) => String(item.volumeId)),
      ctaLabel: "Худалдан авах",
    });
  };

  // Сагснаас нэг ботийг шууд авах
  const openSingleCheckout = (item) => {
    if (!user) {
      navigate("/login", { state: { from: "/cart" } });
      return;
    }

    setCheckout({
      eyebrow: "BUY NOW",
      title: item.title,
      items: [
        {
          key: item.volumeId,
          label: item.title,
          note: item.bookTitle,
          price: Number(item.price) || 0,
        },
      ],
      total: Number(item.price) || 0,
      endpoint: `/purchases/volume/${item.volumeId}`,
      removeIds: [String(item.volumeId)],
      ctaLabel: "Худалдан авах",
    });
  };

  // Амжилттай болсны дараа сагсны төлөвийг цэвэрлэнэ
  const finish = (data) => {
    const bought = (data?.data?.volumes || []).map(String);
    const cartIds = items.map((item) => String(item.volumeId));
    // Бүх сагс авагдсан бол бүгдийг, нэг боть авагдсан бол зөвхөн түүнийг хасна
    const removed =
      checkout?.endpoint === "/purchases/cart"
        ? cartIds
        : bought.length
          ? bought
          : checkout?.removeIds || [];

    removed.forEach((volumeId) => removeFromCart(volumeId));
    setCheckout(null);
    notify.success(data?.message || "Худалдан авалт амжилттай.");

    if (!cartIds.some((id) => !removed.includes(id))) navigate("/my-books");
  };

  if (!items.length) {
    return (
      <section className="container page-section">
        <div className="page-intro">
          <div className="eyebrow">SHOPPING CART</div>
          <h1>Миний сагс</h1>
          <p>Сонгосон ботиуд энд харагдана.</p>
        </div>
        <div className="empty-state">
          <ShoppingBag size={32} />
          <h3>Сагс хоосон байна</h3>
          <p>
            Номын дэлгэрэнгүй хуудаснаас боть нэмээрэй. Шууд авахыг хүсвэл
            тухайн ботийн дэргэдэх «Худалдаж авах» товчийг дарна.
          </p>
          <Link className="button button-dark" to="/library">
            Ном үзэх
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="container page-section">
      <div className="page-intro">
        <div className="eyebrow">SHOPPING CART</div>
        <h1>Миний сагс</h1>
        <p>{items.length} боть сонгогдсон байна.</p>
      </div>

      <div className="cart-layout">
        <div className="cart-list">
          {items.map((item) => (
            <div className="cart-row" key={item.volumeId}>
              <div className="cart-cover">
                {item.image ? (
                  <img src={assetUrl(item.image)} alt="" />
                ) : (
                  <BookOpen />
                )}
              </div>
              <div className="cart-info">
                <b>{item.title}</b>
                <small>{item.bookTitle}</small>
              </div>
              <span className="cart-price">{formatPrice(item.price)}</span>
              <button
                type="button"
                className="text-link cart-buy"
                onClick={() => openSingleCheckout(item)}
                title="Энэ ботийг шууд худалдаж авах"
              >
                <Zap size={14} /> <span>Шууд авах</span>
              </button>
              <button
                type="button"
                className="icon-button danger"
                onClick={() => removeFromCart(item.volumeId)}
                title="Сагснаас хасах"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>

        <aside className="cart-summary">
          <b className="cart-summary-title">Төлбөрийн дүн</b>
          <div className="cart-line">
            <span>Ботийн дүн</span>
            <b>{formatPrice(total)}</b>
          </div>
          <div className="cart-line">
            <span>Ботийн тоо</span>
            <b>{items.length}</b>
          </div>
          <div className="cart-line total">
            <span>Төлөх</span>
            <b>{formatPrice(total)}</b>
          </div>
          <small className="cart-note">
            Промо код ба эцсийн дүнг төлбөрийн цонхонд шалгана. Хөнгөлөлт
            төлөх дүнгээс хасч тооцогдоно.
          </small>

          <button
            type="button"
            className="button button-dark full-button"
            onClick={openCartCheckout}
          >
            Худалдан авах <ArrowRight size={16} />
          </button>
          <small className="cart-note">
            {user
              ? "Төлбөр баталгаажсаны дараа бүх боть шууд нээгдэнэ."
              : "Худалдан авахын тулд эхлээд нэвтэрнэ үү. Сагс хадгалагдана."}
          </small>
        </aside>
      </div>

      <CheckoutModal
        open={Boolean(checkout)}
        eyebrow={checkout?.eyebrow}
        title={checkout?.title}
        items={checkout?.items || []}
        total={checkout?.total || 0}
        endpoint={checkout?.endpoint}
        payload={checkout?.payload}
        ctaLabel={checkout?.ctaLabel}
        onClose={() => setCheckout(null)}
        onSuccess={finish}
      />
    </section>
  );
}
