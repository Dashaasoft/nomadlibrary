const User = require("../models/User");
const Purchase = require("../models/Purchase");
const SavedBook = require("../models/SavedBook");
const ReadingProgress = require("../models/ReadingProgress");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const { OAuth2Client } = require("google-auth-library");

// Гадаад хариултад ашиглах хэрэглэгчийн мэдээлэл
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar || "",
});

const avatarDiskPath = (url) => {
  if (!url || !url.startsWith("/uploads/avatars/")) return null;
  return path.join(__dirname, "../uploads/avatars", path.basename(url));
};

const removeAvatarFile = (url) => {
  const filePath = avatarDiskPath(url);
  if (filePath) fs.promises.unlink(filePath).catch(() => {});
};

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
};

// REGISTER
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Бүх талбарыг бөглөнө үү",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Нууц үг хамгийн багадаа 6 тэмдэгт байна",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Энэ email бүртгэлтэй байна",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    res.status(201).json({
      success: true,
      message: "Бүртгэл амжилттай",
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || "",
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email болон нууц үгээ оруулна уу",
      });
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email эсвэл нууц үг буруу",
      });
    }

    // Google-ээр бүртгүүлсэн хэрэглэгчид нууц үг хадгалагдаагүй байдаг
    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: "Энэ бүртгэл Google-ээр нэвтэрдэг. Google товчоор нэвтэрнэ үү.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Email эсвэл нууц үг буруу",
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Бүртгэл хаагдсан байна. Админтай холбогдоно уу.",
      });
    }

    res.json({
      success: true,
      message: "Амжилттай нэвтэрлээ",
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || "",
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GOOGLE (Gmail) НЭВТРЭЛТ
exports.googleAuth = async (req, res) => {
  try {
    const credential = req.body?.credential || req.body?.idToken;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google token ирээгүй байна",
      });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      return res.status(503).json({
        success: false,
        message: "Google нэвтрэлт сервер дээр тохируулагдаагүй байна",
      });
    }

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    const payload = ticket.getPayload() || {};
    const email = String(payload.email || "").toLowerCase();

    if (!email || !payload.email_verified) {
      return res.status(400).json({
        success: false,
        message: "Google бүртгэлийн email баталгаажаагүй байна",
      });
    }

    let user = await User.findOne({ email }).select("+googleId");
    let message = "Амжилттай нэвтэрлээ";

    if (!user) {
      user = await User.create({
        name: payload.name || email.split("@")[0],
        email,
        googleId: payload.sub,
        role: "user",
      });
      message = "Google бүртгэлээр амжилттай бүртгүүллээ";
    } else if (!user.googleId && payload.sub) {
      // Имэйлээр бүртгэлтэй хэрэглэгчийг Google-тэй холбоно (role хэвээр)
      user.googleId = payload.sub;
      await user.save();
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Бүртгэл хаагдсан байна. Админтай холбогдоно уу.",
      });
    }

    res.json({
      success: true,
      message,
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || "",
      },
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Google нэвтрэлт баталгаажсангүй. Дахин оролдоно уу.",
    });
  }
};

// CURRENT USER
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// PROFILE + STATISTICS
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "+password +googleId",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Хэрэглэгч олдсонгүй",
      });
    }

    const [reading, completed, saved, purchases] = await Promise.all([
      ReadingProgress.countDocuments({ user: user._id, isCompleted: false }),
      ReadingProgress.countDocuments({ user: user._id, isCompleted: true }),
      SavedBook.countDocuments({ user: user._id }),
      Purchase.countDocuments({ user: user._id }),
    ]);

    res.json({
      success: true,
      data: {
        user: {
          ...publicUser(user),
          createdAt: user.createdAt,
          hasPassword: Boolean(user.password),
          hasGoogle: Boolean(user.googleId),
        },
        stats: { reading, completed, saved, purchases },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE OWN PROFILE (name, email)
exports.updateProfile = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "")
      .trim()
      .toLowerCase();

    if (name.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Нэрээ 2-оос дээш тэмдэгтээр оруулна уу",
      });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Имэйл хаяг буруу байна",
      });
    }

    const user = await User.findById(req.user.id).select("+googleId");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Хэрэглэгч олдсонгүй",
      });
    }

    if (user.googleId && email !== user.email) {
      return res.status(400).json({
        success: false,
        message:
          "Google-ээр холбогдсон бүртгэлийн имэйлийг өөрчлөх боломжгүй",
      });
    }

    const taken = await User.findOne({
      email,
      _id: { $ne: user._id },
    });

    if (taken) {
      return res.status(409).json({
        success: false,
        message: "Энэ имэйл өөр бүртгэлд бүртгэгдсэн байна",
      });
    }

    user.name = name;
    user.email = email;
    await user.save();

    res.json({
      success: true,
      message: "Мэдээлэл амжилттай шинэчлэгдлээ",
      data: publicUser(user),
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// CHANGE PASSWORD (Google-ээр бүртгүүлсэн бол шинээр тогтооно)
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: "Шинэ нууц үг хамгийн багадаа 6 тэмдэгт байна",
      });
    }

    const user = await User.findById(req.user.id).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Хэрэглэгч олдсонгүй",
      });
    }

    const hadPassword = Boolean(user.password);

    if (hadPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Одоогийн нууц үгээ оруулна уу",
        });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);

      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Одоогийн нууц үг буруу байна",
        });
      }
    }

    user.password = await bcrypt.hash(String(newPassword), 12);
    await user.save();

    res.json({
      success: true,
      message: hadPassword
        ? "Нууц үг амжилттай солигдлоо"
        : "Нууц үг үүслээ. Одоо имэйлээр нэвтэрч болно",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// UPLOAD AVATAR
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Зураг сонгоно уу",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      fs.promises.unlink(req.file.path).catch(() => {});
      return res.status(404).json({
        success: false,
        message: "Хэрэглэгч олдсонгүй",
      });
    }

    const oldAvatar = user.avatar;
    user.avatar = `/uploads/avatars/${req.file.filename}`;
    await user.save();
    removeAvatarFile(oldAvatar);

    res.json({
      success: true,
      message: "Аватар амжилттай шинэчлэгдлээ",
      data: publicUser(user),
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// REMOVE AVATAR
exports.removeAvatar = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Хэрэглэгч олдсонгүй",
      });
    }

    const oldAvatar = user.avatar;
    user.avatar = "";
    await user.save();
    removeAvatarFile(oldAvatar);

    res.json({
      success: true,
      message: "Аватар устгагдлаа",
      data: publicUser(user),
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
