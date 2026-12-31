import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { OAuth2Client } from "google-auth-library"; // checks Google's proof
import { logActivity } from "../utils/logActivity.js"; // records actions
import { sendMail } from "../utils/sendMail.js"; // email helper
import crypto from "crypto"; // built into Node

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
    await logActivity(user._id, "Logged in", "User", user._id, user.name); // record login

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
  await sendMail(user.email, "Account approved", `Hello ${user.name}, you can now log in as ${role}.`); // tell the user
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

// ===================== GOOGLE LOGIN =====================
const googleClient = new OAuth2Client(); // Google checker

export async function googleLogin(req, res) {
  try {
    const ticket = await googleClient.verifyIdToken({ // is this really from Google?
      idToken: req.body?.credential, // proof sent by the browser
      audience: process.env.GOOGLE_CLIENT_ID, // made for our app?
    });
    const { email, name, email_verified } = ticket.getPayload(); // read the details
    if (!email_verified) return res.status(401).json({ message: "Email not verified" });

    const clean = email.toLowerCase(); // same format as saved emails
    let user = await User.findOne({ email: clean }); // already registered?
    if (!user) { // new person: wait for admin
      user = await User.create({ name: name || clean, email: clean, role: "auditor", isActive: false, approval: "pending" });
    }
    if (user.approval === "pending") return res.status(202).json({ pending: true }); // not approved yet
    if (!user.isActive) return res.status(403).json({ message: "Account not available" }); // rejected or disabled

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" }); // same as normal login
    res.cookie("token", token, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 }); // save cookie
    await logActivity(user._id, "Logged in with Google", "User", user._id, user.name); // diary
    res.json({ pending: false }); // success
  } catch {
    res.status(401).json({ message: "Google sign in failed" });
  }
}

// ===================== FORGOT PASSWORD =====================
export async function forgotPassword(req, res) {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const user = await User.findOne({ email, isActive: true });

    if (user) {
      const code = String(crypto.randomInt(100000, 1000000)); // 6 digits
      user.resetCode = await bcrypt.hash(code, 10);
      user.resetExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
      user.resetTries = 0;
      await user.save();
      console.log("Reset code:", code); // TESTING ONLY, delete before submitting
      sendMail(user.email, "Password reset code", `Your code is ${code}. It expires in 15 minutes.`);
    }

    res.json({ message: "If that email is registered, a code was sent" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ===================== RESET PASSWORD =====================
export async function resetPassword(req, res) {
  try {
    const { email, code, password } = req.body || {};
    if (typeof email !== "string" || typeof code !== "string" || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Email, code and an 8+ character password are required" });
    }
    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase().trim(), isActive: true, resetExpires: { $gt: Date.now() }, resetTries: { $lt: 5 } },
      { $inc: { resetTries: 1 } } // count this try
    ).select("+resetCode");

    if (!user || !(await bcrypt.compare(code.trim(), user.resetCode))) {
      return res.status(400).json({ message: "Wrong or expired code" });
    }
    user.password = await bcrypt.hash(password, 10);
    user.resetCode = undefined; // code works only once
    user.resetExpires = undefined;
    await user.save();
    await logActivity(user._id, "Reset password", "User", user._id, user.name);
    res.json({ message: "Password changed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ===================== CHANGE PASSWORD =====================
export async function changePassword(req, res) {
  try {
    const { current, password } = req.body || {};
    if (typeof current !== "string" || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Current and new (8+ characters) passwords are required" });
    }
    const user = await User.findById(req.user._id).select("+password");
    if (!user.password || !(await bcrypt.compare(current, user.password))) {
      return res.status(400).json({ message: "Current password is wrong" });
    }
    user.password = await bcrypt.hash(password, 10);
    await user.save();
    await logActivity(user._id, "Changed password", "User", user._id, user.name);
    res.json({ message: "Password changed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}