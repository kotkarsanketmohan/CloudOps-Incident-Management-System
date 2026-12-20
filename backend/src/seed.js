import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { uri, production } from "./config.js";
import {
  User,
  Incident,
  Service,
  Comment,
  Note,
  Log,
  stages,
  severity,
  categories,
  nextCode,
} from "./models.js";
if (production) throw Error("Development only");
await mongoose.connect(uri);
try {
  if (
    (await mongoose.connection.db.listCollections().toArray()).length &&
    (await Promise.all(
      Object.values(mongoose.models).map((m) => m.exists({})),
    ).then((a) => a.some(Boolean)))
  )
    throw Error("Use an empty demo database. Existing records preserved.");
  const hash = await bcrypt.hash("OrbitDemo42!", 12);
  const users = await User.create(
    ["Mira Rao", "Neil Park", "Jo Lee", "Asha Roy", "Kai Chen"].map(
      (name, i) => ({
        name,
        hash,
        email:
          ["admin", "engineer", "viewer", "asha", "kai"][i] + "@cloudops.test",
        role: i === 0 ? "Admin" : i === 2 ? "Viewer" : "Engineer",
      }),
    ),
  );
  const engineers = [users[1], users[3], users[4]];
  const services = await Service.create(
    [
      "API Gateway",
      "Identity",
      "Orders DB",
      "Checkout",
      "Web Console",
      "Job Runner",
    ].map((name, i) => ({
      name,
      owner: engineers[i % 3]._id,
      description: [
        "Routes external requests",
        "User sessions and SSO",
        "Primary order storage",
        "Card authorization",
        "Customer workspace",
        "Processes queued events",
      ][i],
      category: categories[i],
      status: i === 0 ? "Partial Outage" : i === 2 ? "Degraded" : "Operational",
      environment: "Production",
    })),
  );
  const titles = [
    "Gateway returning HTTP 503",
    "Authentication latency spike",
    "Connection pool exhausted",
    "Payment service timeout",
    "Frontend unavailable",
    "Worker memory pressure",
    "Rate limiter misconfiguration",
    "Session refresh failures",
    "Slow replica reads",
    "Delayed payment webhooks",
    "Failed production deployment",
    "Growing retry queue",
    "TLS certificate rotation",
    "Login redirect loop",
    "Backup job delayed",
    "Duplicate payment events",
    "Dashboard assets missing",
    "Job scheduling drift",
    "Upstream request timeout",
    "SSO callback errors",
    "Database CPU saturation",
    "Checkout validation errors",
    "Stale dashboard cache",
    "Export worker crash",
    "Gateway response lag",
    "Expired signing configuration",
    "Read-only failover",
    "Delayed refunds",
    "Blank workspace on mobile",
    "Queue consumer stalled",
  ];
  for (let i = 0; i < titles.length; i++) {
    const n = i < 10 ? i % 4 : 4 + (i % 2);
    const createdAt = new Date(
      Date.now() - 3600000 * (2 + i * 14 + (i % 3) * 6),
    );
    const later = (h) => new Date(+createdAt + h * 3600000);
    const row = await Incident.create({
      code: await nextCode(),
      title: titles[i],
      description:
        titles[i] +
        ". The on-call team received repeated alerts in production. Check recent changes and compare request traces across regions.",
      severity: severity[[0, 1, 1, 2, 3, 2, 1, 2, 3][i % 9]],
      category: categories[i % 6],
      service: services[i % 6]._id,
      status: stages[n],
      reporter: users[0]._id,
      assignee: engineers[i % 3]._id,
      tags: ["production", "demo"],
      createdAt,
      acknowledgedAt: n ? later(0.1) : undefined,
      resolvedAt: n >= 4 ? later(1 + (i % 9)) : undefined,
      closedAt: n === 5 ? later(12) : undefined,
      resolution:
        n >= 4 ? "Rolled back the latest change and verified recovery." : "",
    });
    await Log.create({
      actor: users[0]._id,
      target: row.id,
      resource: "Incident",
      action: "Imported",
      description: row.code + " · Imported demo record · " + row.status,
      createdAt,
    });
    await Comment.create({
      actor: row.assignee,
      incident: row.id,
      text: "Compared the current release with the last stable deployment.",
      createdAt: later(0.5),
    });
    if (i < 4)
      await Note.create({
        recipient: users[0]._id,
        incident: row.id,
        text: row.code + " · " + row.title,
        createdAt,
      });
  }
  console.log("Loaded fictional workspace.");
} finally {
  await mongoose.disconnect();
}
