// ===== EVIDENCE MODEL =====
import mongoose from "mongoose";

const evidenceSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["action", "compliance", "finding"], required: true },
    refId: { type: mongoose.Schema.Types.ObjectId, required: true },
    fileName: String,
    url: String,
    version: Number,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("Evidence", evidenceSchema);