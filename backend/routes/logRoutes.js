import express from "express"; // server library
import { protect, authorize } from "../middleware/authMiddleware.js"; // login and role checks
import { getLogs } from "../controllers/logController.js"; // the handler

const router = express.Router(); // small route group
router.get("/", protect, authorize("admin"), getLogs); // admin only
export default router; // used in server.js