// ===== ACTION ROUTES =====
import express from "express";
import { createAction, getActions, submitAction, reviewAction } from "../controllers/actionController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("auditor"), createAction);
router.get("/", protect, authorize("admin", "auditor", "manager"), getActions);
router.patch("/:id/submit", protect, authorize("manager"), submitAction);
router.patch("/:id/review", protect, authorize("auditor"), reviewAction);

export default router;