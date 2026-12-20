import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { app } from "../src/app.js";
import { User, Log, Note } from "../src/models.js";
import { metrics } from "../src/operations.js";
let db, admin, viewer, eng, service, issue;
const call = (user, method, path, data) =>
  user[method]("/api/v1" + path)
    .set("X-CloudOps", "1")
    .send(data);
const pw = "TestAccount45!";
async function account(role) {
  const agent = request.agent(app);
  const email = role + "@example.org";
  const response = await call(agent, "post", "/auth/register", {
    name: role,
    email,
    password: pw,
  }).expect(201);
  assert.equal(response.body.data.role, "Viewer");
  agent.uid = response.body.data._id;
  await User.updateOne(
    { _id: agent.uid },
    { role: role === "Admin2" ? "Admin" : role },
  );
  return agent;
}
before(async () => {
  db = await MongoMemoryServer.create({
    instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
    binary: { version: "7.0.24" },
  });
  await mongoose.connect(db.getUri());
  admin = await account("Admin");
  eng = await account("Engineer");
  viewer = await account("Viewer");
  const response = await call(admin, "post", "/services", {
    name: "Gateway",
    category: "API",
    environment: "QA",
    description: "Routing",
    status: "Operational",
    owner: admin.uid,
  }).expect(201);
  service = response.body.data._id;
  issue = {
    title: "Timeout",
    description: "Repeated failures",
    category: "Application",
    severity: "Critical",
    service,
    assignee: eng.uid,
  };
});
after(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
test("authentication, invalid password, origin and access", async () => {
  const a = request.agent(app);
  await call(a, "post", "/auth/register", {
    email: "session@example.org",
    name: "Session",
    password: pw,
  }).expect(201);
  await call(a, "post", "/auth/logout").expect(200);
  await call(a, "get", "/incidents").expect(401);
  await call(a, "post", "/auth/login", {
    email: "session@example.org",
    password: "wrong",
  }).expect(401);
  await call(a, "post", "/auth/login", {
    email: "session@example.org",
    password: pw,
  }).expect(200);
  await call(a, "get", "/auth/me").expect(200);
  await call(a, "post", "/auth/logout")
    .set("Origin", "https://invalid.test")
    .expect(403);
  await call(a, "post", "/auth/logout").expect(200);
  await call(a, "get", "/auth/me").expect(401);
});
test("public role injection and self-demotion rejected", async () => {
  await call(viewer, "post", "/auth/register", {
    name: "X",
    email: "x@example.org",
    password: pw,
    role: "Admin",
  }).expect(400);
  await call(admin, "patch", "/users/" + admin.uid + "/role", {
    role: "Viewer",
  }).expect(400);
});
test("validation and permissions", async () => {
  await call(viewer, "post", "/incidents", issue).expect(403);
  await call(eng, "post", "/incidents", { ...issue, title: " " }).expect(400);
  await call(eng, "post", "/incidents", {
    ...issue,
    severity: "urgent",
  }).expect(400);
  await call(viewer, "patch", "/services/" + service, {
    status: "Degraded",
  }).expect(403);
  await call(admin, "patch", "/services/" + service, {
    status: "Degraded",
  }).expect(200);
});
test("concurrent creation produces unique codes", async () => {
  const rows = await Promise.all(
    [1, 2, 3].map(() => call(admin, "post", "/incidents", issue).expect(201)),
  );
  assert.equal(new Set(rows.map((r) => r.body.data.code)).size, 3);
});
test("assignment, timeline, resolution, filtering and soft deletion", async () => {
  const created = await call(admin, "post", "/incidents", {
    ...issue,
    assignee: null,
  }).expect(201);
  const path = "/incidents/" + created.body.data._id;
  await call(admin, "patch", path + "/assign", { assignee: eng.uid }).expect(
    200,
  );
  await call(eng, "patch", path, { title: "Trace issue" }).expect(200);
  await call(eng, "post", path + "/comments", { text: "Triaged" }).expect(201);
  await call(eng, "patch", path + "/status", { status: "Closed" }).expect(400);
  for (const status of ["Acknowledged", "Investigating", "In Progress"])
    await call(eng, "patch", path + "/status", { status }).expect(200);
  await call(eng, "patch", path + "/status", { status: "Resolved" }).expect(
    400,
  );
  await call(eng, "patch", path + "/status", {
    status: "Resolved",
    resolution: "Rolled back",
  }).expect(200);
  const search = await call(
    admin,
    "get",
    "/incidents?q=Trace&status=Resolved",
  ).expect(200);
  assert.equal(search.body.data.total, 1);
  const stats = await call(admin, "get", "/analytics/overview").expect(200);
  assert.equal(stats.body.data.resolved, 1);
  await call(eng, "patch", path + "/status", { status: "Closed" }).expect(200);
  await call(eng, "delete", path).expect(403);
  await call(admin, "delete", path).expect(200);
  await call(admin, "get", path).expect(404);
  assert.ok(
    await Log.exists({
      target: created.body.data._id,
      action: "Deleted incident",
    }),
  );
});
test("only recipient can mark notification read", async () => {
  const n = await Note.create({ recipient: eng.uid, text: "Example" });
  await call(viewer, "patch", "/notifications/" + n.id + "/read").expect(404);
  await call(eng, "patch", "/notifications/" + n.id + "/read").expect(200);
});
test("open records excluded from MTTR", () => {
  const item = { service: { name: "Test" }, createdAt: new Date(0) };
  const m = metrics([item, { ...item, resolvedAt: new Date(7200000) }]);
  assert.equal(m.mttr, 2);
  assert.equal(m.rate, 50);
});
test("simultaneous admin deactivation preserves an active administrator", async () => {
  const second = await account("Admin2");
  const responses = await Promise.all([
    call(admin, "patch", "/users/" + second.uid + "/status", { active: false }),
    call(second, "patch", "/users/" + admin.uid + "/status", { active: false }),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 403]);
  assert.equal(await User.countDocuments({ active: true, role: "Admin" }), 1);
});
