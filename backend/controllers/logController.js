import Log from "../models/Log.js"; // the model

export const getLogs = async (req, res) => {
  try {
    const logs = await Log.find().populate("user", "name role").sort({ createdAt: -1 }).limit(200); // newest 200
    res.json(logs); // send them
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};