const Notification = require("../models/Notification");

const LIMIT = 60;

// Хэрэглэгчийн харж болох хүрээ: зөвхөн түүнд эсвэл бүх хэрэглэгчид.
// Broadcast мэдэгдлээс өөрийн үүсгэсэн (actor) мэдэгдлийг хасна.
const scopeOf = (userId) => ({
  $or: [{ user: userId }, { user: null, actor: { $ne: userId } }],
});

const unreadCount = (userId) =>
  Notification.countDocuments({ ...scopeOf(userId), readBy: { $ne: userId } });

// GET /notifications
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = Math.min(LIMIT, Math.max(1, Number(req.query.limit) || 30));

    const [rows, unread] = await Promise.all([
      Notification.find(scopeOf(userId))
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
      unreadCount(userId),
    ]);

    res.json({
      success: true,
      unread,
      data: rows.map((row) => ({
        _id: String(row._id),
        type: row.type,
        title: row.title,
        message: row.message,
        link: row.link,
        // Уншсан эсэхийг тухайн хэрэглэгчээр тодорхойлно
        isRead: (row.readBy || []).some((id) => String(id) === userId),
        createdAt: row.createdAt,
      })),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /notifications/unread-count
exports.getUnreadCount = async (req, res) => {
  try {
    res.json({ success: true, unread: await unreadCount(req.user.id) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /notifications/:id/read
exports.markRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const item = await Notification.findOne({
      _id: req.params.id,
      $or: [{ user: userId }, { user: null }],
    }).select("_id");

    if (!item) {
      return res
        .status(404)
        .json({ success: false, message: "Мэдэгдэл олдсонгүй" });
    }

    await Notification.updateOne(
      { _id: item._id },
      { $addToSet: { readBy: userId } },
    );

    res.json({ success: true, unread: await unreadCount(userId) });
  } catch (error) {
    res
      .status(400)
      .json({ success: false, message: "Мэдэгдэл олдсонгүй" });
  }
};

// POST /notifications/read-all
exports.markAllRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.updateMany(
      { ...scopeOf(userId), readBy: { $ne: userId } },
      { $addToSet: { readBy: userId } },
    );

    res.json({ success: true, unread: 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
