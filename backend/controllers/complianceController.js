// ===== COMPLIANCE CONTROLLER =====
import Compliance from "../models/Compliance.js";
import Branch from "../models/Branch.js";

const addStatus = (item) => {
  const daysLeft = Math.ceil((item.nextDue - Date.now()) / 86400000);
  let status = "ok";
  if (daysLeft <= 7) status = "due soon";
  if (daysLeft < 0) status = "overdue";
  return { ...item.toObject(), daysLeft, status };
};

export const createItem = async (req, res) => {
  try {
    const { title, policyCode, branch, everyDays, nextDue } = req.body;
    const item = await Compliance.create({ title, policyCode, branch, everyDays, nextDue });
    res.status(201).json(item);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getItems = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === "manager") {
      const userId = req.user._id || req.user.id;
      const branches = await Branch.find({ manager: userId });
      filter.branch = { $in: branches.map((b) => b._id) };
    }
    const items = await Compliance.find(filter).sort({ nextDue: 1 });
    res.json(items.map(addStatus));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markDone = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const item = await Compliance.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    const myBranch = await Branch.findOne({ _id: item.branch, manager: userId });
    if (!myBranch) return res.status(403).json({ message: "Access denied" });
    item.history.push({ doneAt: new Date(), doneBy: userId, note: req.body?.note });
    item.nextDue = new Date(Date.now() + item.everyDays * 86400000);
    await item.save();
    res.json(addStatus(item));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};