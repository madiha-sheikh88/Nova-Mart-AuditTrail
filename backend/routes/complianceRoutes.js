// ===== COMPLIANCE ROUTES =====
import express from "express";
import { createItem, getItems, markDone } from "../controllers/complianceController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("admin"), createItem);
router.get("/", protect, authorize("admin", "auditor", "manager"), getItems);
router.patch("/:id/done", protect, authorize("manager"), markDone);

export default router;