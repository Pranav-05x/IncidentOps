import { Router } from "express";
import { z } from "zod";
import { Incident } from "./models.js";
import { owned } from "./middleware.js";
import { incident, transition, field, query } from "./validation.js";
import { list, changeStatus } from "./services.js";
export const incidents = Router();
incidents.param("id", owned);
incidents.get("/", async (req, res) =>
  res.json({ data: await list(req.user._id, query.parse(req.query)) }),
);
incidents.post("/", async (req, res) => {
  const owner = req.user._id;
  const data = await Incident.create({
    ...incident.parse(req.body),
    owner,
    history: [{ actor: owner, action: "Incident reported", to: "Open" }],
  });
  res.status(201).json({ data });
});
incidents.get("/:id", (req, res) => res.json({ data: req.item }));
incidents.patch("/:id", async ({ item, body }, res) => {
  item.set(
    incident
      .partial()
      .refine((value) => Object.keys(value).length > 0)
      .parse(body),
  );
  if (!item.isModified()) {
    return res.json({ data: item });
  }
  item.history.push({ actor: item.owner, action: "Details updated" });
  res.json({ data: await item.save() });
});
incidents.patch("/:id/status", async ({ item, body }, res) => {
  changeStatus(item, transition.parse(body));
  res.json({ data: await item.save() });
});
incidents.post("/:id/notes", async ({ item, body }, res) => {
  const { text } = z.strictObject({ text: field(3000) }).parse(body);
  item.notes.push({ actor: item.owner, text });
  item.history.push({ actor: item.owner, action: "Investigation note added" });
  res.status(201).json({ data: await item.save() });
});
incidents.delete("/:id", async ({ item }, res) => {
  await Incident.deleteOne({ _id: item.id, owner: item.owner });
  res.json({ data: null });
});
