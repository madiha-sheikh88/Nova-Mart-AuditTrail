import mongoose from "mongoose";

// ===================== USER MODEL =====================
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false },
    role: { type: String, enum: ["admin", "auditor", "manager"], required: true },
    isActive: { type: Boolean, default: true },
    approval: { type: String, enum: ["pending", "approved", "rejected"], default: "approved" },
    resetCode: { type: String, select: false }, // hashed code
    resetExpires: Date, // when the code dies
    resetTries: { type: Number, default: 0 }, // wrong-guess counter
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
