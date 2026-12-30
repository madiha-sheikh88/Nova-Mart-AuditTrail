// ===== EVIDENCE ROUTES =====
import express from "express";
import { uploadEvidence, getEvidence } from "../controllers/evidenceController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("manager", "auditor"), upload.single("file"), uploadEvidence);
router.get("/:type/:refId", protect, authorize("admin", "auditor", "manager"), getEvidence);

export default router;