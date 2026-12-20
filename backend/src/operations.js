import { admin } from "./auth.js";
import {
  Incident,
  User,
  Service,
  Note,
  Log,
  open,
  serviceInput,
  check,
  id,
  line,
  audit,
} from "./models.js";
import { dates, search, csv } from "./incidents.js";
export function metrics(rows) {
  const done = rows.filter((i) => i.resolvedAt);
  const hours = (i) => (i.resolvedAt - i.createdAt) / 3600000;
  const mean = (a) =>
    a.length
      ? +(a.reduce((s, i) => s + hours(i), 0) / a.length).toFixed(1)
      : null;
  const group = (fn) =>
    Object.entries(Object.groupBy(rows, fn)).map(([name, list]) => ({
      name,
      value: list.length,
      hours: mean(list.filter((i) => i.resolvedAt)),
      active: list.filter((i) => !i.resolvedAt).length,
    }));
  return {
    total: rows.length,
    resolved: done.length,
    active: rows.length - done.length,
    critical: rows.filter((i) => !i.resolvedAt && i.severity === "Critical")
      .length,
    inProgress: rows.filter((i) => i.status === "In Progress").length,
    mttr: mean(done),
    rate: rows.length ? Math.round((100 * done.length) / rows.length) : 0,
    severity: group((i) => i.severity),
    status: group((i) => i.status),
    services: group((i) => i.service.name),
    workload: group((i) => i.assignee?.name || "Unassigned"),
    trends: group((i) => i.createdAt.toISOString().slice(0, 10)).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
  };
}
export function operations(r) {
  r.get("/analytics/:key", async (req, res) => {
    const rows = await Incident.find({ deleted: false, ...dates(req.query) })
      .populate("service assignee", "name")
      .lean();
    const m = metrics(rows);
    m.serviceCount = await Service.countDocuments({ archived: false });
    const key = req.params.key;
    if (key === "export")
      return csv(res, [
        ["Metric", "Group", "Value"],
        ...Object.entries(m).flatMap(([k, v]) =>
          Array.isArray(v) ? v.map((g) => [k, g.name, g.value]) : [[k, "", v]],
        ),
      ]);
    check(
      [
        "overview",
        "severity",
        "status",
        "services",
        "trends",
        "workload",
      ].includes(key),
      "Unknown metric",
      404,
    );
    res.ok(key === "overview" ? m : m[key]);
  });
  r.get("/services", async (req, res) => {
    const counts = await Incident.aggregate([
      { $match: { deleted: false, status: open } },
      { $group: { _id: "$service", count: { $sum: 1 } } },
    ]);
    res.ok(
      (
        await Service.find({ archived: false })
          .populate("owner", "name")
          .sort("name")
          .lean()
      ).map((s) => ({
        ...s,
        count: counts.find((c) => c._id.equals(s._id))?.count || 0,
      })),
    );
  });
  r.get("/services/:id", async (req, res) =>
    res.ok(
      await Service.findById(id.parse(req.params.id))
        .populate("owner", "name")
        .orFail(),
    ),
  );
  r.post("/services", admin, async (req, res) => {
    const data = serviceInput.parse(req.body);
    check(
      await User.exists({ _id: data.owner, active: true }),
      "Invalid owner",
    );
    const row = await Service.create(data);
    await audit(req.user, "Created service", row);
    res.status(201).ok(row);
  });
  r.patch("/services/:id", admin, async (req, res) => {
    const row = await Service.findOne({
      _id: id.parse(req.params.id),
      archived: false,
    }).orFail();
    const data = serviceInput.partial().parse(req.body);
    if (data.owner)
      check(
        await User.exists({ _id: data.owner, active: true }),
        "Invalid owner",
      );
    const old = row.status;
    row.set(data);
    await row.save();
    await audit(req.user, "Updated service", row, {
      status: [old, row.status],
    });
    res.ok(row);
  });
  r.delete("/services/:id", admin, async (req, res) => {
    const row = await Service.findById(id.parse(req.params.id)).orFail();
    check(
      !(await Incident.exists({
        service: row.id,
        deleted: false,
        status: open,
      })),
      "Resolve related incidents first",
      409,
    );
    row.archived = true;
    await row.save();
    await audit(req.user, "Archived service", row);
    res.ok(true);
  });
  r.get("/activity", async (req, res) =>
    res.ok(
      await Log.find(req.user.role === "Admin" ? {} : { resource: "Incident" })
        .populate("actor", "name")
        .sort("-createdAt")
        .limit(150),
    ),
  );
  r.get("/notifications", async (req, res) =>
    res.ok(await Note.find({ recipient: req.user.id }).sort("-createdAt")),
  );
  r.patch("/notifications/read-all", async (req, res) =>
    res.ok(await Note.updateMany({ recipient: req.user.id }, { read: true })),
  );
  r.patch("/notifications/:id/read", async (req, res) =>
    res.ok(
      await Note.findOneAndUpdate(
        { _id: id.parse(req.params.id), recipient: req.user.id },
        { read: true },
        { new: true },
      ).orFail(),
    ),
  );
  r.get("/search", async (req, res) => {
    const q = line().parse(req.query.q),
      pattern = search(q);
    const names = { name: pattern.$or[0].title };
    res.ok({
      incidents: await Incident.find({ deleted: false, ...pattern })
        .select("title code")
        .limit(6),
      services: await Service.find({ ...names, archived: false }).limit(5),
      team:
        req.user.role === "Admin"
          ? await User.find(names).select("name").limit(4)
          : [],
    });
  });
}
