// ===== ACTION ROUTES =====
import express from "express";
import { createAction, getMyActions, submitAction, reviewAction } from "../controllers/actionController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("auditor"), createAction);
router.get("/mine", protect, authorize("manager"), getMyActions);
router.patch("/:id/submit", protect, authorize("manager"), submitAction);
router.patch("/:id/review", protect, authorize("auditor"), reviewAction);

export default router;