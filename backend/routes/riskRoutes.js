// ===== RISK ROUTES =====
import express from "express";
import { createRisk, getRisks } from "../controllers/riskController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("admin", "auditor"), createRisk);
router.get("/", protect, authorize("admin", "auditor"), getRisks);

export default router;