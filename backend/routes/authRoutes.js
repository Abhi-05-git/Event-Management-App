const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const crypto = require("crypto");
const { JWT_SECRET } = require("../middleware/auth");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: "All fields required" });
    }
    const exists = await User.findOne({ where: { email } });
    if (exists) return res.status(409).json({ error: "Email already in use" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "7d" });
    const userData = { ...user.toJSON() };
    delete userData.passwordHash;
    delete userData.resetToken;
    res.json({ token, user: userData });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});


router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "7d" });
    const userData = { ...user.toJSON() };
    delete userData.passwordHash;
    delete userData.resetToken;
    res.json({ token, user: userData });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});




router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email?.trim()) return res.status(400).json({ error: "Email required" });

    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const resetToken = crypto.randomBytes(32).toString("hex");
    user.resetToken = resetToken;
    await user.save();

    res.json({ resetToken });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) return res.status(400).json({ error: "Token and new password required" });

    const user = await User.findOne({ where: { resetToken: token } });
    if (!user) return res.status(400).json({ error: "Invalid or expired token" });

    const passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordHash = passwordHash;
    user.resetToken = null;
    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/me", auth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone, company: user.company, position: user.position, location: user.location, bio: user.bio } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put("/profile", auth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { name, email, phone, company, position, location, bio, emailNotifications, pushNotifications, eventReminders, timezone } = req.body;

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.name = name || user.name;
    user.email = email || user.email;
    user.phone = phone || user.phone;
    user.company = company || user.company;
    user.position = position || user.position;
    user.location = location || user.location;
    user.bio = bio || user.bio;
    user.emailNotifications = emailNotifications !== undefined ? emailNotifications : user.emailNotifications;
    user.pushNotifications = pushNotifications !== undefined ? pushNotifications : user.pushNotifications;
    user.eventReminders = eventReminders !== undefined ? eventReminders : user.eventReminders;
    user.timezone = timezone || user.timezone;

    await user.save();

    const userData = { ...user.toJSON() };
    delete userData.passwordHash;
    delete userData.resetToken;
    res.json({ message: "Profile updated successfully", user: userData });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
