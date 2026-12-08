const express = require("express");
const router = express.Router();

const {
  getVolumeAnnotations,
  createAnnotation,
  updateAnnotation,
  deleteAnnotation,
} = require("../controllers/annotationController");

const { protect } = require("../middleware/auth");

router.get("/volume/:volumeId", protect, getVolumeAnnotations);
router.post("/", protect, createAnnotation);
router.put("/:id", protect, updateAnnotation);
router.delete("/:id", protect, deleteAnnotation);

module.exports = router;
