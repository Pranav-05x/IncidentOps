import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
const { Schema, model } = mongoose;
const required = { type: String, required: true, trim: true };
export const severities = ["Low", "Medium", "High", "Critical"];
export const statuses = ["Open", "In Progress", "Resolved"];
export const User = model(
  "User",
  new Schema(
    {
      name: required,
      email: { ...required, lowercase: true, unique: true },
      passwordHash: { ...required, select: false },
      version: { type: Number, default: 0 },
    },
    { timestamps: true },
  ),
);
const actor = { type: Schema.Types.ObjectId, ref: "User", required: true };
const event = { actor, at: { type: Date, default: Date.now } };
const schema = new Schema(
  {
    owner: actor,
    reference: {
      ...required,
      unique: true,
      default: () => "INC-" + randomUUID().slice(0, 8).toUpperCase(),
    },
    title: required,
    description: required,
    service: required,
    severity: { ...required, enum: severities },
    status: { ...required, enum: statuses, default: "Open" },
    resolvedAt: Date,
    resolution: String,
    notes: [{ ...event, text: required }],
    history: [
      {
        ...event,
        action: required,
        from: String,
        to: String,
        resolution: String,
      },
    ],
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index({ owner: 1, createdAt: -1 });
schema.index({ owner: 1, status: 1, severity: 1 });
export const Incident = model("Incident", schema);
