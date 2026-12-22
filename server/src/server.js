import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "./database.js";
import { createApp } from "./app.js";
import { User, Incident } from "./models.js";
const { MONGODB_URI, JWT_SECRET, PORT = 4000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET || JWT_SECRET.length < 32)
  throw Error("Set MONGODB_URI and a JWT_SECRET of at least 32 characters");
try {
  await connectDatabase(MONGODB_URI);
  await Promise.all([User.init(), Incident.init()]);
  const server = createApp().listen(PORT, () =>
    console.log("IncidentOps listening on", PORT),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close(() => mongoose.disconnect()));
} catch {
  console.error(
    "Database startup failed. Check MongoDB settings and connectivity.",
  );
  await mongoose.disconnect();
  process.exitCode = 1;
}
