// import { useEffect, useState } from "react";
// import { BadgePercent, Check, ShieldCheck, Tag, X } from "lucide-react";
// import api, { getError } from "../api";
// import { formatPrice } from "../price";

// // Бүх худалдан авалтын нэг цонх: дүнгийн задаргаа, промо код, баталгаажуулалт.
// // endpoint нь шууд авах (/purchases/volume/:id), багц (/purchases/book/:id/bundle),
// // эсвэл сагс (/purchases/cart) руу чиглэнэ — дүн бүр ижил дүрмээр харагдана.
// export default function CheckoutModal({
//   open,
//   eyebrow = "CHECKOUT",
//   title = "Төлбөрийн дэлгэрэнгүй",
//   note,
//   items = [],
//   total = 0,
//   preDiscount = 0,
//   preDiscountLabel = "Хөнгөлөлт",
//   endpoint,
//   payload,
//   ctaLabel = "Төлбөр төлөх",
//   busyLabel = "Бүртгэж байна...",
//   onClose,
//   onSuccess,
// }) {
//   const [code, setCode] = useState("");
//   const [coupon, setCoupon] = useState(null);
//   const [couponError, setCouponError] = useState("");
//   const [busy, setBusy] = useState("");

//   // Цонх нээгдэх бүрд промо кодын төлөвийг цэвэрлэнэ
//   useEffect(() => {
//     if (!open) return;
//     setCode("");
//     setCoupon(null);
//     setCouponError("");
//     setBusy("");
//   }, [open]);

//   useEffect(() => {
//     if (!open) return;

//     const onKey = (event) => {
//       if (event.key === "Escape") onClose?.();
//     };

//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, [open, onClose]);

//   if (!open) return null;

//   // Промо код нь багцын хөнгөлөлтийн дараах дүнгээс тооцогдоно (сервертэй ижил)
//   const base = Math.max(0, Number(total) - Number(preDiscount));
//   const discount = coupon?.discount || 0;
//   const payable = Math.max(0, base - discount);

//   const applyCoupon = async () => {
//     if (!code.trim()) return;

//     setBusy("coupon");
//     setCouponError("");

//     try {
//       const { data } = await api.post("/purchases/coupon/validate", {
//         code: code.trim(),
//         amount: base,
//       });
//       setCoupon(data.data);
//     } catch (e) {
//       setCoupon(null);
//       setCouponError(getError(e));
//     } finally {
//       setBusy("");
//     }
//   };

//   const checkout = async () => {
//     if (!endpoint) return;

//     setBusy("pay");
//     setCouponError("");

//     try {
//       const { data } = await api.post(endpoint, {
//         ...payload,
//         couponCode: coupon?.code || undefined,
//       });
//       onSuccess?.(data);
//     } catch (e) {
//       setCouponError(getError(e));
//     } finally {
//       setBusy("");
//     }
//   };

//   return (
//     <div
//       className="modal-backdrop"
//       onMouseDown={(event) =>
//         event.target === event.currentTarget && onClose?.()
//       }
//     >
//       <div
//         className="modal checkout-modal"
//         role="dialog"
//         aria-modal="true"
//         aria-label={title}
//       >
//         <div className="modal-head">
//           <div>
//             <div className="eyebrow">{eyebrow}</div>
//             <h2>{title}</h2>
//           </div>
//           <button
//             type="button"
//             className="icon-button"
//             onClick={onClose}
//             aria-label="Хаах"
//           >
//             <X size={18} />
//           </button>
//         </div>

//         {items.length ? (
//           <div className="checkout-items">
//             {items.map((item) => (
//               <div className="checkout-item" key={item.key || item.label}>
//                 <div>
//                   <b>{item.label}</b>
//                   {item.note ? <small>{item.note}</small> : null}
//                 </div>
//                 <span>{formatPrice(item.price)}</span>
//               </div>
//             ))}
//           </div>
//         ) : null}

