import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Activity,
  Network,
  ChartNoAxesCombined,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Brand, Theme, save, useMe } from "./ui";
function Stack() {
  return (
    <div className="stack" aria-hidden="true">
      <svg viewBox="0 0 560 480">
        <defs>
          <linearGradient id="side">
            <stop stopColor="#223ab1" />
            <stop offset=".49" stopColor="#5d83ff" />
            <stop offset=".51" stopColor="#2546df" />
            <stop offset="1" stopColor="#102365" />
          </linearGradient>
          <linearGradient id="top" x2="1" y2="1">
            <stop stopColor="#90cfff" />
            <stop offset=".5" stopColor="#486fff" />
            <stop offset="1" stopColor="#162b8e" />
          </linearGradient>
        </defs>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <ellipse
              cx="280"
              cy="298"
              rx={178 + i * 42}
              ry={90 + i * 25}
              fill="none"
              stroke="#638aff"
              strokeOpacity=".38"
              strokeDasharray={i === 1 ? "4 6" : "none"}
            />
            <circle r="5" fill="#65fbe1">
              <animateMotion
                dur={12 + i * 6 + "s"}
                repeatCount="indefinite"
                path={
                  "M" +
                  (102 - i * 42) +
                  " 298 a" +
                  (178 + i * 42) +
                  " " +
                  (90 + i * 25) +
                  " 0 1 0 " +
                  (356 + i * 84) +
                  " 0 a" +
                  (178 + i * 42) +
                  " " +
                  (90 + i * 25) +
                  " 0 1 0 -" +
                  (356 + i * 84) +
                  " 0"
                }
              />
            </circle>
          </g>
        ))}
        {[2, 1, 0].map((i) => (
          <g key={i} transform={"translate(0 " + i * 65 + ")"}>
            <path
              d="M130 165v26q0 6 10 11l130 67q10 5 20 0l130-67q10-5 10-11v-26"
              fill="url(#side)"
              stroke="#7899ff"
            />
            <path
              d="M140 154l130-67q10-5 20 0l130 67q20 11 0 22l-130 67q-10 5-20 0l-130-67q-20-11 0-22Z"
              fill={i ? "#162963" : "url(#top)"}
              stroke="#a4ccff"
              strokeWidth="2"
            />
            {[0, 1, 2].map((j) => (
              <circle
                key={j}
                cx={154 + j * 11}
                cy={197 + j * 5.6}
                r="3"
                fill="#9fffe5"
              />
            ))}
          </g>
        ))}
        <path
          d="M204 164l42 21 16-40 30 54 20-42 38 18"
          stroke="white"
          fill="none"
          strokeWidth="8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <span className="chip">
        <i /> API Gateway
      </span>
      <span className="chip second">
        <Activity /> Incident resolved
      </span>
    </div>
  );
}
export function Landing() {
  const [menu, set] = useState(false),
    me = useMe();
  return (
    <div className="landing">
      <nav className="row">
        <Brand />
        <div
          className={"links " + (menu ? "show" : "")}
          onClick={() => set(false)}
        >
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#workflow">How it works</a>
          <a href="#about">About</a>
        </div>
        <div className="actions">
          <Theme />
          {!me && <Link to="/login">Log in</Link>}
          <Link className="primary" to={me ? "/overview" : "/register"}>
            {me ? "Dashboard" : "Get started"}
          </Link>
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => set(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </nav>
      <section id="home" className="hero">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="eyebrow">
            <i /> INCIDENT MANAGEMENT
          </div>
          <h1>
            Resolve Incidents Faster. <em>Keep Your Systems Running.</em>
          </h1>
          <p>
            Give your engineering team one place to triage alerts, coordinate
            response and track recovery across services.
          </p>
          <div className="actions">
            <Link className="primary" to={me ? "/overview" : "/register"}>
              Get started <ArrowRight />
            </Link>
            <Link className="btn" to={me ? "/overview" : "/login?demo=1"}>
              Explore demo
            </Link>
          </div>
        </motion.div>
        <Stack />
      </section>
      <section id="features" className="cards">
        {[
          [
            Activity,
            "Triage incidents",
            "Set severity and find the right engineer.",
          ],
          [
            Network,
            "Coordinate response",
            "Follow each handoff in a shared timeline.",
          ],
          [
            ChartNoAxesCombined,
            "Review recovery",
            "Compare resolution times by reporting period.",
          ],
        ].map(([Icon, t, p], i) => (
          <motion.article
            key={t}
            className="panel"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.09 }}
          >
            <Icon />
            <h2>{t}</h2>
            <p>{p}</p>
          </motion.article>
        ))}
      </section>
      <section id="workflow" className="section">
        <h2>From report to recovery</h2>
        <p>
          Report a service issue, assign an owner, investigate the cause and
          document the fix before closing.
        </p>
        <Preview />
      </section>
      <section id="about" className="section">
        <ShieldCheck />
        <h2>One workspace for your on-call team</h2>
        <p>
          CloudOps combines role-based access, password hashing and an activity
          trail for operational changes.
        </p>
        <details>
          <summary>Does CloudOps probe my servers?</summary>Service health is
          updated manually by administrators. No endpoints are polled.
        </details>
        <details>
          <summary>Who can resolve incidents?</summary>Assigned engineers and
          administrators can record a resolution.
        </details>
        <Link className="primary" to="/register">
          Get started <ArrowRight />
        </Link>
      </section>
      <footer className="row">
        <Brand />
        Sanket Mohan Kotkar · CloudOps
      </footer>
    </div>
  );
}
function Preview() {
  const [active, set] = useState(false);
  return (
    <div className="panel">
      <div className="row">
        <b>Workspace preview · Sample data</b>
        <button onClick={() => set(!active)}>
          {active ? "Show all" : "Active only"}
        </button>
      </div>
      {["Gateway timeout", "Database latency", "Worker recovered"]
        .slice(0, active ? 2 : 3)
        .map((v, i) => (
          <div key={v} className="row event">
            <b>{v}</b>
            {["Open", "Investigating", "Resolved"][i]}
          </div>
        ))}
    </div>
  );
}
export function Login({ registering = false }) {
  const demo = location.search.includes("demo=1");
  const schema = z.object({
    email: z.string().email(),
    password: registering
      ? z
          .string()
          .min(10)
          .regex(
            /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)/,
            "Include upper and lowercase letters and a digit",
          )
      : z.string().min(1),
    ...(registering ? { name: z.string().trim().min(1) } : {}),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: demo
      ? { email: "admin@cloudops.test", password: "OrbitDemo42!" }
      : {},
  });
  const [visible, set] = useState(false);
  if (useMe()) return <Navigate to="/overview" replace />;
  return (
    <div className="login">
      <div className="panel">
        <div className="row">
          <Brand />
          <Theme />
        </div>
        <h1>{registering ? "Create account" : "Welcome back"}</h1>
        <p>
          {registering
            ? "New accounts start with Viewer access."
            : demo
              ? "Demo requires a seeded local database."
              : "Sign in to your incident workspace."}
        </p>
        <form
          noValidate
          onSubmit={handleSubmit((d) =>
            save("/auth/" + (registering ? "register" : "login"), d),
          )}
        >
          {registering && (
            <label>
              Name
              <input {...register("name")} />
            </label>
          )}
          <label>
            Email
            <input type="email" {...register("email")} />
          </label>
          <label>
            Password
            <input
              type={visible ? "text" : "password"}
              {...register("password")}
            />
          </label>
          <label className="flex gap-2">
            <input type="checkbox" onChange={() => set(!visible)} />
            Show password
          </label>
          {Object.entries(errors).map(([k, v]) => (
            <p role="alert" key={k}>
              {k} · {v.message}
            </p>
          ))}
          <button disabled={isSubmitting} className="primary">
            {registering ? "Create account" : "Sign in"}
          </button>
        </form>
        <Link to={registering ? "/login" : "/register"}>
          {registering ? "Already registered? Sign in" : "Create a new account"}
        </Link>
      </div>
    </div>
  );
}
