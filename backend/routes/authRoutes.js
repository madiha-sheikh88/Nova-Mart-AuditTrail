import express from "express";
import {
  login,
  logout,
  getMe,
  createUser,
  getUsers,
  createAdmin,
  requestAccess,
  getRequests,
  approveRequest,
  rejectRequest,
  googleLogin,
  forgotPassword,
  resetPassword,
  changePassword,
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

router.get("/requests", protect, allow("admin"), getRequests);
router.patch("/requests/:id/approve", protect, allow("admin"), approveRequest);
router.patch("/requests/:id/reject", protect, allow("admin"), rejectRequest);
router.post("/google", googleLogin); // Google sign in
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.patch("/change-password", protect, changePassword); // must be logged in

export default router;