//         <div className="checkout-lines">
//           <div className="checkout-line">
//             <span>Ботийн дүн</span>
//             <b>{formatPrice(total)}</b>
//           </div>
//           {preDiscount > 0 ? (
//             <div className="checkout-line discount">
//               <span>
//                 <BadgePercent size={14} /> {preDiscountLabel}
//               </span>
//               <b>−{formatPrice(preDiscount)}</b>
//             </div>
//           ) : null}
//           {coupon ? (
//             <div className="checkout-line discount">
//               <span>
//                 <Tag size={14} /> {coupon.code}
//               </span>
//               <b>−{formatPrice(discount)}</b>
//             </div>
//           ) : null}
//           <div className="checkout-line total">
//             <span>Төлөх</span>
//             <b>{formatPrice(payable)}</b>
//           </div>
//         </div>

//         <div className="coupon-box">
//           <input
//             value={code}
//             onChange={(event) => {
//               setCode(event.target.value.toUpperCase());
//               setCouponError("");
//             }}
//             placeholder="Промо код"
//             disabled={Boolean(coupon) || busy === "pay"}
//           />
//           {coupon ? (
//             <button
//               type="button"
//               className="button button-outline button-small"
//               onClick={() => {
//                 setCoupon(null);
//                 setCode("");
//               }}
//               disabled={busy === "pay"}
//             >
//               Арилгах
//             </button>
//           ) : (
//             <button
//               type="button"
//               className="button button-outline button-small"
//               onClick={applyCoupon}
//               disabled={busy === "coupon" || busy === "pay" || !code.trim()}
//             >
//               {busy === "coupon" ? "Шалгаж..." : "Хэрэглэх"}
//             </button>
//           )}
//         </div>
//         {couponError ? <p className="coupon-error">{couponError}</p> : null}
//         {coupon ? (
//           <p className="coupon-ok">
//             <Check size={13} /> {coupon.code} код хүчинтэй
//             {coupon.description ? ` · ${coupon.description}` : ""}
//           </p>
//         ) : null}

//         <button
//           type="button"
//           className="button button-dark full-button"
//           onClick={checkout}
//           disabled={busy === "pay" || !endpoint}
//         >
//           <ShieldCheck size={16} />
//           {busy === "pay" ? busyLabel : ctaLabel}
//         </button>
//         <small className="checkout-note">
//           {note ||
//             "Төлбөр баталгаажсаны дараа боть шууд нээгдэнэ. Промо код төлөх дүнгээс хасч тооцогдоно."}
//         </small>
//       </div>
//     </div>
//   );
// }

import { useEffect, useState } from "react";
import { ArrowLeft, BadgePercent, Check, Loader2, ShieldCheck, Tag, X } from "lucide-react";
import api, { getError } from "../api";
import { formatPrice } from "../price";

