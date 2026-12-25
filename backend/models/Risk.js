// ===== RISK MODEL =====
import mongoose from "mongoose";

const riskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true },
    requirement: { type: String },
    likelihood: { type: Number, required: true, min: 1, max: 5 },
    impact: { type: Number, required: true, min: 1, max: 5 },
    score: Number,
    level: String,
  },
  { timestamps: true }
);

export default mongoose.model("Risk", riskSchema);