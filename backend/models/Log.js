import mongoose from "mongoose"; // database library

const logSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // who
    action: { type: String, required: true }, // what was done
    entity: String, // kind of record
    entityId: mongoose.Schema.Types.ObjectId, // which record
    details: String, // readable name
  },
  { timestamps: true } // when
);

export default mongoose.model("Log", logSchema); // create the model