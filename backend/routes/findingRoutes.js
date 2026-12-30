// ===== FINDING ROUTES =====
import express from "express";
import { createFinding, getFindings } from "../controllers/findingController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("auditor"), createFinding);
router.get("/", protect, authorize("admin", "auditor", "manager"), getFindings);

export default router;