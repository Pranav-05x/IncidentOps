import jwt from "jsonwebtoken";
import { User, Incident } from "./models.js";
import { ZodError } from "zod";
export function fail(status, message) {
  throw Object.assign(new Error(message), { status, safe: true });
}
export async function authenticate(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(
      req.headers.authorization?.match(/^Bearer (.+)$/)?.[1],
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] },
    );
  } catch {
    fail(401, "Please sign in again");
  }
  req.user = await User.findOne({ _id: payload.sub, version: payload.version });
  if (!req.user) fail(401, "Session expired");
  next();
}
export async function owned(req, res, next, id) {
  if (!/^[a-f\d]{24}$/i.test(id)) fail(400, "Invalid incident ID");
  req.item = await Incident.findOne({ _id: id, owner: req.user._id });
  if (!req.item) fail(404, "Incident not found");
  next();
}
export function errors(err, req, res, next) {
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    return res
      .status(400)
      .json({ error: [issue.path.join("."), issue.message].join(" ").trim() });
  }
  if (err.code === 11000)
    return res
      .status(409)
      .json({
        error: err.keyPattern?.email
          ? "Email already registered"
          : "Duplicate reference. Retry creation.",
      });
  if (err.name === "VersionError" || err.name === "DocumentNotFoundError")
    return res
      .status(409)
      .json({ error: "Incident changed. Refresh and retry." });
  if (err.safe) return res.status(err.status).json({ error: err.message });
  if ([400, 413].includes(err.status))
    return res
      .status(err.status)
      .json({ error: "Invalid or oversized request" });
  console.error(err.name);
  res.status(500).json({ error: "Unexpected server error" });
}
