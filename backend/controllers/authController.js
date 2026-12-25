
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// ===================== LOGIN =====================
export async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    }).select("+password");

    const ok =
      user &&
      user.password &&
      (await bcrypt.compare(password, user.password));

    if (!ok || !user.isActive) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ===================== GET LOGGED-IN USER =====================
export function getMe(req, res) {
  res.json(req.user);
}

// ===================== CREATE USER =====================
export async function createUser(req, res) {
  try {
    const { name, email, password, role } = req.body || {};

    if (
      !name ||
      !email ||
      !role ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: "Name, email, role and an 8+ character password are required"
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      role,
      password: hash
    });

    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });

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

    if (
      !name ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: "Name, valid email and an 8+ character password are required"
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const adminExists = await User.findOne({ role: "admin" });

    if (adminExists) {
      return res.status(400).json({
        message: "Admin already exists"
      });
    }

    const userExists = await User.findOne({
      email: normalizedEmail
    });

    if (userExists) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role: "admin"
    });

    return res.status(201).json({
      message: "Admin created successfully",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}
