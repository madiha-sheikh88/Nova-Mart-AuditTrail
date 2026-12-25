// ===== ACTION MODEL =====
import mongoose from "mongoose";

const actionSchema = new mongoose.Schema(
  {
    finding: { type: mongoose.Schema.Types.ObjectId, ref: "Finding", required: true },
    task: { type: String, required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    dueDate: { type: Date, required: true },
    response: String,
    status: { type: String, enum: ["pending", "submitted", "approved", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

export default mongoose.model("Action", actionSchema);