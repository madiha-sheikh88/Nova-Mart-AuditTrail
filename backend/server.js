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
import cookieParser from "cookie-parser";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import logRoutes from "./routes/logRoutes.js"; // log routes
import { createServer } from "http"; // built into Node
import { Server } from "socket.io"; // real-time library

const app = express();

const server = createServer(app); // server that holds Express
const io = new Server(server); // attach Socket.IO

app.use((req, res, next) => { // checks every request
  res.on("finish", () => { // after the reply is sent
    if (req.method !== "GET" && res.statusCode < 400) io.emit("changed"); // tell screens to reload
  });
  next(); // carry on
});

// ===================== APP SETUP =====================
// ===== COOKIES AND CORS =====
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(cookieParser());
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
app.use("/api/logs", logRoutes);
// ===================== ERRORS =====================
app.use(notFound);
app.use(errorHandler);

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

  server.listen(port, () => console.log(`Server running on port ${port}`));
}

start().catch((err) => {
  console.error("Startup failed:", err.message);
  process.exit(1);
});
