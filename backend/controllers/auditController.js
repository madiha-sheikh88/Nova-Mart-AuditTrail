// ===== AUDIT CONTROLLER =====
import Audit from "../models/Audit.js";

export const createAudit = async (req, res) => {
  try {
    const { title, branch, auditor, dueDate } = req.body;
    const audit = await Audit.create({ title, branch, auditor, dueDate });
    res.status(201).json(audit);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getAudits = async (req, res) => {
  try {
    const audits = await Audit.find()
      .populate("branch", "name city")
      .populate("auditor", "name email");
    res.json(audits);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// ===== MY AUDITS =====
export const getMyAudits = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const audits = await Audit.find({ auditor: userId }).populate("branch", "name city");
    res.json(audits);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// ===== UPDATE STATUS =====
export const updateAuditStatus = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const audit = await Audit.findOneAndUpdate(
      { _id: req.params.id, auditor: userId },
      { status: req.body.status },
      { returnDocument: "after", runValidators: true }
    );
    if (!audit) return res.status(404).json({ message: "Audit not found" });
    res.json(audit);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};