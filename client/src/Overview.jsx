import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PieChart, Pie, Cell } from "recharts";
import {
  Layers,
  CircleDot,
  Clock3,
  CircleCheck,
  Timer,
  TriangleAlert,
  ArrowRight,
} from "lucide-react";
import { Heading, Rows, Load, levels, states } from "./shared";
const colors = ["#e44760", "#ed852e", "#efbb36", "#4292e8"];
function duration(ms) {
  if (ms === null) return "—";
  const minutes = Math.floor(ms / 60000);
  return minutes < 1
    ? "< 1m"
    : Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
}
export function Dashboard() {
  return (
    <>
      <Heading title="Dashboard" />
      <Load url="/dashboard/stats">
        {(d) => (
          <div className="grid gap-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                ["Total incidents", d.total, Layers, "#5155db"],
                ["Open", d.status.Open, CircleDot, "#2772d6"],
                ["In progress", d.status["In Progress"], Clock3, "#b77808"],
                ["Resolved", d.status.Resolved, CircleCheck, "#098965"],
              ].map(([title, n, Icon, color], idx) => (
                <Link
                  key={title}
                  to={"/incidents" + (idx ? "?status=" + states[idx - 1] : "")}
                  className="panel hover:border-indigo-400"
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <Icon
                      className="size-9 rounded-lg p-2"
                      style={{ color, backgroundColor: color + "12" }}
                    />
                    {title}
                  </div>
                  <strong>{n}</strong>
                </Link>
              ))}
            </div>
            <div className="grid lg:grid-cols-[1.55fr_1fr] gap-5">
              <section className="panel">
                <h2>Incidents by severity</h2>
                <div className="flex flex-wrap justify-around items-center gap-4 mt-3">
                  <div className="relative">
                    <PieChart width={178} height={178}>
                      <Pie
                        isAnimationActive={false}
                        data={
                          d.total
                            ? levels.map((name) => ({
                                name,
                                value: d.severity[name],
                              }))
                            : [{ value: 1 }]
                        }
                        dataKey="value"
                        innerRadius={60}
                        outerRadius={83}
                        paddingAngle={2}
                        startAngle={90}
                        endAngle={-270}
                      >
                        {colors.map((c) => (
                          <Cell key={c} fill={d.total ? c : "#e7ebf2"} />
                        ))}
                      </Pie>
                    </PieChart>
                    <div className="absolute inset-0 grid place-content-center text-center pointer-events-none">
                      <b className="text-2xl">{d.total}</b>
                      <small>Incidents</small>
                    </div>
                  </div>
                  <div className="grid gap-4 min-w-36 w-2/5">
                    {levels.map((name, i) => (
                      <Link
                        key={name}
                        to={"/incidents?severity=" + name}
                        className="flex items-center gap-3 hover:underline"
                      >
                        <i
                          className="size-3 rounded-full"
                          style={{ background: colors[i] }}
                        />
                        {name}
                        <b className="ml-auto">{d.severity[name]}</b>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
              <section className="panel grid divide-y divide-slate-100">
                <Link
                  to="/incidents?severity=Critical"
                  className="flex items-center gap-5 py-4"
                >
                  <TriangleAlert className="text-rose-600 bg-rose-50 size-12 rounded-xl p-3" />
                  <div>
                    Critical incidents<strong>{d.severity.Critical}</strong>
                  </div>
                  <ArrowRight className="ml-auto" />
                </Link>
                <div className="flex items-center gap-5 py-4">
                  <Timer className="text-indigo-600 bg-indigo-50 size-12 rounded-xl p-3" />
                  <div>
                    Avg. resolution time<strong>{duration(d.averageMs)}</strong>
                  </div>
                </div>
              </section>
            </div>
            <section className="panel min-w-0">
              <div className="flex justify-between mb-5">
                <h2>Recent incidents</h2>
                <Link className="link" to="/incidents">
                  View all →
                </Link>
              </div>
              <Rows items={d.recent} />
            </section>
          </div>
        )}
      </Load>
    </>
  );
}
export function Incidents() {
  const [params, set] = useSearchParams();
  const page = Number(params.get("page") || 1);
  function apply(e) {
    e.preventDefault();
    set([...new FormData(e.currentTarget)].filter(([, v]) => v.trim()));
  }
  function move(n) {
    set({ ...Object.fromEntries(params), page: n });
  }
  return (
    <>
      <Heading title="All incidents" />
      <Load url={"/incidents?" + params}>
        {(d) => (
          <section className="panel">
            <form
              onSubmit={apply}
              className="flex gap-3 flex-wrap items-end mb-6"
            >
              <label className="grow">
                Search
                <input
                  name="search"
                  defaultValue={params.get("search") || ""}
                  placeholder="Title or reference"
                />
              </label>
              {Object.entries({
                severity: levels,
                status: states,
                service: d.services,
                sort: ["Newest", "Oldest", "Severity"],
              }).map(([name, options]) => (
                <label className="capitalize max-w-full" key={name}>
                  {name}
                  <select name={name} defaultValue={params.get(name) || ""}>
                    {name !== "sort" && <option value="">All</option>}
                    {options.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              ))}
              <button className="primary">Apply</button>
              <button
                type="button"
                className="secondary"
                onClick={() => set({})}
              >
                Clear filters
              </button>
            </form>
            <Rows items={d.items} />
            <footer className="flex flex-wrap items-center gap-3 mt-5">
              <span className="mr-auto">
                {d.total} incidents · Page {page}
              </span>
              <button disabled={page <= 1} onClick={() => move(page - 1)}>
                Previous
              </button>
              <button
                disabled={page * 10 >= d.total}
                onClick={() => move(page + 1)}
              >
                Next
              </button>
            </footer>
          </section>
        )}
      </Load>
    </>
  );
}
