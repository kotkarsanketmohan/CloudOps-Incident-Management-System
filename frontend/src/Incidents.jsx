import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Plus, Download, ChevronRight } from "lucide-react";
import { DndContext, useDraggable, useDroppable } from "@dnd-kit/core";
import { toast } from "sonner";
import {
  useData,
  useMe,
  Wait,
  save,
  download,
  stages,
  severity,
  categories,
  Modal,
  Form,
  Field,
  Badge,
  Feed,
  Head,
  ago,
} from "./ui";
export function Editor({ row, close }) {
  const users = useData("/users"),
    services = useData("/services"),
    nav = useNavigate();
  const initial = (k) => row?.[k]?._id || row?.[k] || "";
  const submit = (data) => {
    data.tags = data.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!row) data.assignee = data.assignee || null;
    return save(
      row ? "/incidents/" + row._id : "/incidents",
      data,
      row ? "patch" : "post",
      (i) => {
        close();
        nav("/incidents/" + i._id);
      },
    );
  };
  return (
    <Modal title={row ? "Edit incident" : "New incident"} close={close}>
      <Form submit={submit} action={row ? "Save changes" : "Create incident"}>
        <Field
          label="Title"
          name="title"
          maxLength={120}
          defaultValue={initial("title")}
        />
        <Field
          label="Description"
          area
          name="description"
          defaultValue={initial("description")}
        />
        <div className="pair">
          <Field
            label="Severity"
            name="severity"
            options={severity}
            defaultValue={initial("severity")}
          />
          <Field
            label="Category"
            name="category"
            options={categories}
            defaultValue={initial("category")}
          />
        </div>
        {services.data ? (
          <Field
            label="Affected service"
            name="service"
            options={services.data}
            defaultValue={initial("service")}
          />
        ) : (
          <Wait query={services} />
        )}
        {!row && (
          <Field
            label="Assign engineer"
            name="assignee"
            required={false}
            options={
              users.data?.filter((u) => u.role === "Engineer" && u.active) || []
            }
          />
        )}
        <Field
          label="Tags (comma separated)"
          name="tags"
          required={false}
          defaultValue={row?.tags.join(", ")}
        />
        {row && (
          <>
            <Field
              label="Root cause"
              name="rootCause"
              area
              required={false}
              defaultValue={row.rootCause}
            />
            <Field
              label="Resolution"
              name="resolution"
              area
              required={false}
              defaultValue={row.resolution}
            />
          </>
        )}
      </Form>
    </Modal>
  );
}
export function Add() {
  const [on, set] = useState(false);
  return (
    useMe().role !== "Viewer" && (
      <>
        <button className="primary" onClick={() => set(true)}>
          <Plus />
          New incident
        </button>
        {on && <Editor close={() => set(false)} />}
      </>
    )
  );
}
export function List({ items }) {
  return items.length ? (
    <div className="list">
      {items.map((i) => (
        <Link key={i._id} className="ticket" to={"/incidents/" + i._id}>
          <div>
            <small>
              {i.code} · {i.service.name}
            </small>
            <strong>{i.title}</strong>
          </div>
          <Badge value={i.severity} />
          <Badge value={i.status} />
          <span>{i.assignee?.name || "Unassigned"}</span>
          <small>{ago(i.createdAt)}</small>
        </Link>
      ))}
    </div>
  ) : (
    <p>No matching incidents.</p>
  );
}
function Card({ i }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: i._id,
  });
  return (
    <div
      className="panel"
      ref={setNodeRef}
      style={{
        position: "relative",
        zIndex: transform ? 5 : 1,
        transform: transform
          ? "translate(" + transform.x + "px," + transform.y + "px)"
          : "",
      }}
    >
      <button className="grip" {...listeners} {...attributes}>
        ⠿ {i.code}
      </button>
      <Link to={"/incidents/" + i._id}>{i.title}</Link>
      <Badge value={i.severity} />
    </div>
  );
}
function Lane({ status, items }) {
  const { isOver, setNodeRef } = useDroppable({ id: status });
  return (
    <div className={"lane " + (isOver ? "over" : "")} ref={setNodeRef}>
      <b>
        {status} · {items.length}
      </b>
      {items.map((i) => (
        <Card i={i} key={i._id} />
      ))}
    </div>
  );
}
function Board({ items }) {
  return (
    <>
      <p>
        Move one stage at a time. Open a card to add a resolution or advance
        without dragging.
      </p>
      <DndContext
        onDragEnd={({ active, over }) => {
          const i = items.find((i) => i._id === active.id);
          if (!over || i.status === over.id) return;
          if (over.id === "Resolved" && !i.resolution)
            return toast.error("Add a resolution in the incident first");
          save(
            "/incidents/" + active.id + "/status",
            { status: over.id },
            "patch",
          );
        }}
      >
        <div className="board">
          {stages.map((s) => (
            <Lane
              status={s}
              key={s}
              items={items.filter((i) => i.status === s)}
            />
          ))}
        </div>
      </DndContext>
    </>
  );
}
export function Incidents({ mine = false }) {
  const [params, set] = useSearchParams(),
    me = useMe(),
    users = useData("/users"),
    services = useData("/services");
  const board = params.has("board");
  const query = new URLSearchParams(params);
  query.delete("board");
  if (mine) query.set("assignee", me._id);
  query.set("limit", board ? 100 : 12);
  const result = useData("/incidents?" + query);
  function update(k, v) {
    if (k !== "page") params.delete("page");
    if (v) params.set(k, v);
    else params.delete(k);
    set(params, { replace: true });
  }
  const data = result.data;
  return (
    <>
      <Head
        title={mine ? "My incidents" : "Incidents"}
        sub="Triage, assign and track service issues."
      >
        <button onClick={() => download("/incidents/export?" + query)}>
          <Download />
          CSV
        </button>
        <Add />
      </Head>
      <div className="panel">
        <div className="filters">
          <input
            placeholder="Title or ID"
            aria-label="Search incidents"
            maxLength={120}
            value={params.get("q") || ""}
            onChange={(e) => update("q", e.target.value)}
          />
          {Object.entries({
            severity,
            status: stages,
            category: categories,
            service: services.data || [],
            ...(!mine ? { assignee: users.data || [] } : {}),
          }).map(([k, opts]) => (
            <select
              aria-label={k}
              key={k}
              value={params.get(k) || ""}
              onChange={(e) => update(k, e.target.value)}
            >
              <option value="">All · {k}</option>
              {opts.map((o) => (
                <option key={o._id || o} value={o._id || o}>
                  {o.name || o}
                </option>
              ))}
            </select>
          ))}
          <select
            aria-label="Sort"
            value={params.get("sort") || "-createdAt"}
            onChange={(e) => update("sort", e.target.value)}
          >
            <option value="-createdAt">Newest</option>
            <option value="createdAt">Oldest</option>
            <option value="title">Title A–Z</option>
            <option value="-updatedAt">Last updated</option>
          </select>
          <select
            aria-label="Time range"
            value={params.get("days") || ""}
            onChange={(e) => update("days", e.target.value)}
          >
            <option value="">All time</option>
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
          <button onClick={() => set({})}>Reset</button>
        </div>
        <div className="row my-4">
          <b>{data?.total ?? "…"} incidents</b>
          <button onClick={() => update("board", board ? "" : "1")}>
            {board ? "List view" : "Kanban board"}
          </button>
        </div>
        {!data ? (
          <Wait query={result} />
        ) : (
          <>
            {board ? <Board items={data.items} /> : <List items={data.items} />}
            <div className="actions mt-4">
              <button
                disabled={data.page === 1}
                onClick={() => update("page", data.page - 1)}
              >
                Previous
              </button>
              Page {data.page}
              <button
                disabled={data.page * data.limit >= data.total}
                onClick={() => update("page", data.page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
export function Detail() {
  const path = "/incidents/" + useParams().id,
    nav = useNavigate(),
    me = useMe();
  const query = useData(path),
    timeline = useData(path + "/timeline"),
    comments = useData(path + "/comments"),
    users = useData("/users");
  const [editing, set] = useState(false),
    [resolution, resolve] = useState("");
  const i = query.data;
  if (!i) return <Wait query={query} />;
  const admin = me.role === "Admin",
    write = me.role !== "Viewer",
    can =
      admin ||
      (write &&
        (i.assignee?._id === me._id ||
          (!i.assignee && i.reporter._id === me._id))),
    next = stages[stages.indexOf(i.status) + 1];
  return (
    <>
      <Link to="/incidents">← Incidents</Link>
      <Head
        title={i.title}
        sub={i.code + " · " + i.category + " · " + i.service.name}
      >
        {can && <button onClick={() => set(true)}>Edit</button>}
        {admin && (
          <button
            className="danger"
            onClick={() =>
              confirm("Delete this incident?") &&
              save(path, {}, "delete", () => nav("/incidents"))
            }
          >
            Delete
          </button>
        )}
      </Head>
      {editing && <Editor row={i} close={() => set(false)} />}
      <div className="two">
        <div className="flow">
          <section className="panel flow">
            <div className="actions">
              <Badge value={i.severity} />
              <Badge value={i.status} />
            </div>
            <p className="whitespace-pre-wrap">{i.description}</p>
            <p>{i.tags.map((t) => "#" + t).join(" ")}</p>
            <h3>Root cause</h3>
            <p>{i.rootCause || "Under review"}</p>
            <h3>Resolution</h3>
            <p>{i.resolution || "Pending"}</p>
            {can && next && (
              <>
                {next === "Resolved" && (
                  <textarea
                    aria-label="Resolution summary"
                    placeholder="Describe the fix"
                    value={resolution}
                    onChange={(e) => resolve(e.target.value)}
                  />
                )}
                <button
                  className="primary"
                  onClick={() =>
                    save(
                      path + "/status",
                      {
                        status: next,
                        ...(next === "Resolved"
                          ? { resolution: resolution || i.resolution || "" }
                          : {}),
                      },
                      "patch",
                    )
                  }
                >
                  Move to {next} <ChevronRight />
                </button>
              </>
            )}
          </section>
          <section className="panel">
            <h2>Discussion</h2>
            {write && (
              <Form
                key={comments.data?.length}
                action="Add comment"
                submit={(d) => save(path + "/comments", d)}
              >
                <Field name="text" label="Comment" area maxLength={2000} />
              </Form>
            )}
            {comments.data ? (
              <Feed logs={comments.data} />
            ) : (
              <Wait query={comments} />
            )}
          </section>
        </div>
        <aside className="flow">
          <section className="panel flow">
            <h2>Ownership</h2>
            <p>Reported by {i.reporter.name}</p>
            <b>{i.assignee?.name || "Unassigned"}</b>
            {admin && users.data ? (
              <Form
                submit={(d) =>
                  save(
                    path + "/assign",
                    { assignee: d.assignee || null },
                    "patch",
                  )
                }
                action="Update assignment"
              >
                <Field
                  label="Engineer"
                  name="assignee"
                  required={false}
                  options={users.data.filter(
                    (u) => u.role === "Engineer" && u.active,
                  )}
                  defaultValue={i.assignee?._id}
                />
              </Form>
            ) : (
              write &&
              !i.assignee && (
                <button
                  onClick={() =>
                    save(path + "/assign", { assignee: me._id }, "patch")
                  }
                >
                  Assign to me
                </button>
              )
            )}
            {[
              "createdAt",
              "updatedAt",
              "acknowledgedAt",
              "resolvedAt",
              "closedAt",
            ].map(
              (k) =>
                i[k] && (
                  <small key={k}>
                    {k.replace("At", "")} · {new Date(i[k]).toLocaleString()}
                  </small>
                ),
            )}
          </section>
          <section className="panel">
            <h2>Incident timeline</h2>
            {timeline.data ? (
              <Feed logs={timeline.data} />
            ) : (
              <Wait query={timeline} />
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
