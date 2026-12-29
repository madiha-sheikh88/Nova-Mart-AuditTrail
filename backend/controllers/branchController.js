// ===== BRANCH CONTROLLER =====
import Branch from "../models/Branch.js";
import User from "../models/User.js";

// Returns an error message, or null if the manager can be assigned
const checkManager = async (managerId, branchId) => {
  const isManager = await User.exists({ _id: managerId, role: "manager", isActive: true });
  if (!isManager) return "Choose an active manager account";

  const filter = { manager: managerId };
  if (branchId) filter._id = { $ne: branchId }; // ignore the branch being edited

  if (await Branch.exists(filter)) return "This manager already has a branch";
  return null;
};

export const createBranch = async (req, res) => {
  try {
    const { name, city, manager } = req.body;

    if (manager) {
      const problem = await checkManager(manager);
      if (problem) return res.status(400).json({ message: problem });
    }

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

export const assignManager = async (req, res) => {
  try {
    const { manager } = req.body || {};
    if (!manager) return res.status(400).json({ message: "Manager is required" });

    const problem = await checkManager(manager, req.params.id);
    if (problem) return res.status(400).json({ message: problem });

    const branch = await Branch.findByIdAndUpdate(
      req.params.id,
      { manager },
      { returnDocument: "after" }
    ).populate("manager", "name email");

    if (!branch) return res.status(404).json({ message: "Branch not found" });
    res.json(branch);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};