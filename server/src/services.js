import { Incident, severities, statuses } from "./models.js";
import { fail } from "./middleware.js";
export function changeStatus(item, { status, resolution }) {
  const from = item.status;
  if (status !== statuses[(statuses.indexOf(from) + 1) % statuses.length])
    fail(409, "Invalid transition");
  if (status === "Resolved" && !resolution) fail(400, "Add a resolution note");
  if (status !== "Resolved" && resolution)
    fail(400, "Only resolutions accept a resolution note");
  item.status = status;
  item.resolution = resolution;
  item.resolvedAt = resolution ? new Date() : undefined;
  item.history.push({
    actor: item.owner,
    action: "Status changed",
    from,
    to: status,
    resolution,
  });
}
const summary = {
  title: 1,
  service: 1,
  status: 1,
  severity: 1,
  reference: 1,
  createdAt: 1,
};
export async function list(owner, { search, sort, page, ...filters }) {
  const match = { owner, ...filters };
  if (search) {
    const literal = new RegExp(
      search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    match.$or = [{ title: literal }, { reference: literal }];
  }
  const order =
    sort === "Severity"
      ? { rank: -1, createdAt: -1 }
      : { createdAt: sort === "Newest" ? -1 : 1 };
  const [items, total, services] = await Promise.all([
    Incident.aggregate([
      { $match: match },
      { $addFields: { rank: { $indexOfArray: [severities, "$severity"] } } },
      { $sort: { ...order, _id: -1 } },
      { $skip: (page - 1) * 10 },
      { $limit: 10 },
      { $project: summary },
    ]),
    Incident.countDocuments(match),
    Incident.distinct("service", { owner }),
  ]);
  return { items, total, services: services.sort() };
}
export async function stats(owner) {
  const [groups, recent] = await Promise.all([
    Incident.aggregate([
      { $match: { owner } },
      {
        $group: {
          _id: { status: "$status", severity: "$severity" },
          count: { $sum: 1 },
          duration: { $sum: { $subtract: ["$resolvedAt", "$createdAt"] } },
        },
      },
    ]),
    Incident.find({ owner }, summary).sort("-createdAt").limit(5),
  ]);
  const counts = (names) => Object.fromEntries(names.map((name) => [name, 0]));
  const severity = counts(severities),
    status = counts(statuses);
  let total = 0,
    duration = 0;
  for (const group of groups) {
    severity[group._id.severity] += group.count;
    status[group._id.status] += group.count;
    total += group.count;
    duration += group.duration;
  }
  return {
    total,
    status,
    severity,
    averageMs: status.Resolved ? duration / status.Resolved : null,
    recent,
  };
}
