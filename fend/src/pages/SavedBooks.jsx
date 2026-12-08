import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bookmark, BookOpen } from "lucide-react";
import api, { getError } from "../api";
import BookCard from "../components/BookCard";
import Loader from "../components/Loader";
import { useToast } from "../context/ToastContext";

// Дараа уншихаар хадгалсан номнууд
export default function SavedBooks() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/saved")
      .then((r) => setBooks(r.data.data || []))
      .catch((e) => setError(getError(e)))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (bookId) => {
    try {
      await api.delete(`/saved/${bookId}`);
      setBooks((prev) => prev.filter((book) => book._id !== bookId));
      notify.info("Ном хадгалснаас хасагдлаа.");
    } catch (e) {
      notify.error(getError(e));
    }
  };

  return (
    <section className="container page-section">
      <div className="page-intro">
        <div className="eyebrow">READ LATER SHELF</div>
        <h1>Хадгалсан ном</h1>
        <p>
          Дараа уншихаар хадгалсан номнууд энд хадгалагдана. «Худалдан авах»
          товчоор номыг нээж, боть бүрээр шууд авах эсвэл сагсанд нэмэх
          боломжтой.
        </p>
      </div>
      {loading ? (
        <Loader />
      ) : error ? (
        <div className="notice error">{error}</div>
      ) : books.length ? (
        <>
          <div className="results-line">
            <span>{books.length} ном хадгалсан байна</span>
          </div>
          <div className="book-grid">
            {books.map((book) => (
              <BookCard
                key={book._id}
                book={book}
                saved
                onToggleSave={remove}
                onQuickBuy={(picked) =>
                  navigate(`/books/${picked._id}?buy=1`)
                }
              />
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <Bookmark size={32} />
          <h3>Хадгалсан ном алга</h3>
          <p>
            Номын сангаас сонирхсон номоо олоод, хавтасны дээрх тэмдэгээр дараа
            уншихаар хадгалаарай.
          </p>
          <Link className="button button-dark" to="/library">
            Ном үзэх <BookOpen size={16} />
          </Link>
        </div>
      )}
    </section>
  );
}
