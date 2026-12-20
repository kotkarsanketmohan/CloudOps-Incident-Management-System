import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { User, check, line, roles, id, audit } from "./models.js";
import { secret, production } from "./config.js";
const password = z
  .string()
  .min(10)
  .max(72)
  .regex(/[A-Z]/)
  .regex(/[a-z]/)
  .regex(/\d/)
  .refine((s) => Buffer.byteLength(s) <= 72);
const credentials = z.object({
  email: z.string().trim().email().toLowerCase().max(240),
  password: z.string().max(100),
});
const safe = (u) => ({
  _id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  active: u.active,
});
const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: production,
  path: "/",
};
function session(res, u) {
  res.cookie(
    "session",
    jwt.sign({ sub: u.id, v: u.version }, secret, { expiresIn: "8h" }),
    { ...cookie, maxAge: 28800000 },
  );
  res.ok(safe(u));
}
export const admin = (req, res, next) => {
  check(req.user.role === "Admin", "Administrator required", 403);
  next();
};
export const writer = (req, res, next) => {
  check(req.user.role !== "Viewer", "Read-only account", 403);
  next();
};
// Serialize access changes in this single API process. Recheck the actor
// after waiting so two administrators cannot simultaneously remove each other.
let pendingAccess = Promise.resolve();
function serializeAccess(handler) {
  return (req, res) => {
    const work = pendingAccess.then(async () => {
      check(
        await User.exists({
          _id: req.user.id,
          role: "Admin",
          active: true,
          version: req.user.version,
        }),
        "Administrator access changed",
        403,
      );
      return handler(req, res);
    });
    pendingAccess = work.catch(() => {});
    return work;
  };
}
export function auth(r) {
  r.use(
    ["/auth/login", "/auth/register"],
    rateLimit({
      limit: 20,
      windowMs: 900000,
      skipSuccessfulRequests: true,
      message: { success: false, message: "Try again later" },
    }),
  );
  r.post("/auth/register", async (req, res) => {
    const {
      name,
      email,
      password: p,
    } = credentials
      .extend({ name: line(70), password })
      .strict()
      .parse(req.body);
    const u = await User.create({
      name,
      email,
      role: "Viewer",
      hash: await bcrypt.hash(p, 12),
    });
    session(res.status(201), u);
  });
  r.post("/auth/login", async (req, res) => {
    const { email, password: p } = credentials.strict().parse(req.body);
    const u = await User.findOne({ email, active: true }).select(
      "+hash +version",
    );
    check(u && (await bcrypt.compare(p, u.hash)), "Invalid credentials", 401);
    session(res, u);
  });
  r.use(async (req, res, next) => {
    let token;
    try {
      token = jwt.verify(req.cookies.session, secret);
    } catch {
      check(false, "Please sign in", 401);
    }
    req.user = await User.findOne({
      _id: token.sub,
      active: true,
      version: token.v,
    }).select("+version");
    check(req.user, "Session expired", 401);
    next();
  });
  r.get("/auth/me", (req, res) => res.ok(safe(req.user)));
  r.post("/auth/logout", async (req, res) => {
    await User.updateOne({ _id: req.user.id }, { $inc: { version: 1 } });
    res.clearCookie("session", cookie);
    res.ok(true);
  });
  r.patch("/auth/profile", async (req, res) => {
    req.user.name = line(70).parse(req.body.name);
    res.ok(safe(await req.user.save()));
  });
  r.patch("/auth/change-password", async (req, res) => {
    const u = await User.findById(req.user.id).select("+hash +version");
    check(
      await bcrypt.compare(line(100).parse(req.body.current), u.hash),
      "Incorrect current password",
    );
    u.hash = await bcrypt.hash(password.parse(req.body.password), 12);
    u.version++;
    session(res, await u.save());
  });
  r.get("/users", async (req, res) =>
    res.ok(
      await User.find(req.user.role === "Admin" ? {} : { active: true }).select(
        "name role active" + (req.user.role === "Admin" ? " email" : ""),
      ),
    ),
  );
  r.get("/users/:id", admin, async (req, res) =>
    res.ok(await User.findById(id.parse(req.params.id)).orFail()),
  );
  for (const [path, key, schema] of [
    ["role", "role", z.enum(roles)],
    ["status", "active", z.boolean()],
  ])
    r.patch(
      "/users/:id/" + path,
      admin,
      serializeAccess(async (req, res) => {
        const u = await User.findById(id.parse(req.params.id))
          .select("+version")
          .orFail();
        check(u.id !== req.user.id, "You cannot change your own access");
        const value = schema.parse(req.body[key]);
        const changes = { [key]: [u[key], value] };
        u[key] = value;
        u.version++;
        await u.save();
        await audit(req.user, "Updated " + key, u, changes);
        res.ok(safe(u));
      }),
    );
}
