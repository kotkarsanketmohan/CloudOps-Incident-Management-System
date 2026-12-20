import mongoose from "mongoose";
import { z } from "zod";
export const stages = [
  "Open",
  "Acknowledged",
  "Investigating",
  "In Progress",
  "Resolved",
  "Closed",
];
export const severity = ["Critical", "High", "Medium", "Low"];
export const roles = ["Admin", "Engineer", "Viewer"];
export const categories = [
  "Infrastructure",
  "Application",
  "Database",
  "Network",
  "Security",
  "Deployment",
  "Performance",
  "Other",
];
export const health = [
  "Operational",
  "Degraded",
  "Partial Outage",
  "Major Outage",
  "Maintenance",
];
const ref = (name, required = false) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: name,
  required,
});
const choice = (values) => ({ type: String, enum: values, required: true });
const required = { type: String, required: true, trim: true };
function model(name, fields) {
  return mongoose.model(
    name,
    new mongoose.Schema(fields, {
      timestamps: true,
      optimisticConcurrency: true,
    }),
  );
}
export const User = model("User", {
  name: required,
  email: { ...required, unique: true },
  hash: { type: String, select: false },
  version: { type: Number, default: 0, select: false },
  active: { type: Boolean, default: true },
  role: choice(roles),
});
export const Service = model("Service", {
  name: { ...required, unique: true },
  owner: ref("User", true),
  description: required,
  category: required,
  environment: required,
  url: String,
  status: choice(health),
  archived: { type: Boolean, default: false },
});
export const Incident = model("Incident", {
  code: { ...required, unique: true },
  title: required,
  description: required,
  severity: choice(severity),
  category: choice(categories),
  status: choice(stages),
  service: ref("Service", true),
  reporter: ref("User", true),
  assignee: ref("User"),
  tags: [String],
  rootCause: String,
  resolution: String,
  acknowledgedAt: Date,
  resolvedAt: Date,
  closedAt: Date,
  deleted: { type: Boolean, default: false },
});
Incident.schema.index({ deleted: 1, status: 1, createdAt: -1 });
Incident.schema.index({ assignee: 1, createdAt: -1 });
export const Comment = model("Comment", {
  incident: ref("Incident", true),
  actor: ref("User", true),
  text: required,
});
export const Log = model("ActivityLog", {
  actor: ref("User", true),
  action: required,
  resource: required,
  target: mongoose.Schema.Types.ObjectId,
  description: required,
  changes: Object,
});
export const Note = model("Notification", {
  recipient: ref("User", true),
  incident: ref("Incident"),
  text: required,
  read: { type: Boolean, default: false },
});
Note.schema.index({ recipient: 1, createdAt: -1 });
const Counter = model("Counter", { _id: String, n: Number });
export async function nextCode() {
  const row = await Counter.findByIdAndUpdate(
    "incident",
    { $inc: { n: 1 } },
    { upsert: true, new: true },
  );
  return "INC-" + String(row.n).padStart(4, "0");
}
export const id = z.string().regex(/^[a-f\d]{24}$/i);
export const line = (n = 120) => z.string().trim().min(1).max(n);
export const issue = z
  .object({
    title: line(),
    description: line(5000),
    severity: z.enum(severity),
    category: z.enum(categories),
    service: id,
    assignee: id.nullable().optional(),
    tags: z.array(line(30)).max(10).optional(),
    rootCause: z.string().trim().max(2000).optional(),
    resolution: z.string().trim().max(2000).optional(),
  })
  .strict();
export const serviceInput = z
  .object({
    name: line(),
    description: line(1000),
    category: line(),
    environment: line(),
    owner: id,
    status: z.enum(health),
    url: z
      .union([
        z.literal(""),
        z
          .string()
          .url()
          .max(300)
          .regex(/^https?:\/\//),
      ])
      .optional(),
  })
  .strict();
export function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
export const open = { $nin: ["Resolved", "Closed"] };
export const view = (q) =>
  q.populate("service", "name").populate("assignee reporter", "name");
export async function audit(actor, action, row, changes = {}) {
  const resource = row.constructor.modelName;
  return Log.create({
    actor: actor._id,
    action,
    resource,
    target: row._id,
    description: [row.code || row.name, action].join(" · "),
    changes,
  });
}
