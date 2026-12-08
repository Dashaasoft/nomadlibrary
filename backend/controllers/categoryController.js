const Category = require("../models/Category");
const Book = require("../models/Book");

// Ном бүрт хэдэн ном бүртгэгдсэнийг ангиллаар тоолно
const bookCounts = async () => {
  const rows = await Book.aggregate([
    { $match: { category: { $ne: "" } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  return new Map(rows.map((row) => [row._id, row.count]));
};

// GET ALL CATEGORIES
exports.getCategories = async (req, res) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ name: 1 }).lean(),
      bookCounts(),
    ]);

    res.json({
      success: true,
      count: categories.length,
      data: categories.map((category) => ({
        ...category,
        bookCount: counts.get(category.name) || 0,
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// CREATE CATEGORY
exports.createCategory = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Ангиллын нэрийг оруулна уу.",
      });
    }

    const existing = await Category.findOne({
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Энэ нэртэй ангилал аль хэдийн бүртгэгдсэн байна.",
      });
    }

    const category = await Category.create({
      name,
      description: (req.body.description || "").trim(),
    });

    res.status(201).json({
      success: true,
      message: "Ангилал амжилттай нэмэгдлээ.",
      data: { ...category.toObject(), bookCount: 0 },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error.code === 11000
          ? "Энэ нэртэй ангилал аль хэдийн бүртгэгдсэн байна."
          : error.message,
    });
  }
};

// UPDATE CATEGORY
exports.updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Ангилал олдсонгүй.",
      });
    }

    const nextName = (req.body.name ?? category.name).trim();

    if (!nextName) {
      return res.status(400).json({
        success: false,
        message: "Ангиллын нэрийг оруулна уу.",
      });
    }

    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      name: { $regex: `^${nextName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "Энэ нэртэй ангилал аль хэдийн бүртгэгдсэн байна.",
      });
    }

    const oldName = category.name;

    category.name = nextName;

    if (req.body.description !== undefined) {
      category.description = String(req.body.description).trim();
    }

    await category.save();

    // Нэр солигдвол тухайн ангилалд хамаарах номнуудыг шинэчилнэ
    if (oldName !== nextName) {
      await Book.updateMany({ category: oldName }, { category: nextName });
    }

    const counts = await bookCounts();

    res.json({
      success: true,
      message: "Ангилал шинэчлэгдлээ.",
      data: { ...category.toObject(), bookCount: counts.get(nextName) || 0 },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error.code === 11000
          ? "Энэ нэртэй ангилал аль хэдийн бүртгэгдсэн байна."
          : error.message,
    });
  }
};

// DELETE CATEGORY
exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Ангилал олдсонгүй.",
      });
    }

    const used = await Book.countDocuments({ category: category.name });

    if (used > 0) {
      return res.status(400).json({
        success: false,
        message: `Энэ ангилалд ${used} ном бүртгэгдсэн байна. Эхлээд номнуудын ангиллыг өөрчилнө үү.`,
      });
    }

    await category.deleteOne();

    res.json({
      success: true,
      message: "Ангилал устгагдлаа.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};