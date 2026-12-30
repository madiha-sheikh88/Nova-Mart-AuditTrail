// ===== EVIDENCE CONTROLLER =====
import { v2 as cloudinary } from "cloudinary";
import Evidence from "../models/Evidence.js";
import Action from "../models/Action.js";
import Compliance from "../models/Compliance.js";
import Branch from "../models/Branch.js";
import Finding from "../models/Finding.js";
import { logActivity } from "../utils/logActivity.js"; // records actions

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const isMine = async (type, refId, userId) => {
    if (type === "finding") {
    const finding = await Finding.findById(refId).populate("audit");
    if (!finding?.audit) return false;
    if (String(finding.audit.auditor) === String(userId)) return true;
    return Boolean(await Branch.exists({ _id: finding.audit.branch, manager: userId }));
  }
  if (type === "action") return Action.exists({ _id: refId, assignedTo: userId });
  const item = await Compliance.findById(refId);
  return item && Branch.exists({ _id: item.branch, manager: userId });
};

const sendToCloud = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "audit-trail", resource_type: "auto", use_filename: true, filename_override: file.originalname },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(file.buffer);
  });

export const uploadEvidence = async (req, res) => {
  try {
    const { type, refId } = req.body;
    const userId = req.user._id || req.user.id;
    if (!req.file) return res.status(400).json({ message: "No file selected" });
    const wrongRole = (type === "finding") !== (req.user.role === "auditor");
    if (!["action", "compliance", "finding"].includes(type) || wrongRole || !(await isMine(type, refId, userId)))
      return res.status(403).json({ message: "Access denied" });
    const result = await sendToCloud(req.file);
    const version = (await Evidence.countDocuments({ type, refId })) + 1;
    const evidence = await Evidence.create({
      type, refId, version, url: result.secure_url, fileName: req.file.originalname, uploadedBy: userId,
    });
    await logActivity(userId, "Uploaded proof", "Evidence", evidence._id, evidence.fileName); // record upload
    res.status(201).json(evidence);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getEvidence = async (req, res) => {
  try {
    const { type, refId } = req.params;
    const userId = req.user._id || req.user.id;
    if (req.user.role === "manager" && !(await isMine(type, refId, userId)))
      return res.status(403).json({ message: "Access denied" });
    const files = await Evidence.find({ type, refId }).sort({ version: -1 });
    res.json(files);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};