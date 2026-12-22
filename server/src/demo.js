import bcrypt from "bcrypt";
import { Incident, User } from "./models.js";
import { registration } from "./validation.js";
import { changeStatus } from "./services.js";
const examples = [
  ["Gateway", "Elevated checkout latency", "High"],
  ["Billing", "Duplicate invoice webhook deliveries", "Medium"],
  ["Identity", "Token refresh timeouts", "Critical"],
  ["Search", "Index refresh delayed", "Low"],
  ["Storage", "Read replica lag", "High"],
  ["Deployments", "Release stalled during health checks", "Medium"],
  ["Identity", "SSO callback rejected", "High"],
  ["Billing", "Reconciliation job delayed", "Low"],
  ["Gateway", "Intermittent 502 responses", "Critical"],
  ["Search", "Catalog queries timing out", "Medium"],
  ["Storage", "Backup retention alert", "Low"],
  ["Deployments", "Container image pull failed", "Medium"],
];
export async function populateDemo(email, password) {
  const values = registration.parse({ name: "Demo Operator", email, password });
  const user = await User.create({
    name: values.name,
    email: values.email,
    passwordHash: await bcrypt.hash(password, 12),
  });
  for (const [index, [service, title, severity]] of examples.entries()) {
    const createdAt = new Date(Date.now() - (index + 1) * 3600000);
    const item = new Incident({
      title,
      service,
      severity,
      description:
        title +
        " detected by production monitoring. Review recent changes and verify service health.",
      owner: user._id,
      createdAt,
      history: [
        {
          actor: user._id,
          action: "Incident reported",
          to: "Open",
          at: createdAt,
        },
      ],
    });
    if (index % 3) changeStatus(item, { status: "In Progress" });
    if (index % 3 === 2)
      changeStatus(item, {
        status: "Resolved",
        resolution:
          "Rolled back the latest release and verified recovery with synthetic checks.",
      });
    await item.save();
  }
}
