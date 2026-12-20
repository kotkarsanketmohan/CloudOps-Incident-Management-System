import { Component, lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  LayoutDashboard,
  TriangleAlert,
  UserCheck,
  Server,
  ChartColumn,
  Users,
  History as Clock,
  Bell,
  Settings as Gear,
  PanelLeft,
  Search,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import {
  Protected,
  client,
  User,
  useMe,
  useData,
  Wait,
  Theme,
  Brand,
  Modal,
  save,
} from "./ui";
import { Landing, Login } from "./Public";
import { Incidents, Detail } from "./Incidents";
const Dashboard = lazy(() =>
  import("./Dashboard").then((m) => ({ default: m.Dashboard })),
);
import { Services, Team, History, Settings } from "./Workspace";
import "./styles.css";
document.documentElement.dataset.theme = localStorage.theme || "dark";
const pages = [
  ["overview", "Overview", LayoutDashboard, <Dashboard />],
  ["incidents", "Incidents", TriangleAlert, <Incidents />],
  ["mine", "My incidents", UserCheck, <Incidents mine />],
  ["services", "Services", Server, <Services />],
  ["analytics", "Analytics", ChartColumn, <Dashboard analytics />],
  ["team", "Team", Users, <Team />],
  ["activity", "Activity logs", Clock, <History />],
  ["notifications", "Notifications", Bell, <History notes />],
  ["settings", "Settings", Gear, <Settings />],
];
function Finder({ close }) {
  const [term, set] = useState(""),
    [debounced, update] = useState(""),
    [index, choose] = useState(0),
    nav = useNavigate();
  useEffect(() => {
    const timer = setTimeout(() => {
      update(term.trim());
      choose(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [term]);
  const q = useData("/search?q=" + encodeURIComponent(debounced), {
    enabled: !!debounced,
  });
  const results = q.data
    ? Object.entries(q.data).flatMap(([k, rows]) =>
        rows.map((r) => ({
          text: k + " · " + (r.name || r.code + " " + r.title),
          to:
            k === "incidents"
              ? "/incidents/" + r._id
              : k === "team"
                ? "/team?q=" + encodeURIComponent(r.name)
                : "/services?id=" + r._id,
        })),
      )
    : [];
  return (
    <Modal title="Search workspace" close={close}>
      <input
        autoFocus
        placeholder="Search incidents, services or team"
        maxLength="120"
        value={term}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (!results.length) return;
          if (e.key === "ArrowDown") choose((index + 1) % results.length);
          if (e.key === "ArrowUp")
            choose((index + results.length - 1) % results.length);
          if (e.key === "Enter" && results[index]) {
            nav(results[index].to);
            close();
          }
        }}
      />
      {debounced &&
        (!q.data ? (
          <Wait query={q} />
        ) : results.length ? (
          results.map((r, i) => (
            <Link
              key={r.to + i}
              className={"block p-3 " + (index === i ? "active" : "")}
              onClick={close}
              to={r.to}
            >
              {r.text}
            </Link>
          ))
        ) : (
          <p>No matches</p>
        ))}
    </Modal>
  );
}
function Shell() {
  const me = useMe(),
    loc = useLocation(),
    [drawer, open] = useState(false),
    [small, collapse] = useState(false),
    [find, search] = useState(false),
    [panel, toggle] = useState(false);
  const notes = useData("/notifications", { refetchInterval: 30000 }),
    unread = notes.data?.filter((n) => !n.read) || [];
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        search(true);
      }
      if (e.key === "Escape") {
        open(false);
        toggle(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    open(false);
    toggle(false);
    window.scrollTo(0, 0);
  }, [loc]);
  const visible = pages.filter(
    ([k]) =>
      (k !== "team" || me.role === "Admin") &&
      (k !== "mine" || me.role === "Engineer"),
  );
  return (
    <div
      className={"shell " + (small ? "mini " : "") + (drawer ? "opened" : "")}
    >
      {drawer && <div className="shade" onClick={() => open(false)} />}
      <aside className="sidebar">
        <div className="row">
          <Brand />
          <button
            className="mobile"
            aria-label="Close menu"
            onClick={() => open(false)}
          >
            <X />
          </button>
        </div>
        <small>WORKSPACE</small>
        {visible.map(([path, label, Icon]) => (
          <NavLink title={label} key={path} to={"/" + path}>
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          className="mt-auto"
          title="Sign out"
          onClick={() => save("/auth/logout")}
        >
          <LogOut />
          <span>Sign out</span>
        </button>
      </aside>
      <div className="workspace">
        <header className="row">
          <div className="actions">
            <button
              className="mobile"
              aria-label="Open menu"
              onClick={() => open(true)}
            >
              <Menu />
            </button>
            <button
              className="desktop icon"
              aria-label="Toggle sidebar"
              onClick={() => collapse(!small)}
            >
              <PanelLeft />
            </button>
            <span className="desktop">
              Workspace /{" "}
              {pages.find(([p]) => loc.pathname.startsWith("/" + p))?.[1]}
            </span>
          </div>
          <div className="actions">
            <button aria-label="Search" onClick={() => search(true)}>
              <Search />
              <span className="desktop">Search &nbsp; Ctrl K</span>
            </button>
            <Theme />
            <button
              className="icon relative"
              aria-label="Notifications"
              onClick={() => toggle(!panel)}
            >
              <Bell />
              {!!unread.length && <sup>{unread.length}</sup>}
            </button>
            <details className="profile">
              <summary>{me.name.slice(0, 1).toUpperCase()}</summary>
              <div className="popover panel flow">
                <b>
                  {me.name} · {me.role}
                </b>
                <Link
                  to="/settings"
                  onClick={(e) => (e.target.closest("details").open = false)}
                >
                  Profile settings
                </Link>
                <button onClick={() => save("/auth/logout")}>Sign out</button>
              </div>
            </details>
          </div>
          <AnimatePresence>
            {panel && (
              <motion.div
                className="popover panel flow"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <b>{unread.length} unread</b>
                {unread.slice(0, 4).map((n) => (
                  <Link
                    key={n._id}
                    to={"/incidents/" + n.incident}
                    onClick={() =>
                      save("/notifications/" + n._id + "/read", {}, "patch")
                    }
                  >
                    {n.text}
                  </Link>
                ))}
                <Link to="/notifications">View all →</Link>
              </motion.div>
            )}
          </AnimatePresence>
        </header>
        <motion.main
          key={loc.pathname}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Routes>
            {visible.map(([k, , , page]) => (
              <Route key={k} path={"/" + k} element={page} />
            ))}
            <Route path="/incidents/:id" element={<Detail />} />
            <Route path="*" element={<Navigate to="/overview" replace />} />
          </Routes>
        </motion.main>
      </div>
      {find && <Finder close={() => search(false)} />}
    </div>
  );
}
function App() {
  const me = useData("/auth/me");
  if (me.isPending) return <Wait query={me} />;
  if (me.isError && me.error.response?.status !== 401)
    return (
      <div className="login">
        <Wait query={me} />
      </div>
    );
  return (
    <User.Provider value={me.data}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Login registering />} />
        <Route
          path="*"
          element={
            <Protected>
              <Shell />
            </Protected>
          }
        />
      </Routes>
    </User.Provider>
  );
}
class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="panel">
        View unavailable.{" "}
        <button onClick={() => location.reload()}>Reload</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")).render(
  <Boundary>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <MotionConfig reducedMotion="user">
          <Suspense fallback={<div className="skeleton" />}>
            <App />
          </Suspense>
          <Toaster richColors />
        </MotionConfig>
      </BrowserRouter>
    </QueryClientProvider>
  </Boundary>,
);
