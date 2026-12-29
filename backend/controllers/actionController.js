import Action from "../models/Action.js";
import Audit from "../models/Audit.js";
import Finding from "../models/Finding.js";

export const createAction = async (req, res) => {
  try {
    const { finding, task, dueDate } = req.body;
    const found = await Finding.findById(finding).populate({ path: "audit", populate: { path: "branch" } });
    if (!found || String(found.audit?.auditor) !== String(req.user._id))
      return res.status(404).json({ message: "Finding not found" });
    const assignedTo = found.audit.branch?.manager;
    if (!assignedTo) return res.status(400).json({ message: "This branch has no manager" });
    res.status(201).json(await Action.create({ finding, task, assignedTo, dueDate }));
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
    res.json(action);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};