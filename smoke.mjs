import { populateDemo } from "./server/src/demo.js";
import { chromium } from "playwright-core";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import express from "express";
import { resolve } from "node:path";
import { createApp } from "./server/src/app.js";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
process.env.JWT_SECRET = randomUUID();
const apiPort = Number(process.env.SMOKE_API_PORT || 4000);
const uiPort = Number(process.env.SMOKE_UI_PORT || 5173);
process.env.CLIENT_ORIGIN = "http://localhost:" + uiPort;
const dist = resolve("client", process.env.SMOKE_DIST || "dist");
const mongo = await MongoMemoryServer.create();
let browser, server, ui;
try {
  await mongoose.connect(mongo.getUri());
  server = createApp().listen(apiPort, "localhost");
  ui = express()
    .use(express.static(dist))
    .use((req, res) => res.sendFile(resolve(dist, "index.html")))
    .listen(uiPort, "localhost");
  browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-proxy-server", "--disable-gpu"],
  });
  const p = await browser.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => console.error(e.message));
  const click = (text) => p.getByText(text, { exact: true }).first().click();
  const fill = (name, value) => p.locator("[name=" + name + "]").fill(value);
  const wait = (text) => p.getByText(text, { exact: true }).first().waitFor();
  const password = randomUUID();
  async function login() {
    await fill("email", "tester@example.org");
    await fill("password", password);
  }
  p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
  await p.goto(process.env.CLIENT_ORIGIN + "/register", { waitUntil: "commit" });
  await fill("name", "Morgan");
  await login();
  await p.locator("form button").click();
  await wait("Recent incidents");
  await click("Report incident");
  await fill("title", "Timeout");
  await fill("service", "Gateway");
  await fill("description", "Connection reset");
  await click("Create incident");
  await click("Edit");
  await fill("title", "Gateway timeout");
  await click("Save changes");
  await fill("text", "Tracing requests");
  await click("Add note");
  await wait("Tracing requests");
  await click("Start investigation");
  await fill("resolution", "Rollback");
  await click("Resolve incident");
  await wait("Resolution notes");
  await p.getByText("Status updated").waitFor({ state: "hidden" });
  await p.screenshot({ path: "docs/resolution.png", fullPage: true });
  await click("Reopen incident");
  await wait("Start investigation");
  await click("Dashboard");
  await p.locator("td a").first().waitFor();
  console.log(await p.locator("main").innerText());
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(400);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await click("View all →");
  await fill("search", "Gateway");
  await click("Apply");
  await p.getByRole("link", { name: /Gateway timeout/ }).click();
  await click("Delete");
  await click("Cancel");
  await click("Delete");
  await click("Delete permanently");
  await wait("No incidents to display");
  await p.getByRole("button", { name: "Menu" }).click();
  await p.locator("nav").getByText("Profile").click();
  await p.locator("main").getByText("tester@example.org").waitFor();
  await p.getByRole("button", { name: "Menu" }).click();
  await click("Sign out");
  await login();
  await p.locator("form button").click();
  await wait("Recent incidents");
  await populateDemo("demo@example.org", password);
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.locator("aside").getByText("Sign out").click();
  await fill("email", "demo@example.org");
  await fill("password", password);
  await p.locator("form button").click();
  await wait("Recent incidents");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "docs/dashboard.png", fullPage: true });
  await click("View all →");
  await click("Next");
  await wait("12 incidents · Page 2");
  assert.equal(await p.locator("tbody tr").count(), 2);
  await p.selectOption("select[name=severity]", "Critical");
  await click("Apply");
  await wait("2 incidents · Page 1");
  await click("Clear filters");
  await wait("12 incidents · Page 1");
  await p.screenshot({ path: "docs/incidents.png", fullPage: true });
  console.log("Browser smoke passed");
} finally {
  await browser?.close();
  server?.close();
  ui?.close();
  await mongoose.disconnect();
  await mongo.stop();
}
