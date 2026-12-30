// ===== COMPLIANCE ROUTES =====
import express from "express";
import { createItem, getItems, markDone, remindManagers } from "../controllers/complianceController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("admin"), createItem);
router.get("/", protect, authorize("admin", "auditor", "manager"), getItems);
router.patch("/:id/done", protect, authorize("manager"), markDone);
router.post("/remind", protect, authorize("admin"), remindManagers); // admin button

export default router;