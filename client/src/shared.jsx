import React, { useState, useEffect, createContext, useContext } from "react";
import axios from "axios";
import { Link, useLocation } from "react-router-dom";
import { Plus, ChevronRight } from "lucide-react";
export const Session = createContext(null);
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
  timeout: 15000,
});
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
api.interceptors.response.use(
  (r) => r.data.data,
  (e) => {
    if (e.response?.status === 401 && e.config.headers.Authorization)
      window.dispatchEvent(new Event("expired"));
    throw Error(
      e.response?.data.error || "Cannot reach IncidentOps. Please retry.",
    );
  },
);
export const levels = ["Critical", "High", "Medium", "Low"],
  states = ["Open", "In Progress", "Resolved"];
export const date = (value) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
export function Load({ url, children }) {
  const [result, set] = useState({});
  const [retry, refresh] = useState(0);
  const key = useLocation().key + url + retry;
  useEffect(() => {
    let active = true;
    api
      .get(url)
      .then((data) => active && set({ data, key }))
      .catch((e) => active && set({ error: e.message, key }));
    return () => {
      active = false;
    };
  }, [key, url]);
  if (result.key !== key)
    return (
      <div role="status" className="panel animate-pulse h-48">
        Loading…
      </div>
    );
  if (result.error)
    return (
      <div role="alert" className="panel">
        {result.error}{" "}
        <button onClick={() => refresh(retry + 1)}>Try again</button>
      </div>
    );
  return children(result.data);
}
export function ActionForm({ submit, label, children }) {
  const [busy, set] = useState(false),
    [error, show] = useState("");
  async function send(e) {
    e.preventDefault();
    if (busy) return;
    set(true);
    show("");
    try {
      await submit(Object.fromEntries(new FormData(e.currentTarget)));
    } catch (e) {
      show(e.message);
    } finally {
      set(false);
    }
  }
  return (
    <form className="grid gap-4" onSubmit={send}>
      {children}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button disabled={busy} className="primary">
        {busy ? "Please wait…" : label}
      </button>
    </form>
  );
}
export function Heading({ title, children }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 mb-7">
      <h1>{title}</h1>
      {children || (
        <Link className="primary" to="/new">
          <Plus />
          Report incident
        </Link>
      )}
    </header>
  );
}
export function Badge({ value }) {
  return <span className={"badge " + value.replace(" ", "")}>{value}</span>;
}
export function Rows({ items }) {
  if (!items.length)
    return <p className="text-center py-14">No incidents to display</p>;
  return (
    <div className="overflow-auto">
      <table>
        <thead>
          <tr>
            {["Incident", "Service", "Severity", "Status", "Created", ""].map(
              (h) => (
                <th key={h}>{h}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i._id}>
              <td>
                <Link
                  className="block hover:underline font-semibold"
                  to={"/incidents/" + i._id}
                >
                  {i.title}
                  <small>{i.reference}</small>
                </Link>
              </td>
              <td>{i.service}</td>
              <td>
                <Badge value={i.severity} />
              </td>
              <td>
                <Badge value={i.status} />
              </td>
              <td>{date(i.createdAt)}</td>
              <td>
                <Link
                  aria-label={"View " + i.reference}
                  to={"/incidents/" + i._id}
                >
                  <ChevronRight />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
