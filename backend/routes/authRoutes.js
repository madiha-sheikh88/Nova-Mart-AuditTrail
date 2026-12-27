import express from "express";
import {
  login,
  logout,
  getMe,
  createUser,
  getUsers,
  createAdmin,
  requestAccess,
} from "../controllers/authController.js";

import {
  protect,
  allow
} from "../middleware/authMiddleware.js";

const router = express.Router();

// ===================== AUTH ROUTES =====================

router.post("/login", login);
router.post("/logout", logout);

router.post("/create-admin", createAdmin);

router.get("/me", protect, getMe);

// ===================== USER ROUTES (ADMIN ONLY) =====================

router.post("/users", protect, allow("admin"), createUser);

router.get("/users", protect, allow("admin"), getUsers);


router.post("/request-access", requestAccess);

export default router;
