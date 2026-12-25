import jwt from "jsonwebtoken";
import User from "../models/User.js";

// ===================== MIDDLEWARE =====================
export async function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token)
    return res.status(401).json({ message: "Please log in" });

  let data;

  try {
    data = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Session expired, log in again" });
  }

  const user = await User.findById(data.id);

  if (!user || !user.isActive)
    return res.status(401).json({ message: "Account not available" });

  req.user = user;
  next();
}

export const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role))
    return res.status(403).json({ message: "Access denied" });

  next();
};
// ===== ROLE CHECK =====
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  };
};
