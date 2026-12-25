// ===== FINDING CONTROLLER =====
import Finding from "../models/Finding.js";
import Audit from "../models/Audit.js";

export const createFinding = async (req, res) => {
  try {
    const { audit, title, description, severity } = req.body;
    const userId = req.user._id || req.user.id;
    const myAudit = await Audit.findOne({ _id: audit, auditor: userId });
    if (!myAudit) return res.status(404).json({ message: "Audit not found" });
    const finding = await Finding.create({ audit, title, description, severity });
    res.status(201).json(finding);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getFindings = async (req, res) => {
  try {
    const findings = await Finding.find().populate("audit", "title status");
    res.json(findings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};