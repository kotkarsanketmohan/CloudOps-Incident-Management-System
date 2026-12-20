import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Server } from "lucide-react";
import {
  Head,
  Wait,
  Modal,
  Form,
  Field,
  Feed,
  Badge,
  Theme,
  useData,
  useMe,
  health,
  save,
  ago,
} from "./ui";
export function Services() {
  const me = useMe(),
    admin = me.role === "Admin",
    q = useData("/services"),
    users = useData("/users"),
    [item, set] = useState(null),
    [params] = useSearchParams();
  return (
    <>
      <Head
        title="Services"
        sub="Manually reported health across environments."
      >
        {admin && (
          <button className="primary" onClick={() => set({})}>
            New service
          </button>
        )}
      </Head>
      {!q.data ? (
        <Wait query={q} />
      ) : !q.data.length ? (
        <p>No services yet. Administrators can add the first service.</p>
      ) : (
        <div className="cards">
          {q.data
            .filter((s) => !params.get("id") || params.get("id") === s._id)
            .map((s) => (
              <section key={s._id} className="panel flow">
                <div className="row">
                  <Server />
                  <Badge value={s.status} />
                </div>
                <h2>{s.name}</h2>
                <p>{s.description}</p>
                <small>
                  {s.environment} · {s.category} · {s.owner.name}
                </small>
                <Link to={"/incidents?service=" + s._id}>
                  {s.count} active · Incident history →
                </Link>
                {admin && (
                  <div className="actions">
                    <button onClick={() => set(s)}>Edit</button>
                    <button
                      onClick={() =>
                        confirm("Archive this service?") &&
                        save("/services/" + s._id, {}, "delete")
                      }
                    >
                      Archive
                    </button>
                  </div>
                )}
              </section>
            ))}
        </div>
      )}
      {item && (
        <Modal title={item.name || "New service"} close={() => set(null)}>
          <Form
            submit={(d) =>
              save(
                "/services" + (item._id ? "/" + item._id : ""),
                d,
                item._id ? "patch" : "post",
                () => set(null),
              )
            }
          >
            {["name", "description", "category", "environment", "url"].map(
              (k) => (
                <Field
                  key={k}
                  label={k}
                  name={k}
                  required={k !== "url"}
                  defaultValue={item[k]}
                  area={k === "description"}
                />
              ),
            )}
            <Field
              label="Owner"
              options={users.data?.filter((u) => u.active) || []}
              name="owner"
              defaultValue={item.owner?._id}
            />
            <Field
              label="Status"
              options={health}
              name="status"
              defaultValue={item.status || health[0]}
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
export function Team() {
  const q = useData("/users"),
    me = useMe(),
    m = useData("/analytics/workload"),
    [params] = useSearchParams(),
    [term, set] = useState(params.get("q") || ""),
    [role, filter] = useState("");
  return (
    <>
      <Head title="Team" sub="Manage access and review current workloads." />
      <div className="panel">
        <div className="actions mb-4">
          <input
            placeholder="Find a member"
            value={term}
            onChange={(e) => set(e.target.value)}
          />
          <select
            aria-label="Filter role"
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All roles</option>
            <option>Admin</option>
            <option>Engineer</option>
            <option>Viewer</option>
          </select>
        </div>
        {q.data ? (
          q.data
            .filter(
              (u) =>
                (!role || u.role === role) &&
                u.name.toLowerCase().includes(term.toLowerCase()),
            )
            .map((u) => (
              <div className="row event" key={u._id}>
                <div>
                  <b>{u.name}</b>
                  <p>
                    {u.email} ·{" "}
                    {m.data?.find((g) => g.name === u.name)?.active || 0} active
                  </p>
                </div>
                {u._id === me._id ? (
                  "You · Admin"
                ) : (
                  <div className="actions">
                    <select
                      aria-label={"Role for " + u.name}
                      value={u.role}
                      onChange={(e) =>
                        save(
                          "/users/" + u._id + "/role",
                          { role: e.target.value },
                          "patch",
                        )
                      }
                    >
                      <option>Admin</option>
                      <option>Engineer</option>
                      <option>Viewer</option>
                    </select>
                    <button
                      onClick={() =>
                        save(
                          "/users/" + u._id + "/status",
                          { active: !u.active },
                          "patch",
                        )
                      }
                    >
                      {u.active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                )}
              </div>
            ))
        ) : (
          <Wait query={q} />
        )}
      </div>
    </>
  );
}
export function History({ notes = false }) {
  const q = useData(notes ? "/notifications" : "/activity", {
    refetchInterval: 30000,
  });
  return (
    <>
      <Head title={notes ? "Notifications" : "Activity log"}>
        {notes && (
          <button onClick={() => save("/notifications/read-all", {}, "patch")}>
            Mark all read
          </button>
        )}
      </Head>
      <section className="panel">
        {!q.data ? (
          <Wait query={q} />
        ) : !notes ? (
          <Feed logs={q.data} />
        ) : !q.data.length ? (
          <p>All caught up.</p>
        ) : (
          q.data.map((n) => (
            <div className="row event" key={n._id}>
              <Link
                onClick={() =>
                  !n.read &&
                  save("/notifications/" + n._id + "/read", {}, "patch")
                }
                to={"/incidents/" + n.incident}
              >
                {!n.read && <i />} {n.text}
              </Link>
              <small>{ago(n.createdAt)}</small>
              {!n.read && (
                <button
                  onClick={() =>
                    save("/notifications/" + n._id + "/read", {}, "patch")
                  }
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </section>
    </>
  );
}
export function Settings() {
  const me = useMe();
  return (
    <>
      <Head title="Settings" sub={me.email + " · " + me.role}>
        <Theme />
      </Head>
      <div className="pair">
        <div className="panel">
          <h2>Profile</h2>
          <Form submit={(d) => save("/auth/profile", d, "patch")}>
            <Field label="Name" name="name" defaultValue={me.name} />
          </Form>
        </div>
        <div className="panel">
          <h2>Change password</h2>
          <p>
            Use 10 or more characters with uppercase, lowercase and a number.
          </p>
          <Form submit={(d) => save("/auth/change-password", d, "patch")}>
            <Field label="Current password" type="password" name="current" />
            <Field
              label="New password"
              type="password"
              name="password"
              minLength={10}
            />
          </Form>
        </div>
      </div>
    </>
  );
}
