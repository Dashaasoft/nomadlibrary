const Annotation = require("../models/Annotation");
const Volume = require("../models/Volume");
const { hasVolumeAccess } = require("../utils/access");

const KINDS = ["bookmark", "highlight", "note"];
const COLORS = ["yellow", "green", "blue", "pink"];

const clampRects = (rects) =>
  Array.isArray(rects)
    ? rects
        .slice(0, 40)
        .map((rect) => ({
          x: Math.min(1, Math.max(0, Number(rect.x) || 0)),
          y: Math.min(1, Math.max(0, Number(rect.y) || 0)),
          w: Math.min(1, Math.max(0, Number(rect.w) || 0)),
          h: Math.min(1, Math.max(0, Number(rect.h) || 0)),
        }))
        .filter((rect) => rect.w > 0 && rect.h > 0)
    : [];

const findReadableVolume = async (volumeId) =>
  Volume.findOne({ _id: volumeId, isPublished: true }).select(
    "_id book title previewPages",
  );

// GET /notes/volume/:volumeId — тухайн ботийн миний тэмдэглэлүүд
exports.getVolumeAnnotations = async (req, res) => {
  try {
    const volume = await findReadableVolume(req.params.volumeId);

    if (!volume) {
      return res.status(404).json({ success: false, message: "Боть олдсонгүй" });
    }

    const annotations = await Annotation.find({
      user: req.user.id,
      volume: volume._id,
    })
      .sort({ page: 1, createdAt: 1 })
      .lean();

    res.json({ success: true, count: annotations.length, data: annotations });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// POST /notes — хавчуурга, онцлолт эсвэл тэмдэглэл нэмэх
exports.createAnnotation = async (req, res) => {
  try {
    const volume = await findReadableVolume(req.body.volumeId);

    if (!volume) {
      return res.status(404).json({ success: false, message: "Боть олдсонгүй" });
    }

    const page = Number(req.body.page);
    const kind = KINDS.includes(req.body.kind) ? req.body.kind : "bookmark";
    const note = String(req.body.note || "").trim();
    const quote = String(req.body.quote || "").trim();

    if (!Number.isInteger(page) || page < 1) {
      return res
        .status(400)
        .json({ success: false, message: "Хуудасны дугаар буруу байна" });
    }

    if (note.length > 2000 || quote.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Тэмдэглэл 2000 тэмдэгтээс хэтрэхгүй байна",
      });
    }

    // Урьдчилан үзэх хэсэгт ч тэмдэглэл хийхийг зөвшөөрнө
    const previewLimit = Number(volume.previewPages ?? 10);
    if (!(await hasVolumeAccess(req.user, volume)) && page > previewLimit) {
      return res.status(403).json({
        success: false,
        message: "Энэ хуудаст тэмдэглэл хийх эрх байхгүй байна",
      });
    }

    const annotation = await Annotation.create({
      user: req.user.id,
      book: volume.book,
      volume: volume._id,
      page,
      kind,
      quote,
      note,
      color: COLORS.includes(req.body.color) ? req.body.color : "yellow",
      rects: clampRects(req.body.rects),
    });

    res.status(201).json({
      success: true,
      message:
        kind === "bookmark"
          ? "Хавчуурга хадгалагдлаа"
          : "Тэмдэглэл хадгалагдлаа",
      data: annotation,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// PUT /notes/:id — тэмдэглэл засах
exports.updateAnnotation = async (req, res) => {
  try {
    const annotation = await Annotation.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!annotation) {
      return res
        .status(404)
        .json({ success: false, message: "Тэмдэглэл олдсонгүй" });
    }

    if (req.body.note !== undefined) {
      annotation.note = String(req.body.note).trim().slice(0, 2000);
    }

    if (COLORS.includes(req.body.color)) annotation.color = req.body.color;

    if (req.body.rects !== undefined) annotation.rects = clampRects(req.body.rects);

    await annotation.save();

    res.json({
      success: true,
      message: "Тэмдэглэл шинэчлэгдлээ",
      data: annotation,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// DELETE /notes/:id
exports.deleteAnnotation = async (req, res) => {
  try {
    const annotation = await Annotation.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!annotation) {
      return res
        .status(404)
        .json({ success: false, message: "Тэмдэглэл олдсонгүй" });
    }

    res.json({
      success: true,
      message: "Тэмдэглэл устгагдлаа",
      data: { _id: annotation._id },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
