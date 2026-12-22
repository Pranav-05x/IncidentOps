import { MongoMemoryServer } from "mongodb-memory-server-core";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app.js";
import { connectDatabase } from "../src/database.js";
import { it } from "vitest";
it("retains the account, incident and transition across a MongoDB restart", async () => {
  process.env.JWT_SECRET = randomUUID();
  const db = await MongoMemoryServer.create({
    instance: { storageEngine: "wiredTiger" },
  });
  const credentials = { email: "restart@example.org", password: randomUUID() };
  try {
    await connectDatabase(db.getUri("restart"));
    const api = request(createApp());
    const registered = await api
      .post("/api/auth/register")
      .send({ ...credentials, name: "Restart" })
      .expect(201);
    const auth = "Bearer " + registered.body.data.token;
    const created = await api
      .post("/api/incidents")
      .set("Authorization", auth)
      .send({
        title: "Test restart",
        description: "Persistence",
        service: "API",
        severity: "High",
      })
      .expect(201);
    const path = "/api/incidents/" + created.body.data._id;
    await api
      .patch(path + "/status")
      .set("Authorization", auth)
      .send({ status: "In Progress" })
      .expect(200);
    await mongoose.disconnect();
    await db.stop({ doCleanup: false });
    await db.start();
    await connectDatabase(db.getUri("restart"));
    const fresh = request(createApp());
    const user = await fresh
      .post("/api/auth/login")
      .send(credentials)
      .expect(200);
    const result = await fresh
      .get(path)
      .set("Authorization", "Bearer " + user.body.data.token)
      .expect(200);
    assert.equal(result.body.data.status, "In Progress");
    assert.equal(result.body.data.history.length, 2);
  } finally {
    await mongoose.disconnect();
    await db.stop();
  }
}, 300000);
