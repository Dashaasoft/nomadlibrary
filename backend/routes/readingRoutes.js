const express = require("express");
const router = express.Router();

const {
  saveProgress,
  getMyProgress,
  getVolumeProgress,
  deleteProgress,
  clearCompleted,
  issueVolumeFileToken,
  streamVolumeFile,
  streamVolumePreview,
  saveSession,
  getStats,
} = require("../controllers/readingController");

const { protect } = require("../middleware/auth");

router.get("/my-progress", protect, getMyProgress);
router.get("/progress/volume/:volumeId", protect, getVolumeProgress);
router.post("/progress", protect, saveProgress);
router.delete("/completed", protect, clearCompleted);
router.delete("/progress/:id", protect, deleteProgress);

// PDF файл: токен авах (protect), эрхтэй татах/унших, урьдчилан үзэх
router.get("/file-token/:volumeId", protect, issueVolumeFileToken);
router.get("/file/:volumeId", streamVolumeFile);
router.get("/preview/:volumeId", streamVolumePreview);

// Уншилтын сесси ба статистик
router.post("/session", protect, saveSession);
router.get("/stats", protect, getStats);

module.exports = router;
