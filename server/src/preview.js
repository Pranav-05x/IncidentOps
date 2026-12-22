import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { populateDemo } from "./demo.js";
import { createApp } from "./app.js";
process.env.JWT_SECRET = randomUUID();
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
const password = randomUUID();
await populateDemo("demo@example.org", password);
const server = createApp().listen(4000, "localhost", () =>
  console.log(
    "Temporary local demo · demo@example.org · session password",
    password,
  ),
);
async function stop() {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
