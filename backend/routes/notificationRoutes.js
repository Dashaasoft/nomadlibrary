const express = require("express");
const router = express.Router();

const {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
} = require("../controllers/notificationController");

const { protect } = require("../middleware/auth");

router.get("/", protect, getNotifications);
router.get("/unread-count", protect, getUnreadCount);

// "read-all" нь "/:id/read"-ээс өмнө бүртгэгдэх ёстой
router.post("/read-all", protect, markAllRead);
router.post("/:id/read", protect, markRead);

module.exports = router;
