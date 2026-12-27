// ===== COMPLIANCE MODEL =====
import mongoose from "mongoose";

const complianceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    policyCode: { type: String, required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true },
    everyDays: { type: Number, required: true, min: 1 },
    nextDue: { type: Date, required: true },
    history: [
      {
        doneAt: Date,
        doneBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        note: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Compliance", complianceSchema);