const express = require("express");
const router = express.Router();

const {
  getSavedBooks,
  getSavedIds,
  saveBook,
  removeSavedBook,
} = require("../controllers/savedController");

const { protect } = require("../middleware/auth");

router.get("/", protect, getSavedBooks);
router.get("/ids", protect, getSavedIds);
router.post("/:bookId", protect, saveBook);
router.delete("/:bookId", protect, removeSavedBook);

module.exports = router;
