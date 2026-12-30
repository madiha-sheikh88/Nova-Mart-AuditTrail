// ===== AUDIT CONTROLLER =====
import Audit from "../models/Audit.js";
import Finding from "../models/Finding.js";
import Action from "../models/Action.js";
import Branch from "../models/Branch.js";
import { logActivity } from "../utils/logActivity.js"; // bring in the pen
import User from "../models/User.js"; // to find the auditor's email
import { sendMail } from "../utils/sendMail.js"; // email helper


export const createAudit = async (req, res) => {
  try {
    const { title, branch, auditor, dueDate } = req.body;
const audit = await Audit.create({ title, branch, auditor, dueDate }); // 1. save the audit
await logActivity(req.user._id, "Created audit", "Audit", audit._id, audit.title); // 2. write it in the diary
const person = await User.findById(auditor); // the chosen auditor
if (person) await sendMail(person.email, "New audit assigned", `${title} is assigned to you. Due: ${audit.dueDate.toDateString()}`); // tell them
res.status(201).json(audit); // 3. reply to the browser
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
    let filter = { auditor: req.user._id };

    if (req.user.role === "manager") {
      const branches = await Branch.find({ manager: req.user._id });
      filter = { branch: { $in: branches.map((b) => b._id) } };
    }

    const audits = await Audit.find(filter).populate("branch", "name city").populate("auditor", "name");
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
    await logActivity(req.user._id, "Changed audit status", "Audit", audit._id, audit.status); // record new status
    res.json(audit);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
// ===== AUDIT TIMELINE =====
export const getTimeline = async (req, res) => {
  try {
    const audit = await Audit.findById(req.params.id);
    if (!audit) return res.status(404).json({ message: "Audit not found" });

    const userId = String(req.user._id || req.user.id);
    if (req.user.role === "auditor" && String(audit.auditor) !== userId)
      return res.status(403).json({ message: "Access denied" });

    const findings = await Finding.find({ audit: audit._id });
    const actions = await Action.find({ finding: { $in: findings.map((f) => f._id) } });

    const events = [{ date: audit.createdAt, text: `Audit created: ${audit.title}` }];
    findings.forEach((f) => events.push({ date: f.createdAt, text: `Finding: ${f.title}` }));
    actions.forEach((a) => {
      events.push({ date: a.createdAt, text: `Action assigned: ${a.task}` });
      if (a.status !== "pending")
        events.push({ date: a.updatedAt, text: `Action ${a.status}: ${a.task}` });
    });

    events.sort((a, b) => a.date - b.date);
    res.json(events);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};