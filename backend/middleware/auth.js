const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = "supersecret_jwt_key"; 

module.exports = async function auth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: "No token provided" });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(payload.id);
    if (!user) return res.status(401).json({ error: "User not found" });
    req.user = { id: user.id, email: user.email, name: user.name };
    next();
  } catch (e) {
    res.status(401).json({ error: "Invalid token" });
  }
};

module.exports.JWT_SECRET = JWT_SECRET;
