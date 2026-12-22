import "dotenv/config";
import mongoose from "mongoose";
import { populateDemo } from "./demo.js";
try {
  await mongoose.connect(process.env.MONGODB_URI);
  await populateDemo(process.env.SEED_EMAIL, process.env.SEED_PASSWORD);
  console.log("Created demo account with 12 incidents");
} catch (e) {
  console.error(
    "Seed failed. Check MongoDB and use fresh valid seed credentials.",
    e.name,
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
