import { beforeAll, afterAll, it, expect } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import request from "supertest";
import { createApp } from "../src/app.js";
import { Incident } from "../src/models.js";
import { randomUUID } from "node:crypto";
process.env.JWT_SECRET = randomUUID();
const api = request(createApp());
const account = {
  email: "ops@example.org",
  name: "Ops",
  password: randomUUID(),
};
const { email, password } = account;
const fields = {
  title: "Timeout [502]",
  service: "Gateway",
  severity: "Critical",
  description: "Checkout failing",
};
const base = "/api/incidents";
let mongo, token;
const call = (method, path = base, key = token) =>
  api[method](path).auth(key, { type: "bearer" });
async function create() {
  return (await call("post").send(fields).expect(201)).body.data;
}
async function progress(path) {
  return call("patch", path + "/status")
    .send({ status: "In Progress" })
    .expect(200);
}
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  token = (await api.post("/api/auth/register").send(account).expect(201)).body
    .data.token;
}, 300000);
afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
it("registers without returning hashes", async () => {
  const { body } = await api
    .post("/api/auth/register")
    .send({ ...account, email: "new@example.org" })
    .expect(201);
  expect(body.data.user.passwordHash).toBeUndefined();
  expect(body.data.token).toBeTruthy();
});
it("rejects duplicates", async () => {
  await api.post("/api/auth/register").send(account).expect(409);
});
it("logs in and revokes tokens on logout", async () => {
  const { body } = await api
    .post("/api/auth/login")
    .send({ email: "new@example.org", password })
    .expect(200);
  const key = body.data.token;
  await call("get", "/api/auth/me", key).expect(200);
  await call("post", "/api/auth/logout", key).expect(200);
  await call("get", "/api/auth/me", key).expect(401);
});
it("rejects incorrect password", async () => {
  await api
    .post("/api/auth/login")
    .send({ email, password: randomUUID() })
    .expect(401);
});
it("requires authentication", async () => {
  await api.get(base).expect(401);
});
it("creates open incidents", async () => {
  expect(await create()).toMatchObject({
    ...fields,
    status: "Open",
    reference: expect.stringMatching(/^INC-/),
  });
});
it("rejects invalid severity and protected fields", async () => {
  await call("post")
    .send({ ...fields, severity: "Urgent" })
    .expect(400);
  await call("post")
    .send({ ...fields, owner: "other" })
    .expect(400);
});
it("searches literal titles and references with filters", async () => {
  const i = await create();
  const { body } = await call("get")
    .query({
      search: i.reference,
      status: "Open",
      severity: "Critical",
      service: "Gateway",
      sort: "Severity",
    })
    .expect(200);
  expect(body.data.items.map((x) => x._id)).toEqual([i._id]);
  expect(
    (await call("get").query({ search: "[502]" })).body.data.total,
  ).toBeGreaterThan(0);
});
it("checks IDs and pages", async () => {
  await call("get", base + "/bad").expect(400);
  await call("get").query({ page: 0 }).expect(400);
});
it("preserves activity history on unchanged edits", async () => {
  const original = await create();
  const path = base + "/" + original._id;
  const edited = await call("patch", path).send(fields).expect(200);
  const stored = await call("get", path).expect(200);
  expect(stored.body.data.history).toEqual(original.history);
  expect(edited.body.data.history).toEqual(original.history);
  expect(stored.body.data.updatedAt).toBe(original.updatedAt);
});
it("updates and appends notes", async () => {
  const path = base + "/" + (await create())._id;
  await call("patch", path).send({ service: "Auth" }).expect(200);
  await call("post", path + "/notes")
    .send({ text: "Tracing" })
    .expect(201);
  expect((await call("get", path)).body.data).toMatchObject({
    service: "Auth",
    notes: [{ text: "Tracing" }],
  });
});
it("rejects skipping investigation", async () => {
  await call("patch", base + "/" + (await create())._id + "/status")
    .send({ status: "Resolved", resolution: "Fixed" })
    .expect(409);
});
it("requires resolution note", async () => {
  const path = base + "/" + (await create())._id;
  await progress(path);
  await call("patch", path + "/status")
    .send({ status: "Resolved" })
    .expect(400);
  expect((await call("get", path)).body.data.history).toHaveLength(2);
});
it("resolves and reopens retaining history", async () => {
  const path = base + "/" + (await create())._id;
  await progress(path);
  const resolved = await call("patch", path + "/status")
    .send({ status: "Resolved", resolution: "Rollback" })
    .expect(200);
  expect(resolved.body.data.resolvedAt).toBeTruthy();
  const { body } = await call("patch", path + "/status")
    .send({ status: "Open" })
    .expect(200);
  expect(body.data.resolvedAt).toBeUndefined();
  expect(body.data.history[2]).toMatchObject({
    from: "In Progress",
    to: "Resolved",
    actor: body.data.owner,
    resolution: "Rollback",
  });
  expect(body.data.history[3].to).toBe("Open");
});
it("isolates owners", async () => {
  const key = (
    await api
      .post("/api/auth/register")
      .send({ ...account, email: "other@example.org" })
  ).body.data.token;
  const path = base + "/" + (await create())._id;
  for (const method of ["get", "patch", "delete"])
    await call(method, path, key).expect(404);
  expect((await call("get", base, key)).body.data.total).toBe(0);
});
it("deletes", async () => {
  const path = base + "/" + (await create())._id;
  await call("delete", path).expect(200);
  await call("get", path).expect(404);
});
it("calculates owner statistics", async () => {
  const key = (
    await api
      .post("/api/auth/register")
      .send({ ...account, email: "stats@example.org" })
  ).body.data.token;
  const item = (await call("post", base, key).send(fields)).body.data;
  const path = base + "/" + item._id + "/status";
  await call("patch", path, key).send({ status: "In Progress" }).expect(200);
  const result = await call("patch", path, key)
    .send({ status: "Resolved", resolution: "Restored" })
    .expect(200);
  expect(
    (await call("get", "/api/dashboard/stats", key)).body.data,
  ).toMatchObject({
    total: 1,
    severity: { Critical: 1 },
    status: { Resolved: 1 },
    averageMs:
      Date.parse(result.body.data.resolvedAt) - Date.parse(item.createdAt),
  });
});
it("detects concurrent saves", async () => {
  const { _id } = await create();
  const a = await Incident.findById(_id),
    b = await Incident.findById(_id);
  a.title = "First";
  await a.save();
  b.title = "Second";
  await expect(b.save()).rejects.toMatchObject({ name: "VersionError" });
});
