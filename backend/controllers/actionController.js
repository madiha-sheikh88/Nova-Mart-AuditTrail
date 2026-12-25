// ===== ACTION CONTROLLER =====
import Action from "../models/Action.js";

export const createAction = async (req, res) => {
  try {
    const { finding, task, assignedTo, dueDate } = req.body;
    const action = await Action.create({ finding, task, assignedTo, dueDate });
    res.status(201).json(action);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getMyActions = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const actions = await Action.find({ assignedTo: userId }).populate("finding", "title severity");
    res.json(actions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const submitAction = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const action = await Action.findOneAndUpdate(
      { _id: req.params.id, assignedTo: userId, status: { $in: ["pending", "rejected"] } },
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
    const action = await Action.findOneAndUpdate(
      { _id: req.params.id, status: "submitted" },
      { status },
      { returnDocument: "after" }
    );
    if (!action) return res.status(404).json({ message: "Action not found" });
    res.json(action);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};