import axios from "axios";
import { useQuery, QueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { X, Sun, Moon, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
export const stages = [
  "Open",
  "Acknowledged",
  "Investigating",
  "In Progress",
  "Resolved",
  "Closed",
];
export const severity = ["Critical", "High", "Medium", "Low"];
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
export const User = createContext(null);
export const useMe = () => useContext(User);
export const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 10000 } },
});
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1",
  withCredentials: true,
  headers: { "X-CloudOps": "1" },
  timeout: 15000,
});
api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401 && e.config.url !== "/auth/login")
      client.setQueryData(["/auth/me"], null);
    return Promise.reject(e);
  },
);
export function useData(url, options = {}) {
  return useQuery({
    queryKey: [url],
    queryFn: async () => (await api.get(url)).data.data,
    ...options,
  });
}
export const message = (e) => e.response?.data?.message || e.message;
export async function save(path, data = {}, method = "post", after) {
  try {
    const result = (await api.request({ url: path, data, method })).data.data;
    if (path.startsWith("/auth/")) {
      if (
        path.endsWith("login") ||
        path.endsWith("logout") ||
        path.endsWith("register")
      )
        client.removeQueries({
          predicate: (q) => q.queryKey[0] !== "/auth/me",
        });
      client.setQueryData(
        ["/auth/me"],
        path.endsWith("logout") ? null : result,
      );
    } else client.invalidateQueries();
    toast.success(method === "delete" ? "Removed" : "Saved");
    after?.(result);
    return result;
  } catch (e) {
    toast.error(message(e));
    return null;
  }
}
export async function download(path) {
  try {
    const r = await api.get(path, { responseType: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(r.data);
    a.download = "cloudops.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch {
    toast.error("Export failed");
  }
}
export function Wait({ query }) {
  return query.isError ? (
    <div role="alert" className="panel">
      {message(query.error)}{" "}
      <button onClick={() => query.refetch()}>Retry</button>
    </div>
  ) : (
    <div className="skeleton" aria-label="Loading" />
  );
}
export function Brand() {
  return (
    <Link to="/" className="brand">
      <img width="32" src="/logo.svg" alt="" />
      CloudOps
    </Link>
  );
}
export function Theme() {
  const [light, set] = useState(
    document.documentElement.dataset.theme === "light",
  );
  return (
    <button
      className="icon"
      aria-label="Toggle theme"
      onClick={() => {
        localStorage.theme = document.documentElement.dataset.theme = light
          ? "dark"
          : "light";
        set(!light);
      }}
    >
      {light ? <Moon /> : <Sun />}
    </button>
  );
}
export function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="panel"
      >
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </motion.div>
    </dialog>
  );
}
export function Field({
  label,
  name,
  options,
  area,
  required = true,
  type = "text",
  ...props
}) {
  const [show, set] = useState(false);
  const attrs = { name, required, ...props };
  return (
    <label>
      {label}
      <div className="relative">
        {options ? (
          <select {...attrs}>
            <option value="">{required ? "Choose…" : "None"}</option>
            {options.map((o) => (
              <option key={o._id || o} value={o._id || o}>
                {o.name || o}
              </option>
            ))}
          </select>
        ) : area ? (
          <textarea rows="3" {...attrs} />
        ) : (
          <input type={show ? "text" : type} {...attrs} />
        )}
        {type === "password" && (
          <button
            type="button"
            className="eye"
            aria-label="Toggle password"
            onClick={() => set(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </label>
  );
}
export function Form({ submit, children, action = "Save" }) {
  const [busy, set] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        set(true);
        try {
          await submit(Object.fromEntries(new FormData(e.currentTarget)));
        } finally {
          set(false);
        }
      }}
    >
      {children}
      <button disabled={busy} className="primary">
        {busy ? "Saving…" : action}
      </button>
    </form>
  );
}
export function Badge({ value }) {
  return (
    <span
      className="badge"
      data-color={
        ["Critical", "Major Outage"].includes(value)
          ? "red"
          : ["High", "Partial Outage", "Degraded"].includes(value)
            ? "orange"
            : ["Operational", "Resolved", "Closed", "Low"].includes(value)
              ? "green"
              : "blue"
      }
    >
      {value}
    </span>
  );
}
export const ago = (date) =>
  formatDistanceToNow(new Date(date), { addSuffix: true });
export function Feed({ logs }) {
  return (
    <div>
      {logs?.length ? (
        logs.map((l) => (
          <div className="event" key={l._id}>
            <b>{l.actor?.name}</b> <small>{ago(l.createdAt)}</small>
            <p>{l.description || l.text}</p>
          </div>
        ))
      ) : (
        <p>No updates yet.</p>
      )}
    </div>
  );
}
export function Head({ title, sub, children }) {
  return (
    <div className="row head">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}

export function Protected({ children }) {
  return useMe() ? children : <Navigate to="/login" replace />;
}
