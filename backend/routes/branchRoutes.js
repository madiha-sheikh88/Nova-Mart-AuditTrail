// ===== BRANCH ROUTES =====
import express from "express";
import { createBranch, getBranches } from "../controllers/branchController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("admin"), createBranch);
router.get("/", protect, authorize("admin", "auditor"), getBranches);

export default router;