import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { animate, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  TriangleAlert,
  Clock3,
  CheckCheck,
  Server,
  Layers,
  Timer,
  Percent,
  Download,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { Head, Wait, Feed, Badge, useData, download } from "./ui";
import { Add, List } from "./Incidents";
const colors = [
  "#678dff",
  "#39d7bf",
  "#ffb35e",
  "#ef7187",
  "#a689ff",
  "#65c5ff",
];
const tones = {
  Low: colors[1],
  Medium: colors[0],
  High: colors[2],
  Critical: colors[3],
};
function Counter({ value }) {
  const ref = useRef(),
    reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || value == null) return;
    const a = animate(0, value, {
      duration: 0.6,
      onUpdate: (n) => {
        if (ref.current)
          ref.current.textContent = Number.isInteger(value)
            ? Math.round(n)
            : n.toFixed(1);
      },
    });
    return () => a.stop();
  }, [value, reduce]);
  return <span ref={ref}>{value ?? "—"}</span>;
}
function Chart({ title, data, donut = false, bars = false, field = "value" }) {
  const tip = (
    <Tooltip
      contentStyle={{
        background: "var(--panel)",
        borderColor: "var(--line)",
        borderRadius: 10,
      }}
      itemStyle={{ color: "var(--text)" }}
      cursor={{ fill: "#668cff15" }}
    />
  );
  const axes = [
    <CartesianGrid
      key="grid"
      vertical={false}
      stroke="var(--line)"
      strokeDasharray="4 4"
    />,
    <XAxis
      key="x"
      dataKey="name"
      tickFormatter={(s) => (/^\d{4}-/.test(s) ? s.slice(5) : s)}
      tickLine={false}
      axisLine={false}
      minTickGap={12}
    />,
    <YAxis
      key="y"
      width={28}
      allowDecimals={false}
      axisLine={false}
      tickLine={false}
    />,
  ];
  return (
    <section className="panel">
      <h2>{title}</h2>
      {!data.length ? (
        <p>No records for this period.</p>
      ) : (
        <div className={donut ? "donut" : ""}>
          <div className="graph">
            <ResponsiveContainer width="100%" height="100%">
              {donut ? (
                <PieChart>
                  <Pie
                    data={data}
                    innerRadius="62%"
                    outerRadius="90%"
                    paddingAngle={4}
                    stroke="none"
                    dataKey="value"
                  >
                    {data.map((d, i) => (
                      <Cell
                        key={d.name}
                        fill={tones[d.name] || colors[i % 6]}
                      />
                    ))}
                  </Pie>
                  {tip}
                </PieChart>
              ) : bars ? (
                <BarChart data={data}>
                  {axes}
                  <Bar
                    dataKey="value"
                    name="Incidents"
                    fill={colors[0]}
                    radius={[6, 6, 0, 0]}
                  />
                  {tip}
                </BarChart>
              ) : (
                <AreaChart data={data} margin={{ right: 18, top: 8 }}>
                  <defs>
                    <linearGradient
                      id={"fill" + field}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop stopColor={colors[0]} stopOpacity={0.5} />
                      <stop
                        offset="100%"
                        stopColor={colors[0]}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  {axes}
                  <Area
                    dataKey={field}
                    name={field === "value" ? "Incidents" : "Hours"}
                    type="monotone"
                    stroke={colors[0]}
                    strokeWidth={3}
                    fill={"url(#fill" + field + ")"}
                    dot={{ r: 3, fill: colors[0] }}
                  />
                  {tip}
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
          {donut && (
            <div>
              {data.map((d, i) => (
                <div key={d.name} className="row my-2">
                  <span>
                    <i style={{ background: tones[d.name] || colors[i % 6] }} />{" "}
                    {d.name}
                  </span>
                  <b>{d.value}</b>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
export function Dashboard({ analytics = false }) {
  const [days, set] = useState("30"),
    [range, change] = useState({});
  const selected = days === "custom" && range.from && range.to;
  const params = selected
    ? new URLSearchParams(range).toString()
    : "days=" + (days === "custom" ? 30 : days);
  const q = useData("/analytics/overview?" + params),
    recent = useData("/incidents?limit=5&" + params),
    activity = useData("/activity"),
    services = useData("/services");
  const m = q.data;
  return (
    <>
      <Head
        title={analytics ? "Analytics" : "Operations overview"}
        sub={
          analytics
            ? "Resolution performance by incident creation date."
            : "Incident volume, response and service health."
        }
      >
        <select
          aria-label="Period"
          value={days}
          onChange={(e) => set(e.target.value)}
        >
          {[7, 30, 90].map((d) => (
            <option key={d} value={d}>
              Last {d} days
            </option>
          ))}
          <option value="custom">Custom dates</option>
        </select>
        {analytics ? (
          <button onClick={() => download("/analytics/export?" + params)}>
            <Download />
            Export
          </button>
        ) : (
          <Add />
        )}
      </Head>
      {days === "custom" && (
        <div className="actions mb-4">
          {["from", "to"].map((k) => (
            <label key={k}>
              {k}
              <input
                type="date"
                value={range[k] || ""}
                onChange={(e) => change({ ...range, [k]: e.target.value })}
              />
            </label>
          ))}
          {!selected && "Showing 30 days until both dates are set."}
        </div>
      )}
      {!m ? (
        <Wait query={q} />
      ) : (
        <div className="flow">
          <div className="stats">
            {[
              ["Total incidents", m.total, Layers],
              ["Active", m.active, Activity],
              ["Critical active", m.critical, TriangleAlert],
              ["Resolved", m.resolved, CheckCheck],
              ["MTTR", m.mttr, Timer, " h"],
              ["Resolution rate", m.rate, Percent, "%"],
              ["In progress", m.inProgress, Clock3],
              ["Services", m.serviceCount, Server],
            ].map(([name, v, Icon, unit], i) => (
              <motion.div
                className="panel stat"
                key={name}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.035 }}
              >
                <div className="row">
                  <span>{name}</span>
                  <Icon color={colors[[0, 2, 3, 1][i % 4]]} />
                </div>
                <strong>
                  <Counter value={v} />
                  {v != null && unit}
                </strong>
              </motion.div>
            ))}
          </div>
          <div className="two">
            <Chart title="Incident volume" data={m.trends} />
            <Chart title="Severity breakdown" data={m.severity} donut />
          </div>
          {analytics ? (
            <>
              <div className="two">
                <Chart title="Incidents by service" data={m.services} bars />
                <Chart title="Status" data={m.status} donut />
              </div>
              <div className="two">
                <Chart
                  title="Mean hours to resolve by creation date"
                  field="hours"
                  data={m.trends.filter((d) => d.hours !== null)}
                />
                <Chart title="Assigned incidents" data={m.workload} bars />
              </div>
            </>
          ) : (
            <>
              {m.critical > 0 && (
                <Link
                  className="alert"
                  to={"/incidents?severity=Critical&" + params}
                >
                  <TriangleAlert /> {m.critical} active critical · Review
                  critical history →
                </Link>
              )}
              <section className="panel">
                <div className="row">
                  <h2>Recent incidents</h2>
                  <Link to="/incidents">View all →</Link>
                </div>
                {recent.data ? (
                  <List items={recent.data.items} />
                ) : (
                  <Wait query={recent} />
                )}
              </section>
              <div className="pair">
                <section className="panel">
                  <h2>Service health · Manual</h2>
                  {services.data?.map((s) => (
                    <Link
                      className="row event"
                      to={"/incidents?service=" + s._id}
                      key={s._id}
                    >
                      {s.name}
                      <Badge value={s.status} />
                    </Link>
                  ))}
                </section>
                <section className="panel">
                  <h2>Recent activity</h2>
                  <Feed logs={activity.data?.slice(0, 4)} />
                </section>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
