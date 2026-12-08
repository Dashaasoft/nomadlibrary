// import { useEffect,useState } from "react";
// import { Plus, Pencil, Trash2, UploadCloud, X, BookOpen, Layers3 } from "lucide-react";
// import api,{assetUrl,getError} from "../api";
// import Loader from "../components/Loader";

// const empty={title:"",author:"",description:"",category:"Education"};
// export default function Admin(){
//  const [books,setBooks]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState("");
//  const [showBook,setShowBook]=useState(false),[editing,setEditing]=useState(null),[form,setForm]=useState(empty),[image,setImage]=useState(null);
//  const [showVolume,setShowVolume]=useState(false),[volumeForm,setVolumeForm]=useState({book:"",volumeNumber:1,title:""}),[pdf,setPdf]=useState(null),[busy,setBusy]=useState(false);
//  const load=()=>api.get("/books?limit=50").then(r=>setBooks(r.data.data||[])).catch(e=>setError(getError(e))).finally(()=>setLoading(false));
//  useEffect(()=>{load();},[]);
//  const openCreate=()=>{setEditing(null);setForm(empty);setImage(null);setShowBook(true);};
//  const openEdit=b=>{setEditing(b);setForm({title:b.title,author:b.author,description:b.description||"",category:b.category||"General"});setImage(null);setShowBook(true);};
//  const saveBook=async e=>{e.preventDefault();setBusy(true);setNotice("");try{const fd=new FormData();Object.entries(form).forEach(([k,v])=>fd.append(k,v));if(image)fd.append("image",image);if(editing)await api.put(`/books/${editing._id}`,fd);else await api.post("/books",fd);setShowBook(false);setNotice("Номын мэдээлэл хадгалагдлаа.");await load();}catch(err){setNotice(getError(err));}finally{setBusy(false);}};
//  const deleteBook=async b=>{if(!confirm(`"${b.title}" номыг устгах уу?`))return;try{await api.delete(`/books/${b._id}`);setNotice("Ном устгагдлаа.");load();}catch(e){setNotice(getError(e));}};
//  const saveVolume=async e=>{e.preventDefault();if(!pdf)return;setBusy(true);try{const fd=new FormData();Object.entries(volumeForm).forEach(([k,v])=>fd.append(k,v));fd.append("pdf",pdf);await api.post("/volumes",fd);setShowVolume(false);setNotice("Боть амжилттай нэмэгдлээ.");load();}catch(e){setNotice(getError(e));}finally{setBusy(false);}};
//  const deleteVolume=async id=>{if(!confirm("Энэ ботийг устгах уу?"))return;try{await api.delete(`/volumes/${id}`);setNotice("Боть устгагдлаа.");load();}catch(e){setNotice(getError(e));}};
//  return <section className="container page-section"><div className="admin-heading"><div className="page-intro"><div className="eyebrow">ADMIN WORKSPACE</div><h1>Номын удирдлага</h1><p>Номын мэдээлэл болон PDF ботиудыг удирдах.</p></div><div className="admin-actions"><button className="button button-outline" onClick={()=>{setVolumeForm({book:books[0]?._id||"",volumeNumber:1,title:""});setPdf(null);setShowVolume(true);}}><UploadCloud size={17}/> Боть нэмэх</button><button className="button button-dark" onClick={openCreate}><Plus size={17}/> Ном нэмэх</button></div></div>
//  {notice&&<div className="notice success">{notice}</div>}{error&&<div className="notice error">{error}</div>}
//  <div className="admin-stats"><div><BookOpen/><span><b>{books.length}</b><small>Ном</small></span></div><div><Layers3/><span><b>{books.reduce((n,b)=>n+(b.volumeCount||0),0)}</b><small>Нийт боть</small></span></div></div>
//  {loading?<Loader/>:<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Ном</th><th>Зохиогч</th><th>Ангилал</th><th>Боть</th><th>Үйлдэл</th></tr></thead><tbody>{books.map(b=><tr key={b._id}><td><div className="table-book">{b.image?<img src={assetUrl(b.image)} alt=""/>:<span className="mini-cover"><BookOpen/></span>}<b>{b.title}</b></div></td><td>{b.author}</td><td>{b.category}</td><td>{b.volumeCount||0}</td><td><div className="table-actions"><button onClick={()=>openEdit(b)} title="Засах"><Pencil size={16}/></button><button className="danger-icon" onClick={()=>deleteBook(b)} title="Устгах"><Trash2 size={16}/></button></div></td></tr>)}</tbody></table>{!books.length&&<div className="empty-state">Ном бүртгэгдээгүй байна.</div>}</div>}
//  {showBook&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setShowBook(false)}><form className="modal" onSubmit={saveBook}><div className="modal-head"><div><div className="eyebrow">BOOK DETAILS</div><h2>{editing?"Ном засах":"Шинэ ном нэмэх"}</h2></div><button type="button" className="icon-button" onClick={()=>setShowBook(false)}><X/></button></div><label className="field-label">Номын нэр<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label className="field-label">Зохиогч<input required value={form.author} onChange={e=>setForm({...form,author:e.target.value})}/></label><label className="field-label">Ангилал<input value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/></label><label className="field-label">Тайлбар<textarea rows="3" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label className="upload-field"><UploadCloud/><span>{image?image.name:"Номын нүүр зураг сонгох (JPG, PNG, WEBP)"}</span><input type="file" accept=".jpg,.jpeg,.png,.webp,image/*" onChange={e=>setImage(e.target.files?.[0]||null)}/></label><button className="button button-dark full-button" disabled={busy}>{busy?"Хадгалж байна...":"Хадгалах"}</button></form></div>}
//  {showVolume&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setShowVolume(false)}><form className="modal" onSubmit={saveVolume}><div className="modal-head"><div><div className="eyebrow">UPLOAD PDF</div><h2>Боть нэмэх</h2></div><button type="button" className="icon-button" onClick={()=>setShowVolume(false)}><X/></button></div><label className="field-label">Ном сонгох<select required value={volumeForm.book} onChange={e=>setVolumeForm({...volumeForm,book:e.target.value})}><option value="">Ном сонгоно уу</option>{books.map(b=><option key={b._id} value={b._id}>{b.title}</option>)}</select></label><label className="field-label">Ботийн дугаар<input type="number" min="1" required value={volumeForm.volumeNumber} onChange={e=>setVolumeForm({...volumeForm,volumeNumber:e.target.value})}/></label><label className="field-label">Ботийн нэр<input required value={volumeForm.title} onChange={e=>setVolumeForm({...volumeForm,title:e.target.value})}/></label><label className="upload-field"><UploadCloud/><span>{pdf?pdf.name:"PDF файл сонгох (50MB хүртэл)"}</span><input type="file" accept=".pdf,application/pdf" required onChange={e=>setPdf(e.target.files?.[0]||null)}/></label><button className="button button-dark full-button" disabled={busy||!volumeForm.book}>{busy?"Хуулж байна...":"Боть upload хийх"}</button></form></div>}
//  </section>;
// }

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  UploadCloud,
  X,
  BookOpen,
  Layers3,
  Search,
  SlidersHorizontal,
  FileText,
  Tags,
  Check,
  ImagePlus,
  ArrowLeft,
} from "lucide-react";

