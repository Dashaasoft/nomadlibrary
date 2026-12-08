const express = require("express");
const router = express.Router();

const {
  createBook,
  getAllBooks,
  getBookById,
  updateBook,
  deleteBook,
} = require("../controllers/bookController");

const upload = require("../middleware/upload");
const { protect, adminOnly } = require("../middleware/auth");

router.get("/", getAllBooks);
router.get("/:id", getBookById);

router.post(
  "/",
  protect,
  adminOnly,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "pdf", maxCount: 1 },
  ]),
  createBook,
);

router.put(
  "/:id",
  protect,
  adminOnly,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "pdf", maxCount: 1 },
  ]),
  updateBook,
);

router.delete("/:id", protect, adminOnly, deleteBook);

module.exports = router;
