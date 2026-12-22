import { z } from "zod";
import { statuses, severities } from "./models.js";
export const field = (max) => z.string().trim().min(1).max(max);
export const credentials = z.strictObject({
  email: z.email().max(254).toLowerCase(),
  password: z
    .string()
    .min(8)
    .refine((v) => Buffer.byteLength(v) <= 72, "Maximum 72 bytes"),
});
export const registration = credentials.extend({ name: field(80) });
export const incident = z.strictObject({
  title: field(150),
  description: field(5000),
  service: field(80),
  severity: z.enum(severities),
});
export const transition = z.strictObject({
  status: z.enum(statuses),
  resolution: field(3000).optional(),
});
export const query = z.strictObject({
  search: field(150).optional(),
  service: field(80).optional(),
  severity: z.enum(severities).optional(),
  status: z.enum(statuses).optional(),
  sort: z.enum(["Newest", "Oldest", "Severity"]).default("Newest"),
  page: z.coerce.number().int().positive().max(1000000).default(1),
});
