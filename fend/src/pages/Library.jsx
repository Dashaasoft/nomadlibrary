import { useEffect, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ArrowDownUp,
  Tag,
} from "lucide-react";
import api, { getError } from "../api";
import BookCard from "../components/BookCard";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useSavedBooks } from "../saved";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "newest", label: "Шинээр нэмэгдсэн" },
  { value: "popular", label: "Хамгийн их уншигдсан" },
  { value: "price-asc", label: "Үнэ: багаас их" },
  { value: "price-desc", label: "Үнэ: ихээс бага" },
  { value: "title", label: "Нэрээр (А-Я)" },
];

const PRICES = [
  { value: "all", label: "Бүх үнэ" },
  { value: "free", label: "Үнэгүй" },
  { value: "paid", label: "Төлбөртэй" },
];

export default function Library() {
  const { user } = useAuth();
  const { notify } = useToast();
  const { isSaved, toggle } = useSavedBooks();

  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("newest");
  const [price, setPrice] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryList, setCategoryList] = useState([]);
  const [usedCategories, setUsedCategories] = useState([]);

  useEffect(() => {
    api
      .get("/categories")
      .then((r) =>
        setCategoryList((r.data.data || []).map((c) => c.name).filter(Boolean)),
      )
      .catch(() => setCategoryList([]));
  }, []);

  // Хайлтыг бичих бүрт биш, 400мс зогссоны дараа илгээнэ
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Шүүлтүүр өөрчлөгдөхөд эхний хуудас руу буцаана
  useEffect(() => {
    setPage(1);
  }, [term, category, sort, price]);

  useEffect(() => {
    let alive = true;
    setLoading(true);

    api
      .get("/books", {
        params: {
          search: term || undefined,
          category: category || undefined,
          sort,
          price,
          page,
          limit: PAGE_SIZE,
        },
      })
      .then((r) => {
        if (!alive) return;
        const rows = r.data.data || [];
        setBooks(rows);
        setTotal(r.data.pagination?.total ?? rows.length);
        setTotalPages(Math.max(1, r.data.pagination?.totalPages || 1));
        setUsedCategories((prev) => [
          ...new Set([...prev, ...rows.map((b) => b.category).filter(Boolean)]),
        ]);
        setError("");
      })
      .catch((e) => {
        if (alive) setError(getError(e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [term, category, sort, price, page]);

  const categories = [
    ...new Set([...categoryList, ...usedCategories]),
  ].filter(Boolean);

  const onToggleSave = async (bookId) => {
    try {
      const saved = await toggle(bookId);
      if (saved)
        notify.success(
          "Номыг дараа уншихаар хадгаллаа. Хадгалсан ном хэсгээс үзэж болно.",
        );
      else notify.info("Ном хадгалснаас хасагдлаа.");
    } catch (e) {
      notify.error(getError(e));
    }
  };

  const pageNumbers = [];
  for (let index = 1; index <= totalPages; index += 1) {
    if (
      index === 1 ||
      index === totalPages ||
      Math.abs(index - page) <= 1
    ) {
      pageNumbers.push(index);
    } else if (pageNumbers[pageNumbers.length - 1] !== "…") {
      pageNumbers.push("…");
    }
  }

  return (
    <section className="container page-section">
      <div className="page-intro">
        <div className="eyebrow">DISCOVER YOUR NEXT READ</div>
        <h1>Номын сан</h1>
        <p>Сонирхсон номоо хайж олоод уншиж эхлээрэй.</p>
      </div>

      <div className="library-toolbar">
        <label className="search-box">
          <Search size={19} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Номын нэр эсвэл зохиогчоор хайх..."
          />
          {search && <button onClick={() => setSearch("")}>Арилгах</button>}
        </label>
        <label className="select-box">
          <SlidersHorizontal size={17} />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Бүх ангилал</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="select-box">
          <Tag size={17} />
          <select value={price} onChange={(e) => setPrice(e.target.value)}>
            {PRICES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="select-box">
          <ArrowDownUp size={17} />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="results-line">
        <span>
          {loading ? "Хайж байна..." : `${total} ном олдлоо`}
          {!loading && totalPages > 1 ? ` · ${page}/${totalPages} хуудас` : ""}
        </span>
      </div>

      {loading ? (
        <Loader />
      ) : error ? (
        <div className="notice error">{error}</div>
      ) : books.length ? (
        <>
          <div className="book-grid">
            {books.map((b) => (
              <BookCard
                key={b._id}
                book={b}
                saved={isSaved(b._id)}
                onToggleSave={user ? onToggleSave : undefined}
              />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="pagination" aria-label="Хуудаслалт">
              <button
                type="button"
                className="page-button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft size={16} />
              </button>
              {pageNumbers.map((item, index) =>
                item === "…" ? (
                  <span className="page-gap" key={`gap-${index}`}>
                    …
                  </span>
                ) : (
                  <button
                    type="button"
                    key={item}
                    className={`page-button${item === page ? " active" : ""}`}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </button>
                ),
              )}
              <button
                type="button"
                className="page-button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="empty-state">
          <BookOpen size={32} />
          <h3>Ном олдсонгүй</h3>
          <p>Хайлтын үг эсвэл шүүлтүүрээ өөрчлөөд дахин оролдоно уу.</p>
        </div>
      )}
    </section>
  );
}
