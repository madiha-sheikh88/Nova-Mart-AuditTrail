// ===== RISK CONTROLLER =====
import Risk from "../models/Risk.js";

export const createRisk = async (req, res) => {
  try {
    const { title, branch, requirement, likelihood, impact } = req.body;
    const score = likelihood * impact;
    let level = "low";
    if (score >= 5) level = "medium";
    if (score >= 10) level = "high";
    if (score >= 15) level = "critical";
    const risk = await Risk.create({ title, branch, requirement, likelihood, impact, score, level });
    res.status(201).json(risk);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getRisks = async (req, res) => {
  try {
    const risks = await Risk.find().populate("branch", "name city").sort({ score: -1 });
    res.json(risks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};