// ===== COMPLIANCE CONTROLLER =====
import Compliance from "../models/Compliance.js";
import Branch from "../models/Branch.js";
import { logActivity } from "../utils/logActivity.js"; // records actions
import { sendMail } from "../utils/sendMail.js"; // email helper

const addStatus = (item) => {
  const daysLeft = Math.ceil((item.nextDue - Date.now()) / 86400000);
  let status = "ok";
  if (daysLeft <= Math.min(7, item.everyDays - 1)) status = "due soon";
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
    const items = await Compliance.find(filter).populate("branch", "name").sort({ nextDue: 1 });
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
    await logActivity(req.user._id, "Marked compliance done", "Compliance", item._id, item.title); // record it
    res.json(addStatus(item));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
export async function sendDueReminders() {
  const items = await Compliance.find().populate({ path: "branch", populate: { path: "manager" } }); // items with managers
  let sent = 0; // counter
  for (const item of items) { // one by one
    const { status } = addStatus(item); // ok, due soon or overdue
    const email = item.branch?.manager?.email; // manager's email
    if (status !== "ok" && email && await sendMail(email, `Compliance ${status}: ${item.policyCode}`, `${item.title} is ${status}. Due date: ${item.nextDue.toDateString()}`)) sent++; // send and count
  }
  return sent; // how many went
}

export const remindManagers = async (req, res) => {
  try {
    res.json({ sent: await sendDueReminders() }); // send now
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

setInterval(() => sendDueReminders().catch(console.error), 86400000); // every 24 hours while the server runs