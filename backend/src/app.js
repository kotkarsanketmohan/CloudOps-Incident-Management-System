import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookie from "cookie-parser";
import morgan from "morgan";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import { origin } from "./config.js";
import { auth } from "./auth.js";
import { incidents } from "./incidents.js";
import { operations } from "./operations.js";
import { check } from "./models.js";
export const app = express(),
  r = express.Router();
app.use(
  helmet(),
  cors({ origin, credentials: true }),
  morgan("tiny"),
  cookie(),
  express.json({ limit: "32kb" }),
);
app.use(
  rateLimit({
    limit: 600,
    windowMs: 60000,
    message: { success: false, message: "Slow down" },
  }),
);
app.use((req, res, next) => {
  res.ok = (data) => res.json({ success: true, message: "OK", data });
  if (!["GET", "HEAD"].includes(req.method)) {
    check(
      !req.headers.origin || req.headers.origin === origin,
      "Invalid origin",
      403,
    );
    check(
      req.get("X-CloudOps") === "1",
      "Required request header missing",
      403,
    );
    req.body ??= {};
  }
  next();
});
app.get(["/health", "/api/v1/health"], (req, res) => {
  check(mongoose.connection.readyState === 1, "Database unavailable", 503);
  res.ok("ready");
});
auth(r);
incidents(r);
operations(r);
app.use("/api/v1", r);
app.use((req, res) =>
  res.status(404).json({ success: false, message: "Not found" }),
);
app.use((err, req, res, _next) => {
  const [status, message] =
    err.name === "ZodError"
      ? [
          400,
          err.issues.map((i) => i.path.join(".") + " " + i.message).join(", "),
        ]
      : err.code === 11000
        ? [409, "Name or email already exists"]
        : err.name === "DocumentNotFoundError"
          ? [404, "Record not found"]
          : err.name === "VersionError"
            ? [409, "Record changed. Refresh and retry"]
            : err.type === "entity.parse.failed"
              ? [400, "Invalid JSON"]
              : err.status
                ? [err.status, err.message]
                : [500, "Unexpected server error"];
  if (status === 500) console.error(err.name);
  res
    .status(status)
    .json({
      success: false,
      message,
      errors: err.issues?.map((i) => i.path) || [],
    });
});
