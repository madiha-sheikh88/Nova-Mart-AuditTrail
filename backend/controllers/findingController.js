// ===== FINDING CONTROLLER =====
import Finding from "../models/Finding.js";
import Audit from "../models/Audit.js";
import Branch from "../models/Branch.js";
import { logActivity } from "../utils/logActivity.js"; // records actions

export const createFinding = async (req, res) => {
  try {
    const { audit, title, description, severity, category } = req.body;
    const userId = req.user._id || req.user.id;
    const myAudit = await Audit.findOne({ _id: audit, auditor: userId });
    if (!myAudit) return res.status(404).json({ message: "Audit not found" });
    const finding = await Finding.create({ audit, title, description, severity, category });
    await logActivity(req.user._id, "Added finding", "Finding", finding._id, finding.title); // record finding
    res.status(201).json(finding);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getFindings = async (req, res) => {
  try {
    let audits = null; // admin sees everything
    if (req.user.role === "auditor") {
      audits = await Audit.find({ auditor: req.user._id }).distinct("_id");
    }
    if (req.user.role === "manager") {
      const branches = await Branch.find({ manager: req.user._id }).distinct("_id");
      audits = await Audit.find({ branch: { $in: branches } }).distinct("_id");
    }
    const filter = audits ? { audit: { $in: audits } } : {};
    res.json(await Finding.find(filter).populate("audit", "title status").sort({ createdAt: -1 }));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};