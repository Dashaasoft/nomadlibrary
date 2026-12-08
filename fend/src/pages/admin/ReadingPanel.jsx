import { useEffect, useState } from "react";
import { Users, CalendarDays, BookOpen, Layers3, Bookmark } from "lucide-react";
import api, { assetUrl, getError } from "../../api";
import Loader from "../../components/Loader";
import { BarList } from "../../components/Charts";
import { num, dateOnly } from "../../adminUtils";

const percentOf = (value) => {
  const number = Number(value) || 0;
  if (!number) return 0;
  return Math.min(100, Math.round(number));
};

const Progress = ({ value }) => {
  const percent = percentOf(value);
  return (
    <div className="mini-progress" title={`${percent}%`}>
      <span className="mini-progress-track">
        <span style={{ width: `${percent}%` }} />
      </span>
      <b>{percent}%</b>
    </div>
  );
};

export default function ReadingPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    api
      .get("/admin/reading")
      .then(({ data: payload }) => !cancelled && setData(payload.data))
      .catch((err) => !cancelled && setError(getError(err)))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <Loader />;
  if (error) return <div className="notice error">{error}</div>;

  const summary = data?.summary || {};
  const books = data?.books || [];
  const volumes = data?.volumes || [];
  const bookmarks = (data?.bookmarks || []).map((row) => ({
    key: row._id,
    label: row.title || "Устсан ном",
    note: row.author || "",
    value: row.count,
  }));

  return (
    <div className="admin-panel">
      <div className="pay-summary">
        <div className="pay-tile">
          <Users />
          <span>
            <b>{num(summary.readers)}</b>
            <small>Нийт уншигч</small>
          </span>
        </div>
        <div className="pay-tile paid">
          <CalendarDays />
          <span>
            <b>{num(summary.todayReaders)}</b>
            <small>Өнөөдөр уншсан</small>
          </span>
        </div>
        <div className="pay-tile">
          <BookOpen />
          <span>
            <b>{num(summary.books)}</b>
            <small>Уншигдсан ном</small>
          </span>
        </div>
        <div className="pay-tile">
          <Layers3 />
          <span>
            <b>{num(summary.records)}</b>
            <small>Уншилтын бүртгэл</small>
          </span>
        </div>
        <div className="pay-tile">
          <Bookmark />
          <span>
            <b>{num(summary.bookmarks)}</b>
            <small>Хадгалсан ном</small>
          </span>
        </div>
      </div>

      <div className="dash-grid">
        <div className="dash-panel span-2">
          <div className="dash-panel-head">
            <div>
              <h3>Ном тус бүрийн уншилт</h3>
              <p>Хэдэн өвөрмөц уншигч, дундаж гүйцэтгэл</p>
            </div>
            <b>{num(books.length)} ном</b>
          </div>

          <div className="admin-table-wrap flat">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ном</th>
                  <th>Уншигч</th>
                  <th>Дууссан</th>
                  <th>Уншсан хувь</th>
                  <th>Сүүлд уншсан</th>
                </tr>
              </thead>
              <tbody>
                {books.map((row) => (
                  <tr key={row._id}>
                    <td>
                      <div className="table-book">
                        {row.image ? (
                          <img src={assetUrl(row.image)} alt="" className="mini-cover" />
                        ) : (
                          <span className="mini-cover">
                            <BookOpen size={14} />
                          </span>
                        )}
                        <span className="table-user">
                          <b>{row.title || "Устсан ном"}</b>
                          <small>{row.author || "—"}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <b className="table-strong">{num(row.readerCount)}</b>
                    </td>
                    <td>{num(row.completed)}</td>
                    <td>
                      <Progress value={row.avgPercent} />
                    </td>
                    <td>{dateOnly(row.lastRead)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!books.length && <div className="empty-state small-empty">Уншилтын мэдээлэл алга</div>}
          </div>
        </div>

        <div className="dash-panel span-2">
          <div className="dash-panel-head">
            <div>
              <h3>Боть тус бүрийн уншилт</h3>
              <p>Хамгийн их уншигдсан ботиуд</p>
            </div>
            <b>{num(volumes.length)} боть</b>
          </div>

          <div className="admin-table-wrap flat">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Боть</th>
                  <th>Уншигч</th>
                  <th>Дууссан</th>
                  <th>Уншсан хувь</th>
                  <th>Сүүлд уншсан</th>
                </tr>
              </thead>
              <tbody>
                {volumes.map((row) => (
                  <tr key={row._id}>
                    <td>
                      <b className="table-strong">{row.title || "Боть"}</b>
                      <small className="table-sub">{row.bookTitle || "Ном"}</small>
                    </td>
                    <td>
                      <b className="table-strong">{num(row.readerCount)}</b>
                    </td>
                    <td>{num(row.completed)}</td>
                    <td>
                      <Progress value={row.avgPercent} />
                    </td>
                    <td>{dateOnly(row.lastRead)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!volumes.length && <div className="empty-state small-empty">Уншилтын мэдээлэл алга</div>}
          </div>
        </div>

        <div className="dash-panel span-2">
          <div className="dash-panel-head">
            <div>
              <h3>Bookmark статистик</h3>
              <p>Хамгийн их хадгалагдсан номууд</p>
            </div>
            <b>{num(summary.bookmarks)} хадгалсан</b>
          </div>
          <BarList
            items={bookmarks}
            format={(value) => `${num(value)}`}
            emptyText="Хадгалсан ном бүртгэгдээгүй байна"
          />
        </div>
      </div>
    </div>
  );
}
