// ===== FINDING MODEL =====
import mongoose from "mongoose";

const findingSchema = new mongoose.Schema(
  {
    audit: { type: mongoose.Schema.Types.ObjectId, ref: "Audit", required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    severity: { type: String, enum: ["low", "medium", "high", "critical"], default: "low" },
    category: { type: String, enum: ["financial", "operational", "it-security", "compliance"], default: "financial" },
    status: { type: String, enum: ["open", "resolved"], default: "open" },
  },
  { timestamps: true }
);

export default mongoose.model("Finding", findingSchema);