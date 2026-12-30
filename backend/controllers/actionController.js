import Action from "../models/Action.js";
import Audit from "../models/Audit.js";
import Finding from "../models/Finding.js";
import { logActivity } from "../utils/logActivity.js"; // records actions
import { sendMail } from "../utils/sendMail.js"; // email helper
import User from "../models/User.js";

export const createAction = async (req, res) => {
  try {
    const { finding, task, dueDate } = req.body;
    const found = await Finding.findById(finding).populate({ path: "audit", populate: { path: "branch" } });
    if (!found || String(found.audit?.auditor) !== String(req.user._id))
      return res.status(404).json({ message: "Finding not found" });
    const assignedTo = found.audit.branch?.manager;
    if (!assignedTo) return res.status(400).json({ message: "This branch has no manager" });
    const action = await Action.create({ finding, task, assignedTo, dueDate }); // save
await logActivity(req.user._id, "Assigned action", "Action", action._id, task); // record
const manager = await User.findById(assignedTo); // find the manager
if (manager) await sendMail(manager.email, "New corrective action", `Task: ${task}`); // tell them
res.status(201).json(action); // reply
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getActions = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "manager") filter = { assignedTo: req.user._id };
    if (req.user.role === "auditor") {
      const audits = await Audit.find({ auditor: req.user._id }).distinct("_id");
      filter = { finding: { $in: await Finding.find({ audit: { $in: audits } }).distinct("_id") } };
    }
    res.json(await Action.find(filter).populate("finding", "title").sort({ createdAt: -1 }));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const submitAction = async (req, res) => {
  try {
    const action = await Action.findOneAndUpdate(
      { _id: req.params.id, assignedTo: req.user._id, status: { $in: ["pending", "rejected"] } },
      { response: req.body.response, status: "submitted" },
      { returnDocument: "after" }
    );
    if (!action) return res.status(404).json({ message: "Action not found" });
    await logActivity(req.user._id, "Submitted action", "Action", action._id, action.task); // record reply
    const finding = await Finding.findById(action.finding).populate({ path: "audit", populate: { path: "auditor" } }); // follow action to auditor
const email = finding?.audit?.auditor?.email; // auditor's email
if (email) await sendMail(email, "Action ready for review", `Please review: ${action.task}`); // tell them
    res.json(action);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const reviewAction = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status))
      return res.status(400).json({ message: "Use approved or rejected" });
    const action = await Action.findOne({ _id: req.params.id, status: "submitted" })
      .populate({ path: "finding", populate: { path: "audit" } });
    if (!action || String(action.finding?.audit?.auditor) !== String(req.user._id))
      return res.status(404).json({ message: "Action not found" });
    action.status = status;
    await action.save();
    await logActivity(req.user._id, "Reviewed action", "Action", action._id, status); // approved or rejected
    res.json(action);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};