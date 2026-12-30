import Log from "../models/Log.js"; // the model

export async function logActivity(user, action, entity, entityId, details) {
  try {
    await Log.create({ user, action, entity, entityId, details }); // save one line
  } catch (error) {
    console.error("Log failed:", error.message); // never break the real action
  }
}