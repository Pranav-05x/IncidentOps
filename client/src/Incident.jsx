import React, { useContext, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  Session,
  api,
  ActionForm,
  Load,
  Heading,
  Badge,
  date,
  levels,
} from "./shared";
export function Editor() {
  const { id } = useParams();
  const navigate = useNavigate(),
    { notify } = useContext(Session);
  const path = id ? "/incidents/" + id : "/incidents";
  async function save(values) {
    const item = id
      ? await api.patch(path, values)
      : await api.post(path, values);
    notify(id ? "Changes saved" : "Incident reported");
    navigate("/incidents/" + item._id, { replace: true });
  }
  function render(item) {
    return (
      <section className="panel max-w-3xl">
        <ActionForm
          submit={save}
          label={id ? "Save changes" : "Create incident"}
        >
          <label>
            Title
            <input
              name="title"
              required
              maxLength={150}
              defaultValue={item.title}
            />
          </label>
          <label>
            Affected service
            <input
              name="service"
              required
              maxLength={80}
              defaultValue={item.service}
            />
          </label>
          <label>
            Severity
            <select name="severity" defaultValue={item.severity || "Medium"}>
              {levels.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Description
            <textarea
              rows={6}
              name="description"
              required
              maxLength={5000}
              defaultValue={item.description}
            />
          </label>
        </ActionForm>
      </section>
    );
  }
  return (
    <>
      <Heading title={id ? "Edit incident" : "Report incident"}>
        <Link className="secondary" to={path}>
          Cancel
        </Link>
      </Heading>
      {id ? <Load url={path}>{render}</Load> : render({})}
    </>
  );
}
export function Details() {
  const { id } = useParams(),
    navigate = useNavigate(),
    dialog = useRef();
  const { notify, user } = useContext(Session);
  const path = "/incidents/" + id;
  async function commit(request, message, destination = path) {
    await request;
    notify(message);
    navigate(destination, { replace: true });
  }
  return (
    <Load url={path}>
      {(i) => {
        const [status, label] = {
          Open: ["In Progress", "Start investigation"],
          "In Progress": ["Resolved", "Resolve incident"],
          Resolved: ["Open", "Reopen incident"],
        }[i.status];
        return (
          <>
            <Heading title={i.reference}>
              <div className="flex gap-3">
                <Link className="secondary" to={path + "/edit"}>
                  Edit
                </Link>
                <button
                  className="secondary text-red-700"
                  onClick={() => dialog.current.showModal()}
                >
                  Delete
                </button>
              </div>
            </Heading>
            <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] items-start">
              <div className="grid gap-5 min-w-0">
                <section className="panel grid gap-4">
                  <div className="flex gap-2">
                    <Badge value={i.severity} />
                    <Badge value={i.status} />
                  </div>
                  <h1>{i.title}</h1>
                  <p>{i.description}</p>
                  <dl className="grid grid-cols-2 gap-4">
                    {Object.entries({
                      "Affected service": i.service,
                      "Created by": user.name,
                      Created: date(i.createdAt),
                      Updated: date(i.updatedAt),
                      Resolved: i.resolvedAt ? date(i.resolvedAt) : "—",
                    }).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {i.resolution && (
                    <div>
                      <h2>Resolution notes</h2>
                      <p>{i.resolution}</p>
                    </div>
                  )}
                </section>
                <section className="panel grid gap-4">
                  <h2>Investigation notes</h2>
                  {i.notes.map((n) => (
                    <div key={n._id}>
                      <p>{n.text}</p>
                      <small>
                        {user.name} · {date(n.at)}
                      </small>
                    </div>
                  ))}
                  <ActionForm
                    label="Add note"
                    submit={(fields) =>
                      commit(api.post(path + "/notes", fields), "Note added")
                    }
                  >
                    <label>
                      New note
                      <textarea name="text" required maxLength={3000} />
                    </label>
                  </ActionForm>
                </section>
              </div>
              <div className="grid gap-5 min-w-0">
                <section className="panel">
                  <ActionForm
                    label={label}
                    submit={(fields) =>
                      commit(
                        api.patch(path + "/status", { status, ...fields }),
                        "Status updated",
                      )
                    }
                  >
                    {status === "Resolved" && (
                      <label>
                        Resolution note
                        <textarea required maxLength={3000} name="resolution" />
                      </label>
                    )}
                  </ActionForm>
                </section>
                <section className="panel">
                  <h2>Activity timeline</h2>
                  {i.history
                    .slice()
                    .reverse()
                    .map((h) => (
                      <article
                        className="border-l-2 border-indigo-200 pl-4 mt-5"
                        key={h._id}
                      >
                        <b>{h.from ? h.from + " → " + h.to : h.action}</b>
                        <p>{h.resolution}</p>
                        <small>
                          {user.name} · {date(h.at)}
                        </small>
                      </article>
                    ))}
                </section>
              </div>
            </div>
            <dialog
              ref={dialog}
              className="panel m-auto backdrop:bg-slate-950/50"
            >
              <ActionForm
                label="Delete permanently"
                submit={() =>
                  commit(api.delete(path), "Incident deleted", "/incidents")
                }
              >
                <h2>Delete {i.reference}?</h2>
                <p>
                  This will permanently remove the incident and its history.
                </p>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => dialog.current.close()}
                >
                  Cancel
                </button>
              </ActionForm>
            </dialog>
          </>
        );
      }}
    </Load>
  );
}
