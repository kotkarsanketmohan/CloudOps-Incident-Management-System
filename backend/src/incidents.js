import { z } from "zod";
import {
  Incident,
  Service,
  Note,
  User,
  Comment,
  Log,
  check,
  view,
  nextCode,
  issue,
  stages,
  severity,
  categories,
  id,
  line,
  audit,
} from "./models.js";
import { admin, writer } from "./auth.js";
export function search(q) {
  const pattern = new RegExp(
    line(120)
      .parse(q)
      .replace(/[^a-z0-9 ]/gi, "\\$&"),
    "i",
  );
  return { $or: [{ title: pattern }, { code: pattern }] };
}
export function dates({ days, from, to }) {
  if (from || to) {
    const start = z.coerce.date().parse(from),
      end = z.coerce.date().parse(to);
    check(end >= start, "Invalid date range");
    return { createdAt: { $gte: start, $lt: new Date(+end + 86400000) } };
  }
  return days
    ? {
        createdAt: {
          $gte: new Date(
            Date.now() -
              z.coerce.number().int().min(1).max(3650).parse(days) * 86400000,
          ),
        },
      }
    : {};
}
export function csv(res, rows) {
  const escape = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^([\s]*[=+@-]|[\t\r])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  res
    .attachment("cloudops.csv")
    .type("text/csv")
    .send(rows.map((r) => r.map(escape).join(",")).join("\r\n"));
}
async function notify(row, actor, action) {
  const recipients = new Set(
    [row.assignee, row.reporter].filter(Boolean).map(String),
  );
  if (row.severity === "Critical")
    for (const user of await User.find({ role: "Admin", active: true }))
      recipients.add(user.id);
  recipients.delete(actor.id);
  await Note.insertMany(
    [...recipients].map((recipient) => ({
      recipient,
      incident: row.id,
      text: row.code + " · " + actor.name + " · " + action,
    })),
  );
}
async function validate(data) {
  if (data.service)
    check(
      await Service.exists({ _id: data.service, archived: false }),
      "Choose an active service",
    );
  if (data.assignee)
    check(
      await User.exists({ _id: data.assignee, role: "Engineer", active: true }),
      "Choose an active engineer",
    );
}
export function incidents(r) {
  r.get(["/incidents", "/incidents/export"], async (req, res) => {
    const q = req.query,
      filter = { deleted: false, ...dates(q), ...(q.q ? search(q.q) : {}) };
    for (const [k, s] of Object.entries({
      severity: z.enum(severity),
      status: z.enum(stages),
      category: z.enum(categories),
      service: id,
      assignee: id,
    }))
      if (q[k]) filter[k] = s.parse(q[k]);
    const page = z.coerce
      .number()
      .int()
      .positive()
      .max(100000)
      .parse(q.page || 1);
    const limit = z.coerce
      .number()
      .int()
      .positive()
      .max(100)
      .parse(q.limit || 12);
    const sort = z
      .enum(["-createdAt", "createdAt", "title", "-updatedAt"])
      .parse(q.sort || "-createdAt");
    const query = view(Incident.find(filter).sort(sort + " _id"));
    if (req.path.endsWith("/export"))
      return csv(res, [
        ["ID", "Title", "Severity", "Status", "Service", "Assignee", "Created"],
        ...(await query).map((i) => [
          i.code,
          i.title,
          i.severity,
          i.status,
          i.service.name,
          i.assignee?.name,
          i.createdAt.toISOString(),
        ]),
      ]);
    res.ok({
      items: await query.skip((page - 1) * limit).limit(limit),
      total: await Incident.countDocuments(filter),
      page,
      limit,
    });
  });
  r.post("/incidents", writer, async (req, res) => {
    const data = issue.parse(req.body);
    await validate(data);
    const row = await Incident.create({
      ...data,
      code: await nextCode(),
      reporter: req.user.id,
      status: "Open",
    });
    await audit(req.user, "Created incident", row);
    await notify(
      row,
      req.user,
      "Created " +
        row.severity +
        " incident" +
        (row.assignee ? " and assigned engineer" : ""),
    );
    res.status(201).ok(row);
  });
  r.use("/incidents/:id", async (req, res, next) => {
    req.row = await Incident.findOne({
      _id: id.parse(req.params.id),
      deleted: false,
    }).orFail();
    next();
  });
  r.get("/incidents/:id", async (req, res) =>
    res.ok(await view(Incident.findById(req.row.id))),
  );
  r.get("/incidents/:id/timeline", async (req, res) =>
    res.ok(
      await Log.find({ target: req.row.id })
        .populate("actor", "name")
        .sort("-createdAt"),
    ),
  );
  r.get("/incidents/:id/comments", async (req, res) =>
    res.ok(
      await Comment.find({ incident: req.row.id })
        .populate("actor", "name")
        .sort("-createdAt"),
    ),
  );
  r.post("/incidents/:id/comments", writer, async (req, res) => {
    const comment = await Comment.create({
      text: line(2000).parse(req.body.text),
      incident: req.row.id,
      actor: req.user.id,
    });
    await audit(req.user, "Added comment", req.row);
    await notify(req.row, req.user, "Added a comment");
    res.status(201).ok(comment);
  });
  r.delete("/incidents/:id", admin, async (req, res) => {
    req.row.deleted = true;
    await req.row.save();
    await audit(req.user, "Deleted incident", req.row);
    await Note.deleteMany({ incident: req.row.id });
    res.ok(true);
  });
  r.patch(
    ["/incidents/:id", "/incidents/:id/status", "/incidents/:id/assign"],
    writer,
    async (req, res) => {
      const row = req.row,
        isAdmin = req.user.role === "Admin",
        assigned = String(row.assignee) === req.user.id;
      let data, action;
      if (req.path.endsWith("/assign")) {
        data = issue.pick({ assignee: true }).required().parse(req.body);
        check(
          isAdmin || (!row.assignee && data.assignee === req.user.id),
          "Only admins can reassign",
          403,
        );
        action = "Changed assignment";
      } else {
        check(
          isAdmin ||
            assigned ||
            (!row.assignee && String(row.reporter) === req.user.id),
          "Only the assigned engineer or admin can update this incident",
          403,
        );
        if (req.path.endsWith("/status")) {
          data = z
            .object({
              status: z.enum(stages),
              resolution: z.string().trim().max(2000).optional(),
            })
            .strict()
            .parse(req.body);
          check(
            stages.indexOf(data.status) === stages.indexOf(row.status) + 1,
            "Advance one stage at a time",
          );
          if (data.status === "Acknowledged") data.acknowledgedAt = new Date();
          if (data.status === "Resolved") {
            check(
              isAdmin || assigned,
              "Claim the incident before resolving",
              403,
            );
            check(
              data.resolution || row.resolution,
              "Enter a resolution first",
            );
            data.resolvedAt = new Date();
          }
          if (data.status === "Closed") data.closedAt = new Date();
          action = "Moved to " + data.status;
        } else {
          data = issue.omit({ assignee: true }).partial().parse(req.body);
          check(
            !row.resolvedAt || data.resolution !== "",
            "Resolution required",
          );
          action = "Updated " + Object.keys(data).join(", ");
        }
      }
      await validate(data);
      const changes = Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, [row[k], v]]),
      );
      row.set(data);
      await row.save();
      await audit(req.user, action, row, changes);
      await notify(row, req.user, action);
      res.ok(row);
    },
  );
}
