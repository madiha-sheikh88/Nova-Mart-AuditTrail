import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// ===================== COOKIE SETTINGS =====================
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

// ===================== LOGIN =====================
export async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
    const ok = user && user.password && (await bcrypt.compare(password, user.password));

    if (!ok || !user.isActive) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });

    res.cookie("token", token, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 });

    res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ===================== LOGOUT =====================
export function logout(req, res) {
  res.clearCookie("token", cookieOptions);
  res.json({ message: "Logged out" });
}

// ===================== GET LOGGED-IN USER =====================
export function getMe(req, res) {
  res.json(req.user);
}

// ===================== CREATE USER =====================
export async function createUser(req, res) {
  try {
    const { name, email, password, role } = req.body || {};

    if (!name || !email || !role || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Name, email, role and an 8+ character password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email: normalizedEmail, role, password: hash });

    res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ===================== GET ALL USERS =====================
export async function getUsers(req, res) {
  try {
    const users = await User.find().sort("name");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ===================== CREATE FIRST ADMIN =====================
export async function createAdmin(req, res) {
  try {
    const { name, email, password } = req.body || {};

    if (!name || typeof email !== "string" || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Name, valid email and an 8+ character password are required" });
    }

    if (await User.findOne({ role: "admin" })) {
      return res.status(400).json({ message: "Admin already exists" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hash = await bcrypt.hash(password, 10);
    const admin = await User.create({ name, email: normalizedEmail, password: hash, role: "admin" });

    res.status(201).json({
      message: "Admin created successfully",
      admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ===================== REQUEST ACCESS =====================
export async function requestAccess(req, res) {
  try {
    const { name, email, password } = req.body || {};

    if (!name || typeof email !== "string" || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Name, email and an 8+ character password are required" });
    }

    const clean = email.toLowerCase().trim();

    if (await User.findOne({ email: clean })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hash = await bcrypt.hash(password, 10);
    await User.create({ name, email: clean, password: hash, role: "auditor", isActive: false, approval: "pending" });

    res.status(201).json({ message: "Request sent" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ===================== ACCESS REQUESTS (ADMIN) =====================
export async function getRequests(req, res) {
  const requests = await User.find({ approval: "pending" }).sort("createdAt");
  res.json(requests);
}

export async function approveRequest(req, res) {
  const { role } = req.body || {};

  if (!["auditor", "manager"].includes(role)) {
    return res.status(400).json({ message: "Role must be auditor or manager" });
  }

  const user = await User.findOneAndUpdate(
    { _id: req.params.id, approval: "pending" },
    { role, isActive: true, approval: "approved" },
    { returnDocument: "after" }
  );

  if (!user) return res.status(404).json({ message: "Request not found" });
  res.json(user);
}

export async function rejectRequest(req, res) {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, approval: "pending" },
    { isActive: false, approval: "rejected" },
    { returnDocument: "after" }
  );

  if (!user) return res.status(404).json({ message: "Request not found" });
  res.json(user);
}