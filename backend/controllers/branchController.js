// ===== BRANCH CONTROLLER =====
import Branch from "../models/Branch.js";

export const createBranch = async (req, res) => {
  try {
    const { name, city, manager } = req.body;
    const branch = await Branch.create({ name, city, manager });
    res.status(201).json(branch);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find().populate("manager", "name email");
    res.json(branches);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};