export default function CheckoutModal({
  open,
  eyebrow = "CHECKOUT",
  title = "Төлбөрийн дэлгэрэнгүй",
  note,
  items = [],
  total = 0,
  preDiscount = 0,
  preDiscountLabel = "Хөнгөлөлт",
  endpoint,
  payload,
  ctaLabel = "Төлбөр төлөх",
  busyLabel = "Бүртгэж байна...",
  onClose,
  onSuccess,
}) {
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [busy, setBusy] = useState(""); // "" | "coupon" | "qr" | "pay"
  const [qpayData, setQpayData] = useState(null); // Wire.mn PaymentIntent объект

  // Цонх нээгдэх бүрд төлөвүүдийг цэвэрлэнэ
  useEffect(() => {
    if (!open) return;
    setCode("");
    setCoupon(null);
    setCouponError("");
    setBusy("");
    setQpayData(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const base = Math.max(0, Number(total) - Number(preDiscount));
  const discount = coupon?.discount || 0;
  const payable = Math.max(0, base - discount);

  // Худалдан авалтыг сервер дээр эцэслэн бүртгэх
  const finalizePurchase = async (paymentIntentId) => {
    setBusy("pay");
    setCouponError("");
    try {
      const { data } = await api.post(endpoint, {
        ...payload,
        couponCode: coupon?.code || undefined,
        paymentIntentId: paymentIntentId || undefined,
      });
      onSuccess?.(data);
    } catch (e) {
      setCouponError(getError(e));
    } finally {
      setBusy("");
    }
  };

  // QPay QR үүссэн үед 3 секунд тутамд төлбөр төлөгдсөн эсэхийг шалгах
  useEffect(() => {
    if (!open || !qpayData?.id) return;

    const timer = setInterval(async () => {
      try {
        const { data } = await api.get(`/payments/status/${qpayData.id}`);
        if (data.status === "succeeded") {
          clearInterval(timer);
          setQpayData(null);
          await finalizePurchase(qpayData.id);
        }
      } catch (err) {
        console.error("QPay төлөв шалгах алдаа:", err);
      }
    }, 3000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, qpayData]);

  if (!open) return null;

  const applyCoupon = async () => {
    if (!code.trim()) return;

    setBusy("coupon");
    setCouponError("");

    try {
      const { data } = await api.post("/purchases/coupon/validate", {
        code: code.trim(),
        amount: base,
      });
      setCoupon(data.data);
    } catch (e) {
      setCoupon(null);
      setCouponError(getError(e));
    } finally {
      setBusy("");
    }
  };

    const handleStartPayment = async () => {
    if (!endpoint) return;

    // Хэрэв 100% хөнгөлөлттэй (0₮) бол шууд бүртгэнэ
    if (payable <= 0) {
      await finalizePurchase(null);
      return;
    }

    // endpoint болон payload-аас боть, номын ID-г автоматаар салгах
    const volumeMatch = endpoint.match(/\/purchases\/(?:volume|gift)\/([^/]+)/);
    const bundleMatch = endpoint.match(/\/purchases\/book\/([^/]+)\/bundle/);

    const volumeId = volumeMatch ? volumeMatch[1] : undefined;
    const bookId = bundleMatch ? bundleMatch[1] : undefined;
    const volumeIds = Array.isArray(payload?.volumeIds) ? payload.volumeIds : undefined;

    // QPay QR үүсгэх
    setBusy("qr");
    setCouponError("");

    try {
      const { data } = await api.post("/payments/create-qpay", {
        amount: payable,
        volumeId,
        volumeIds,
        bookId,
        description: title,
        metadata: {
          endpoint,
          couponCode: coupon?.code || "",
        },
      });
      setQpayData(data.data);
    } catch (e) {
      setCouponError(getError(e));
    } finally {
      setBusy("");
    }
  };


  const qrInfo = qpayData?.next_action?.qr;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) =>
        event.target === event.currentTarget && onClose?.()
      }
    >
      <div
        className="modal checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-head">
          <div>
            <div className="eyebrow">{eyebrow}</div>
            <h2>{title}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Хаах"
          >
            <X size={18} />
          </button>
        </div>

        {/* QPAY QR ДЭЛГЭЦ */}
        {qrInfo ? (
          <div style={{ textAlign: "center", padding: "8px 0" }}>
            <div className="checkout-line total" style={{ marginBottom: 12 }}>
              <span>QPay төлөх дүн</span>
              <b>{formatPrice(payable)}</b>
            </div>

            <img
              src={qrInfo.image_url}
              alt="QPay QR"
              style={{
                width: 210,
                height: 210,
                margin: "0 auto 12px",
                display: "block",
                borderRadius: 10,
                border: "1px solid #e5e7eb",
              }}
            />

            <p style={{ fontSize: 13, opacity: 0.8, marginBottom: 12 }}>
              Банкны апп-аараа QR кодыг уншуулж төлнө үү
            </p>

            {/* Гар утсаар орсон үед банкны апп руу шууд үсрэх линкүүд */}
            {qrInfo.deeplinks?.length ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: 6,
                  maxHeight: 160,
                  overflowY: "auto",
                  marginBottom: 14,
                  padding: 4,
                }}
              >
                {qrInfo.deeplinks.map((bank, i) => (
                  <a
                    key={i}
                    href={bank.link}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      padding: 6,
                      border: "1px solid rgba(0,0,0,0.1)",
                      borderRadius: 8,
                      textDecoration: "none",
                      color: "inherit",
                      fontSize: 10,
                    }}
                  >
                    <img
                      src={bank.logo}
                      alt={bank.name}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        marginBottom: 4,
                        objectFit: "cover",
                      }}
                    />
                    <span style={{ lineHeight: 1.15 }}>{bank.description}</span>
                  </a>
                ))}
              </div>
            ) : null}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 500,
                marginBottom: 12,
              }}
            >
              <Loader2 size={15} className="spin" />
              <span>Төлбөр баталгаажихыг хүлээж байна...</span>
            </div>

            {couponError ? <p className="coupon-error">{couponError}</p> : null}

            <button
              type="button"
              className="button button-outline full-button"
              onClick={() => setQpayData(null)}
              disabled={busy === "pay"}
            >
              <ArrowLeft size={15} /> Буцах
            </button>
          </div>
        ) : (
          /* ЭНГИЙН ЗАХИАЛГА БА ПРОМО КОДНЫ ДЭЛГЭЦ */
          <>
            {items.length ? (
              <div className="checkout-items">
                {items.map((item) => (
                  <div className="checkout-item" key={item.key || item.label}>
                    <div>
                      <b>{item.label}</b>
                      {item.note ? <small>{item.note}</small> : null}
                    </div>
                    <span>{formatPrice(item.price)}</span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="checkout-lines">
              <div className="checkout-line">
                <span>Ботийн дүн</span>
                <b>{formatPrice(total)}</b>
              </div>
              {preDiscount > 0 ? (
                <div className="checkout-line discount">
                  <span>
                    <BadgePercent size={14} /> {preDiscountLabel}
                  </span>
                  <b>−{formatPrice(preDiscount)}</b>
                </div>
              ) : null}
              {coupon ? (
                <div className="checkout-line discount">
                  <span>
                    <Tag size={14} /> {coupon.code}
                  </span>
                  <b>−{formatPrice(discount)}</b>
                </div>
              ) : null}
              <div className="checkout-line total">
                <span>Төлөх</span>
                <b>{formatPrice(payable)}</b>
              </div>
            </div>

            <div className="coupon-box">
              <input
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase());
                  setCouponError("");
                }}
                placeholder="Промо код"
                disabled={Boolean(coupon) || busy === "pay" || busy === "qr"}
              />
              {coupon ? (
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={() => {
                    setCoupon(null);
                    setCode("");
                  }}
                  disabled={busy === "pay" || busy === "qr"}
                >
                  Арилгах
                </button>
              ) : (
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={applyCoupon}
                  disabled={
                    busy === "coupon" ||
                    busy === "pay" ||
                    busy === "qr" ||
                    !code.trim()
                  }
                >
                  {busy === "coupon" ? "Шалгаж..." : "Хэрэглэх"}
                </button>
              )}
            </div>
            {couponError ? <p className="coupon-error">{couponError}</p> : null}
            {coupon ? (
              <p className="coupon-ok">
                <Check size={13} /> {coupon.code} код хүчинтэй
                {coupon.description ? ` · ${coupon.description}` : ""}
              </p>
            ) : null}

            <button
              type="button"
              className="button button-dark full-button"
              onClick={handleStartPayment}
              disabled={busy === "pay" || busy === "qr" || !endpoint}
            >
              <ShieldCheck size={16} />
              {busy === "qr"
                ? "QPay QR үүсгэж байна..."
                : busy === "pay"
                  ? busyLabel
                  : ctaLabel}
            </button>
            <small className="checkout-note">
              {note ||
                "Төлбөр баталгаажсаны дараа боть шууд нээгдэнэ. Промо код төлөх дүнгээс хасч тооцогдоно."}
            </small>
          </>
        )}
      </div>
    </div>
  );
}