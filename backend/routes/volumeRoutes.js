const express = require("express");
const router = express.Router();

const {
  createVolume,
  getVolumesByBook,
  getVolumeById,
  updateVolume,
  deleteVolume,
} = require("../controllers/volumeController");

const upload = require("../middleware/upload");
const { protect, adminOnly } = require("../middleware/auth");

router.get("/book/:bookId", getVolumesByBook);
router.get("/:id", getVolumeById);

router.post(
  "/",
  protect,
  adminOnly,
  upload.fields([
    { name: "pdf", maxCount: 1 },
    { name: "image", maxCount: 1 },
  ]),
  createVolume,
);

router.put(
  "/:id",
  protect,
  adminOnly,
  upload.fields([
    { name: "pdf", maxCount: 1 },
    { name: "image", maxCount: 1 },
  ]),
  updateVolume,
);

router.delete("/:id", protect, adminOnly, deleteVolume);

module.exports = router;