import api, { assetUrl, getError } from "../api";
import { isSingleBook } from "../bookType";
import Loader from "../components/Loader";
import { useToast } from "../context/ToastContext";

const EMPTY_BOOK = {
  title: "",
  author: "",
  description: "",
  category: "",
  price: 0,
  bookType: "series",
};

const INITIAL_VOLUME = {
  book: "",
  volumeNumber: 1,
  title: "",
  price: 0,
  previewPages: 10,
};

export default function Admin() {
  const { notify: toast, confirm } = useToast();

  // Books
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Notifications
  const [error, setError] = useState("");

  // Book modal
  const [showBook, setShowBook] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_BOOK);
  const [image, setImage] = useState(null);
  const [bookPdf, setBookPdf] = useState(null);
  const [bookPreviewPages, setBookPreviewPages] = useState(10);

  // Volume modal
  const [showVolume, setShowVolume] = useState(false);
  const [volumeForm, setVolumeForm] = useState(INITIAL_VOLUME);
  const [pdf, setPdf] = useState(null);
  const [volumeImage, setVolumeImage] = useState(null);
  const [editingVolume, setEditingVolume] = useState(null);

  // Loading state
  const [busy, setBusy] = useState(false);

  // Filters
  const [bookQuery, setBookQuery] = useState("");
  const [bookCategory, setBookCategory] = useState("");
  const [bookVolumeFilter, setBookVolumeFilter] = useState("all");
  const [volumeQuery, setVolumeQuery] = useState("");
  const [volumeBook, setVolumeBook] = useState("");

  // Categories
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryEditName, setCategoryEditName] = useState("");
  const [categoryBusy, setCategoryBusy] = useState(false);

  // Fetch books
  const loadBooks = async () => {
    try {
      const { data } = await api.get("/books?limit=50");
      setBooks(data.data || []);
      setError("");
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  // Fetch categories
  const loadCategories = async () => {
    try {
      const { data } = await api.get("/categories");
      setCategories(data.data || []);
    } catch (err) {
      setError(getError(err));
    }
  };

  useEffect(() => {
    loadBooks();
    loadCategories();
  }, []);

  // Helpers
  const notify = (message) => {
    toast.success(message);
  };

  const handleError = (err) => {
    toast.error(getError(err));
  };

  const closeBookModal = () => {
    setShowBook(false);
    setEditing(null);
    setForm(EMPTY_BOOK);
    setImage(null);
    setBookPdf(null);
    setBookPreviewPages(10);
  };

  const closeVolumeModal = () => {
    setShowVolume(false);
    setEditingVolume(null);
    setVolumeForm(INITIAL_VOLUME);
    setPdf(null);
    setVolumeImage(null);
  };

  // Book actions
  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_BOOK, category: categoryNames[0] || "" });
    setImage(null);
    setBookPdf(null);
    setBookPreviewPages(10);
    setShowBook(true);
  };

  const openEdit = (book) => {
    const single = isSingleBook(book);
    const firstVolume = (book.volumes || [])[0] || null;

    setEditing(book);
    setForm({
      title: book.title,
      author: book.author,
      description: book.description || "",
      category: book.category || "General",
      price: single
        ? (firstVolume?.price ?? book.price ?? 0)
        : (book.price || firstVolume?.price || 0),
      bookType: single ? "single" : "series",
    });
    setImage(null);
    setBookPdf(null);
    setBookPreviewPages(firstVolume?.previewPages ?? 10);
    setShowBook(true);
  };

  const saveBook = async (e) => {
    e.preventDefault();
    setBusy(true);

    try {
      const fd = new FormData();

      ["title", "author", "description", "category", "bookType"].forEach(
        (key) => {
          fd.append(key, form[key] ?? "");
        },
      );

      if (image) fd.append("image", image);

      // Бие даасан номын үнэ, туршилтын хуудас, PDF-ийг номын форм дотор удирдана (хуудасны тоо PDF-ээс автомат)
      if (form.bookType === "single") {
        fd.append("price", form.price);
        fd.append("previewPages", bookPreviewPages);

        if (bookPdf) fd.append("pdf", bookPdf);
      } else if (!editing) {
        // Боть номын үнэ боть тус бүрт байна
        fd.append("price", 0);
      }

      if (editing) {
        await api.put(`/books/${editing._id}`, fd);
      } else {
        await api.post("/books", fd);
      }

      closeBookModal();
      notify(
        bookPdf && form.bookType === "single"
          ? "Ном болон PDF амжилттай нэмэгдлээ."
          : "Номын мэдээлэл хадгалагдлаа.",
      );
      await loadBooks();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const deleteBook = async (book) => {
    const confirmed = await confirm({
      title: "Ном устгах",
      message: `"${book.title}" номыг устгах уу? Боть, сэтгэгдэл, хадгалсан бичлэгүүд хамт устана.`,
      confirmText: "Устгах",
    });

    if (!confirmed) return;

    try {
      await api.delete(`/books/${book._id}`);
      notify("Ном устгагдлаа.");
      await loadBooks();
    } catch (err) {
      handleError(err);
    }
  };

  // Volume actions
  const openVolumeModal = () => {
    const target = seriesBooks[0];

    setVolumeForm({
      ...INITIAL_VOLUME,
      book: target?._id || "",
      volumeNumber: (target?.volumeCount || target?.volumes?.length || 0) + 1,
    });
    setEditingVolume(null);
    setPdf(null);
    setVolumeImage(null);
    setShowVolume(true);
  };

  const openEditVolume = (volume, bookId) => {
    setEditingVolume(volume);
    setVolumeForm({
      book: bookId,
      volumeNumber: volume.volumeNumber,
      title: volume.title,
      price: volume.price ?? 0,
      previewPages: volume.previewPages ?? 10,
    });
    setPdf(null);
    setVolumeImage(null);
    setShowVolume(true);
  };

  const pickVolumeBook = (bookId) => {
    const target = books.find((book) => book._id === bookId);
    const nextNumber =
      (target?.volumeCount || target?.volumes?.length || 0) + 1;

    setVolumeForm({
      ...volumeForm,
      book: bookId,
      volumeNumber: editingVolume ? volumeForm.volumeNumber : nextNumber,
    });
  };

  const saveVolume = async (e) => {
    e.preventDefault();

    if (!volumeForm.book || (!editingVolume && !pdf)) return;
    const wasEditing = Boolean(editingVolume);

    setBusy(true);

    try {
      const fd = new FormData();

      Object.entries(volumeForm).forEach(([key, value]) => {
        fd.append(key, value);
      });

      if (pdf) fd.append("pdf", pdf);

      if (volumeImage) fd.append("image", volumeImage);

      if (editingVolume) {
        await api.put(`/volumes/${editingVolume._id}`, fd);
      } else {
        await api.post("/volumes", fd);
      }

      closeVolumeModal();
      notify(wasEditing ? "Ботийн мэдээлэл шинэчлэгдлээ." : "Боть амжилттай нэмэгдлээ.");
      await loadBooks();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const deleteVolume = async (id) => {
    const confirmed = await confirm({
      title: "Боть устгах",
      message: "Энэ ботийг устгах уу?",
      confirmText: "Устгах",
    });

    if (!confirmed) return;

    try {
      await api.delete(`/volumes/${id}`);
      notify("Боть устгагдлаа.");
      await loadBooks();
    } catch (err) {
      handleError(err);
    }
  };

  // Category actions
  const createCategory = async (e) => {
    e.preventDefault();
    const name = categoryName.trim();

    if (!name) return;

    setCategoryBusy(true);

    try {
      await api.post("/categories", { name });
      setCategoryName("");
      notify(`"${name}" ангилал нэмэгдлээ.`);
      await loadCategories();
    } catch (err) {
      handleError(err);
    } finally {
      setCategoryBusy(false);
    }
  };

  const renameCategory = async (category) => {
    const name = categoryEditName.trim();

    if (!name || name === category.name) {
      setEditingCategory(null);
      return;
    }

    setCategoryBusy(true);

    try {
      await api.put(`/categories/${category._id}`, { name });
      setEditingCategory(null);
      notify("Ангилал шинэчлэгдлээ.");
      await Promise.all([loadCategories(), loadBooks()]);
    } catch (err) {
      handleError(err);
    } finally {
      setCategoryBusy(false);
    }
  };

  const deleteCategory = async (category) => {
    const confirmed = await confirm({
      title: "Ангилал устгах",
      message: `"${category.name}" ангиллыг устгах уу?`,
      confirmText: "Устгах",
    });

    if (!confirmed) return;

    try {
      await api.delete(`/categories/${category._id}`);
      notify("Ангилал устгагдлаа.");
      await loadCategories();
    } catch (err) {
      handleError(err);
    }
  };

  // Зөвхөн боть бүхий номнуудын ботийг тоолно
  const totalVolumes = books.reduce(
    (total, book) =>
      isSingleBook(book) ? total : total + (book.volumeCount || 0),
    0,
  );

  // Ангиллын жагсаалт (сонголт болон шүүлтүүрт ашиглана)
  const categoryNames = categories.map((category) => category.name);

  // Засаж буй номын ангилал жагсаалтад байхгүй бол нэмж харуулна
  const categoryOptions = [
    ...new Set([...categoryNames, form.category].filter(Boolean)),
  ];

  const filteredBooks = books.filter((book) => {
    const query = bookQuery.trim().toLowerCase();
    const volumeCount = book.volumeCount || 0;
    const single = isSingleBook(book);
    const matchesQuery =
      !query ||
      (book.title || "").toLowerCase().includes(query) ||
      (book.author || "").toLowerCase().includes(query);
    const matchesCategory = !bookCategory || book.category === bookCategory;
    const matchesType =
      bookVolumeFilter === "all" ||
      (bookVolumeFilter === "single"
        ? single
        : bookVolumeFilter === "series"
          ? !single
          : volumeCount === 0);

    return matchesQuery && matchesCategory && matchesType;
  });

  const seriesBooks = books.filter((book) => !isSingleBook(book));

  const volumeRows = seriesBooks.flatMap((book) =>
    (book.volumes || []).map((volume) => ({ book, volume })),
  );

  const filteredVolumes = volumeRows.filter(({ book, volume }) => {
    const query = volumeQuery.trim().toLowerCase();
    const matchesBook = !volumeBook || book._id === volumeBook;
    const matchesQuery =
      !query ||
      [book.title, volume.title, volume.pdfOriginalName, volume.volumeNumber]
        .some((value) => String(value || "").toLowerCase().includes(query));

    return matchesBook && matchesQuery;
  });

  // Бие даасан номын PDF-ийг номын форм дотор удирдана
  const isSingleForm = form.bookType === "single";

  // Засаж буй номын одоогийн хуудасны тоо (PDF-ээс тодорхойлогдсон)
  const editPages =
    (editing?.volumes || [])[0]?.totalPages || editing?.totalPages || 0;

  return (
    <section className="container page-section">
      {/* Header */}
      <div className="admin-heading">
        <Link className="back-link" to="/admin">
          <ArrowLeft size={15} /> Удирдлагын самбар
        </Link>

        <div className="page-intro">
          <div className="eyebrow">ADMIN WORKSPACE</div>
          <h1>Номын удирдлага</h1>
          <p>Номын мэдээлэл болон PDF ботиудыг удирдах.</p>
        </div>

        <div className="admin-actions">
          <button className="button button-outline" onClick={openVolumeModal}>
            <UploadCloud size={17} />
            Боть нэмэх
          </button>

          <button className="button button-dark" onClick={openCreate}>
            <Plus size={17} />
            Ном нэмэх
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && <div className="notice error">{error}</div>}

      {/* Statistics */}
      <div className="admin-stats">
        <div>
          <BookOpen />
          <span>
            <b>{books.length}</b>
            <small>Ном</small>
          </span>
        </div>

        <div>
          <Layers3 />
          <span>
            <b>{totalVolumes}</b>
            <small>Нийт боть</small>
          </span>
        </div>
      </div>

      {/* Books table */}
      {loading ? (
        <Loader />
      ) : (
        <>
          <div className="admin-filters">
            <label className="search-box">
              <Search size={18} />
              <input
                value={bookQuery}
                onChange={(e) => setBookQuery(e.target.value)}
                placeholder="Ном эсвэл зохиогчоор хайх..."
              />
              {bookQuery && (
                <button type="button" onClick={() => setBookQuery("")}>
                  Арилгах
                </button>
              )}
            </label>

            <label className="select-box">
              <SlidersHorizontal size={16} />
              <select
                value={bookCategory}
                onChange={(e) => setBookCategory(e.target.value)}
              >
                <option value="">Бүх ангилал</option>
                {categoryNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <label className="select-box">
              <Layers3 size={16} />
              <select
                value={bookVolumeFilter}
                onChange={(e) => setBookVolumeFilter(e.target.value)}
              >
                <option value="all">Бүх ном</option>
                <option value="single">Бие даасан ном</option>
                <option value="series">Боть ном</option>
                <option value="without">Ботьгүй</option>
              </select>
            </label>

            <span className="filter-count">
              {filteredBooks.length} / {books.length}
            </span>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ном</th>
                  <th>Зохиогч</th>
                  <th>Ангилал</th>
                  <th>Төрөл</th>
                  <th>Боть</th>
                  <th>Үйлдэл</th>
                </tr>
              </thead>

              <tbody>
                {filteredBooks.map((book) => (
                <tr key={book._id}>
                  <td>
                    <div className="table-book">
                      {book.image ? (
                        <img src={assetUrl(book.image)} alt={book.title} />
                      ) : (
                        <span className="mini-cover">
                          <BookOpen />
                        </span>
                      )}

                      <b>{book.title}</b>
                    </div>
                  </td>

                  <td>{book.author}</td>
                  <td>{book.category}</td>
                  <td>
                    <span
                      className={
                        isSingleBook(book)
                          ? "type-badge single"
                          : "type-badge series"
                      }
                    >
                      {isSingleBook(book) ? "Бие даасан" : "Ботьтой"}
                    </span>
                  </td>
                  <td>{book.volumeCount || 0}</td>

                  <td>
                    <div className="table-actions">
                      <button onClick={() => openEdit(book)} title="Засах">
                        <Pencil size={16} />
                      </button>

                      <button
                        className="danger-icon"
                        onClick={() => deleteBook(book)}
                        title="Устгах"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
                ))}
              </tbody>
            </table>

            {!filteredBooks.length && (
              <div className="empty-state">
                {books.length
                  ? "Шүүлтүүрт тохирох ном олдсонгүй."
                  : "Ном бүртгэгдээгүй байна."}
              </div>
            )}
          </div>
        </>
      )}

          {/* Volumes table */}
          {!loading && volumeRows.length > 0 && (
            <div className="section-heading compact volume-admin-heading">
              <div>
                <div className="eyebrow">PDF COLLECTION</div>
                <h2>Ботиуд</h2>
              </div>
            </div>
          )}

          {!loading && volumeRows.length > 0 && (
            <>
              <div className="admin-filters">
                <label className="search-box">
                  <Search size={18} />
                  <input
                    value={volumeQuery}
                    onChange={(e) => setVolumeQuery(e.target.value)}
                    placeholder="Боть, ном эсвэл файлын нэрээр хайх..."
                  />
                  {volumeQuery && (
                    <button type="button" onClick={() => setVolumeQuery("")}>
                      Арилгах
                    </button>
                  )}
                </label>

                <label className="select-box">
                  <BookOpen size={16} />
                  <select
                    value={volumeBook}
                    onChange={(e) => setVolumeBook(e.target.value)}
                  >
                    <option value="">Бүх ном</option>
                    {seriesBooks
                      .filter((book) => (book.volumes || []).length)
                      .map((book) => (
                        <option key={book._id} value={book._id}>
                          {book.title}
                        </option>
                      ))}
                  </select>
                </label>

                <span className="filter-count">
                  {filteredVolumes.length} / {volumeRows.length}
                </span>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Ном</th>
                      <th>Боть</th>
                      <th>Хуудас</th>
                      <th>Файл</th>
                      <th>Үйлдэл</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVolumes.map(({ book, volume }) => (
                      <tr key={volume._id}>
                        <td>{book.title}</td>
                        <td>
                          <b>{volume.volumeNumber}-р боть</b>
                          <br />
                          {volume.title}
                        </td>
                        <td>{volume.totalPages || "—"}</td>
                        <td>{volume.pdfOriginalName || "PDF"}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              onClick={() => openEditVolume(volume, book._id)}
                              title="Засах"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              className="danger-icon"
                              onClick={() => deleteVolume(volume._id)}
                              title="Устгах"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {!filteredVolumes.length && (
                  <div className="empty-state">
                    Шүүлтүүрт тохирох боть олдсонгүй.
                  </div>
                )}
              </div>
            </>
          )}

          {/* Categories */}
          <div className="section-heading compact volume-admin-heading">
            <div>
              <div className="eyebrow">CATEGORY LIST</div>
              <h2>Ангилал</h2>
            </div>

            <span className="muted">{categories.length} ангилал</span>
          </div>

          <div className="category-panel">
            <form className="category-form" onSubmit={createCategory}>
              <label className="field-label">
                Шинэ ангиллын нэр
                <input
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="Жишээ нь: Түүх, Уран зохиол, Хууль"
                  maxLength="40"
                />
              </label>

              <button
                className="button button-dark"
                disabled={categoryBusy || !categoryName.trim()}
              >
                <Plus size={16} /> Ангилал нэмэх
              </button>
            </form>

            <div className="category-list">
              {categories.map((category) => (
                <div className="category-chip" key={category._id}>
                  <Tags size={15} />

                  {editingCategory === category._id ? (
                    <input
                      className="category-rename"
                      value={categoryEditName}
                      onChange={(e) => setCategoryEditName(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && renameCategory(category)
                      }
                      autoFocus
                    />
                  ) : (
                    <b>{category.name}</b>
                  )}

                  <span className="category-count">
                    {category.bookCount} ном
                  </span>

                  <div className="table-actions">
                    {editingCategory === category._id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => renameCategory(category)}
                          title="Хадгалах"
                          disabled={categoryBusy}
                        >
                          <Check size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingCategory(null)}
                          title="Болих"
                        >
                          <X size={15} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory(category._id);
                            setCategoryEditName(category.name);
                          }}
                          title="Засах"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          className="danger-icon"
                          onClick={() => deleteCategory(category)}
                          title="Устгах"
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {!categories.length && (
                <div className="empty-state">
                  Ангилал бүртгэгдээгүй байна. Дээрх хэсгээс эхний
                  ангиллыг үүсгэнэ үү.
                </div>
              )}
            </div>
          </div>

          {/* Book modal */}
      {showBook && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => e.target === e.currentTarget && closeBookModal()}
        >
          <form className="modal" onSubmit={saveBook}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">BOOK DETAILS</div>
                <h2>{editing ? "Ном засах" : "Шинэ ном нэмэх"}</h2>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={closeBookModal}
              >
                <X />
              </button>
            </div>

            <div className="field-label">
              Номын төрөл
              <div className="type-choice">
                <button
                  type="button"
                  className={isSingleForm ? "active" : ""}
                  onClick={() => setForm({ ...form, bookType: "single" })}
                >
                  <b>Бие даасан ном</b>
                  <small>Ном, үнэ, PDF-ийг нэг алхамд оруулна.</small>
                </button>

                <button
                  type="button"
                  className={!isSingleForm ? "active" : ""}
                  onClick={() => {
                    setBookPdf(null);
                    setForm({ ...form, bookType: "series" });
                  }}
                >
                  <b>Боть ном</b>
                  <small>
                    Зөвхөн номын мэдээлэл. PDF-ийг боть тус бүрээр нэмнэ.
                  </small>
                </button>
              </div>
            </div>

            <label className="field-label">
              Номын нэр
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>

            <label className="field-label">
              Зохиогч
              <input
                required
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </label>

            <label className="field-label">
              Ангилал
              <select
                required
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
              >
                <option value="">Ангилал сонгоно уу</option>

                {categoryOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <small className="field-help">
                Жагсаалтад байхгүй бол доорх «Ангилал» хэсгээс шинээр
                үүсгэнэ үү.
              </small>
            </label>

            {isSingleForm ? (
              <>
                <label className="field-label">
                  Номын үнэ (₮)
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                  <small className="field-help">
                    0 бол үнэгүй гэсэн үг.
                  </small>
                </label>

                <p className="field-help">
                  Хуудасны тоо PDF файлаас автоматаар тодорхойлогдож,
                  уншигчдад номын дэлгэрэнгүйд харагдана
                  {editPages ? `. Одоогийн хуудас: ${editPages}.` : "."} Шинэ PDF
                  сонговол дахин тоологдоно.
                </p>
              </>
            ) : (
              <p className="field-help">
                Боть номын үнэ болон хуудасны тоог энд оруулахгүй — боть тус
                бүрийн үнэ, хуудсыг доорх «Боть нэмэх» / боть засах хэсэгт
                оруулна.
              </p>
            )}

            <label className="field-label">
              Тайлбар
              <textarea
                rows="3"
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
              />
            </label>

            <label className="upload-field">
              <UploadCloud />
              <span>
                {image
                  ? image.name
                  : "Номын нүүр зураг сонгох (JPG, PNG, WEBP)"}
              </span>

              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/*"
                onChange={(e) => setImage(e.target.files?.[0] || null)}
              />
            </label>

            {isSingleForm ? (
              <>
                <label className="upload-field">
                  <FileText />
                  <span>
                    {bookPdf
                      ? bookPdf.name
                      : editing
                        ? "Шинэ PDF сонгох — сонговол хуучин PDF солигдоно (заавал биш)"
                        : "PDF файл сонгох (заавал)"}
                  </span>

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    required={!editing}
                    onChange={(e) => setBookPdf(e.target.files?.[0] || null)}
                  />
                </label>

                {(bookPdf || editing) && (
                  <label className="field-label">
                    Үнэгүй туршиж унших хуудас
                    <input
                      type="number"
                      min="0"
                      value={bookPreviewPages}
                      onChange={(e) => setBookPreviewPages(e.target.value)}
                    />
                    <small className="field-help">
                      Эхний {bookPreviewPages || 0} хуудсыг төлбөргүй
                      уншина.
                    </small>
                  </label>
                )}
              </>
            ) : (
              <p className="field-help">
                PDF ботиудыг «Боть нэмэх» товчоор нэмнэ. Энэ хэсэгт зөвхөн
                номын мэдээлэл оруулна.
              </p>
            )}

            <button className="button button-dark full-button" disabled={busy}>
              {busy ? "Хадгалж байна..." : "Хадгалах"}
            </button>
          </form>
        </div>
      )}

      {/* Volume modal */}
      {showVolume && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) =>
            e.target === e.currentTarget && closeVolumeModal()
          }
        >
          <form className="modal" onSubmit={saveVolume}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">UPLOAD PDF</div>
                <h2>{editingVolume ? "Боть засах" : "Боть нэмэх"}</h2>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={closeVolumeModal}
              >
                <X />
              </button>
            </div>

            <label className="field-label">
              Ном сонгох
              <select
                required
                value={volumeForm.book}
                disabled={Boolean(editingVolume)}
                onChange={(e) => pickVolumeBook(e.target.value)}
              >
                <option value="">Ном сонгоно уу</option>

                {seriesBooks.map((book) => (
                  <option key={book._id} value={book._id}>
                    {book.title}
                  </option>
                ))}
              </select>
              {!seriesBooks.length && (
                <small className="field-help">
                  «Боть ном» төрлөөр эхлээд ном бүртгэнэ үү. Бие даасан
                  номын PDF-ийг ном засах цонхноос оруулна.
                </small>
              )}
            </label>

            <label className="field-label">
              Ботийн дугаар
              <input
                type="number"
                min="1"
                required
                value={volumeForm.volumeNumber}
                onChange={(e) =>
                  setVolumeForm({
                    ...volumeForm,
                    volumeNumber: e.target.value,
                  })
                }
              />
            </label>

            <label className="field-label">
              Ботийн нэр
              <input
                required
                value={volumeForm.title}
                onChange={(e) =>
                  setVolumeForm({
                    ...volumeForm,
                    title: e.target.value,
                  })
                }
              />
            </label>

            <label className="field-label">
              Ботийн үнэ (₮)
              <input
                type="number"
                min="0"
                step="100"
                value={volumeForm.price}
                onChange={(e) =>
                  setVolumeForm({ ...volumeForm, price: e.target.value })
                }
              />
              <small className="field-help">0 бол үнэгүй гэсэн үг.</small>
            </label>

            <label className="field-label">
              Үнэгүй туршиж унших хуудас
              <input
                type="number"
                min="0"
                value={volumeForm.previewPages}
                onChange={(e) =>
                  setVolumeForm({ ...volumeForm, previewPages: e.target.value })
                }
              />
            </label>

            <p className="field-help">
              Хуудасны тоо PDF файлаас автоматаар тодорхойлогдож, ботийн нэрийн
              дэргэд уншигчдад харагдана
              {editingVolume?.totalPages
                ? `. Одоогийн хуудас: ${editingVolume.totalPages}.`
                : "."}
            </p>

            <label className="upload-field">
              <ImagePlus />
              <span>
                {volumeImage
                  ? volumeImage.name
                  : editingVolume?.image
                    ? "Шинэ ботийн зураг сонгох — сонговол хуучин зураг солигдоно (заавал биш)"
                    : "Ботийн номын зураг сонгох (JPG, PNG, WEBP)"}
              </span>

              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/*"
                onChange={(e) => setVolumeImage(e.target.files?.[0] || null)}
              />
            </label>

            {editingVolume?.image && !volumeImage && (
              <div className="volume-image-current">
                <img
                  src={assetUrl(editingVolume.image)}
                  alt={editingVolume.title}
                />
                <span>Одоогийн ботийн зураг</span>
              </div>
            )}

            <label className="upload-field">
              <UploadCloud />
              <span>
                {pdf
                  ? pdf.name
                  : editingVolume
                    ? "Шинэ PDF сонгох (заавал биш)"
                    : "PDF файл сонгох (150MB хүртэл)"}
              </span>

              <input
                type="file"
                accept=".pdf,application/pdf"
                required={!editingVolume}
                onChange={(e) => setPdf(e.target.files?.[0] || null)}
              />
            </label>

            <button
              className="button button-dark full-button"
              disabled={busy || !volumeForm.book}
            >
              {busy
                ? editingVolume
                  ? "Хадгалж байна..."
                  : "Хуулж байна..."
                : editingVolume
                  ? "Хадгалах"
                  : "Боть upload хийх"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
