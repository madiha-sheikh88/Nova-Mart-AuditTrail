// ===== AUDIT ROUTES =====
import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { createAudit, getAudits, getMyAudits, updateAuditStatus } from "../controllers/auditController.js";

const router = express.Router();

router.post("/", protect, authorize("admin"), createAudit);
router.get("/", protect, authorize("admin"), getAudits);
router.get("/mine", protect, authorize("auditor"), getMyAudits);
router.patch("/:id/status", protect, authorize("auditor"), updateAuditStatus);

export default router;