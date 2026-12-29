// ===== AUDIT ROUTES =====
import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { createAudit, getAudits, getMyAudits, updateAuditStatus, getTimeline } from "../controllers/auditController.js";

const router = express.Router();

router.post("/", protect, authorize("admin"), createAudit);
router.get("/", protect, authorize("admin"), getAudits);
router.get("/mine", protect, authorize("auditor", "manager"), getMyAudits);
router.patch("/:id/status", protect, authorize("auditor"), updateAuditStatus);
router.get("/:id/timeline", protect, authorize("admin", "auditor"), getTimeline);

export default router;