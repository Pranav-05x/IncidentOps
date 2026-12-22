import mongoose from "mongoose";

export function connectDatabase(uri) {
  // Wait for the journal before acknowledging writes, even on standalone MongoDB.
  return mongoose.connect(uri, { journal: true, serverSelectionTimeoutMS: 8000 });
}
