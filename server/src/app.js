import express from "express";
import cors from "cors";
import helmet from "helmet";
import { auth } from "./auth.js";
import { incidents } from "./incidents.js";
import { stats } from "./services.js";
import { authenticate, errors } from "./middleware.js";
export function createApp() {
  const app = express();
  if (process.env.TRUST_PROXY_HOPS === "1") app.set("trust proxy", 1);
  app.use(
    helmet(),
    cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }),
    express.json({ limit: "64kb" }),
  );
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.get("/api/health", (req, res) => res.json({ data: "ok" }));
  app.use("/api/auth", auth);
  app.use("/api/incidents", authenticate, incidents);
  app.get("/api/dashboard/stats", authenticate, async (req, res) =>
    res.json({ data: await stats(req.user._id) }),
  );
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use(errors);
  return app;
}
