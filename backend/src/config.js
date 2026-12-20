import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
dotenv.config({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
  quiet: true,
});
export const production = process.env.NODE_ENV === "production";
export const origin = process.env.CLIENT_URL || "http://localhost:5173";
export const uri =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/cloudops";
if (
  production &&
  (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32 ||
    !origin.startsWith("https://"))
)
  throw Error("Configure HTTPS CLIENT_URL and a strong JWT_SECRET");
export const secret = process.env.JWT_SECRET || randomBytes(48).toString("hex");
