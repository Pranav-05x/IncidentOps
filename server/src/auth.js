import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "./models.js";
import { credentials, registration } from "./validation.js";
import { authenticate, fail } from "./middleware.js";
export const auth = Router();
const limit = rateLimit({
  windowMs: 900000,
  limit: 30,
  message: { error: "Too many attempts. Retry in 15 minutes." },
});
function profile({ name, email, _id, createdAt }) {
  return { name, email, _id, createdAt };
}
function session(user) {
  return {
    user: profile(user),
    token: jwt.sign({ version: user.version }, process.env.JWT_SECRET, {
      subject: user.id,
      expiresIn: "8h",
    }),
  };
}
auth.post("/register", limit, async (req, res) => {
  const { name, email, password } = registration.parse(req.body);
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
  });
  res.status(201).json({ data: session(user) });
});
auth.post("/login", limit, async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    fail(401, "Incorrect email or password");
  res.json({ data: session(user) });
});
auth.get("/me", authenticate, (req, res) =>
  res.json({ data: profile(req.user) }),
);
auth.post("/logout", authenticate, async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $inc: { version: 1 } });
  res.json({ data: null });
});
