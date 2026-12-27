import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import authRoutes from "./routes/authRoutes.js";
import branchRoutes from "./routes/branchRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import findingRoutes from "./routes/findingRoutes.js";
import riskRoutes from "./routes/riskRoutes.js";
import actionRoutes from "./routes/actionRoutes.js";
import complianceRoutes from "./routes/complianceRoutes.js";
import evidenceRoutes from "./routes/evidenceRoutes.js";

const app = express();


// ===================== APP SETUP =====================
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());


// ===================== AUTH ROUTES =====================
app.use("/api/auth", authRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/audits", auditRoutes);
app.use("/api/findings", findingRoutes);
app.use("/api/risks", riskRoutes);
app.use("/api/actions", actionRoutes);
app.use("/api/compliance", complianceRoutes);
app.use("/api/evidence", evidenceRoutes);

// ===================== ERROR HANDLER =====================
app.use((err, req, res, next) => {
  if (err.code === 11000)
    return res.status(409).json({ message: "Email already exists" });

  if (err.name === "ValidationError")
    return res.status(400).json({ message: err.message });

  console.error(err);

  res.status(err.status || 500).json({ message: "Something went wrong" });
});

// ===================== START SERVER =====================
async function start() {
  await connectDB();

  if (!(await User.exists({ role: "admin" }))) {
    await User.create({
      name: "Admin",
      email: process.env.ADMIN_EMAIL,
      password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10),
      role: "admin",
    });

    console.log("First admin created");
  }

  const port = process.env.PORT || 5000;

  app.listen(port, () => console.log(`Server running on port ${port}`));
}

start().catch((err) => {
  console.error("Startup failed:", err.message);
  process.exit(1);
});
