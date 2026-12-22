import React, { useEffect, useState, useContext } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  Outlet,
} from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  ListChecks,
  UserRound,
  PanelLeft,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Session, api, ActionForm, Load, date } from "./shared";
import { Dashboard, Incidents } from "./Overview";
import { Details, Editor } from "./Incident";
import "@fontsource-variable/inter";
import "./style.css";
const brand = (
  <div className="flex items-center gap-3 text-xl font-bold">
    <Activity className="logo" />
    IncidentOps
  </div>
);
function Auth({ register }) {
  const { user, setUser, notify } = useContext(Session);
  if (user) return <Navigate replace to="/" />;
  const title = register ? "Create account" : "Sign in";
  return (
    <main className="min-h-screen grid place-items-center p-5">
      <section className="panel w-full max-w-md grid gap-6">
        {brand}
        <h1>{title}</h1>
        <ActionForm
          label={title}
          submit={async (fields) => {
            const data = await api.post(
              "/auth/" + (register ? "register" : "login"),
              fields,
            );
            sessionStorage.setItem("token", data.token);
            notify("");
            setUser(data.user);
          }}
        >
          {register && (
            <label>
              Name
              <input name="name" required maxLength={80} />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={register ? "new-password" : "current-password"}
            />
            {register && <small>At least 8 characters, up to 72 bytes</small>}
          </label>
        </ActionForm>
        <Link className="link" to={register ? "/login" : "/register"}>
          {register
            ? "Already registered? Sign in"
            : "New here? Create account"}
        </Link>
      </section>
    </main>
  );
}
function Layout() {
  const { user, clear, notify } = useContext(Session);
  const [collapsed, toggle] = useState(false),
    [mobile, open] = useState(false);
  if (!user) return <Navigate to="/login" replace />;
  async function logout() {
    try {
      await api.post("/auth/logout");
      notify("Signed out on all devices");
    } catch {
      notify("Signed out locally. Server revocation could not be confirmed.");
    } finally {
      clear();
    }
  }
  return (
    <div
      className={
        "shell " + (collapsed ? "compact " : "") + (mobile ? "shown" : "")
      }
    >
      <aside>
        <div className="flex items-center justify-between mb-10">
          {brand}
          <button
            className="md:hidden"
            aria-label="Close menu"
            onClick={() => open(false)}
          >
            <X />
          </button>
        </div>
        <nav>
          {[
            ["/", LayoutDashboard, "Dashboard"],
            ["/incidents", ListChecks, "Incidents"],
            ["/profile", UserRound, "Profile"],
          ].map(([path, Icon, text]) => (
            <NavLink
              title={text}
              key={path}
              to={path}
              onClick={() => open(false)}
            >
              <Icon />
              <span>{text}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-700 pt-4">
          <NavLink to="/profile" title="Profile" onClick={() => open(false)}>
            <b className="avatar">{user.name[0].toUpperCase()}</b>
            <span className="truncate">
              {user.name}
              <small className="truncate">{user.email}</small>
            </span>
          </NavLink>
          <button title="Sign out" onClick={logout}>
            <LogOut />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="top">
          <button
            className="hidden md:block"
            aria-label="Toggle sidebar"
            onClick={() => toggle(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button
            className="md:hidden"
            aria-label="Menu"
            onClick={() => open(true)}
          >
            <Menu />
          </button>
          Operations workspace
          <Link title="Profile" className="avatar ml-auto" to="/profile">
            {user.name[0].toUpperCase()}
          </Link>
        </div>
        <main className="mx-auto max-w-[1480px] p-4 lg:p-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
function Profile() {
  return (
    <Load url="/auth/me">
      {(u) => (
        <section className="panel grid gap-4">
          <h1>Profile</h1>
          <p>{u.name}</p>
          <p>{u.email}</p>
          <p>Joined {date(u.createdAt)}</p>
          <p>Signing out ends all sessions for this account.</p>
        </section>
      )}
    </Load>
  );
}
function App() {
  const [user, setUser] = useState(null),
    [message, notify] = useState("");
  const [ready, setReady] = useState(!sessionStorage.getItem("token"));
  const [error, show] = useState("");
  function clear() {
    sessionStorage.removeItem("token");
    setUser(null);
  }
  useEffect(() => {
    function expired() {
      clear();
      notify("Session expired. Sign in again.");
    }
    window.addEventListener("expired", expired);
    if (!ready)
      api
        .get("/auth/me")
        .then(setUser)
        .catch((e) => {
          if (sessionStorage.getItem("token")) show(e.message);
        })
        .finally(() => setReady(true));
    return () => window.removeEventListener("expired", expired);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => notify(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  if (error)
    return (
      <p role="alert">
        {error} <button onClick={() => location.reload()}>Retry</button>
      </p>
    );
  if (!ready) return <p role="status">Loading…</p>;
  return (
    <Session.Provider value={{ user, setUser, notify, clear }}>
      <Routes>
        <Route path="/login" element={<Auth key="login" />} />
        <Route path="/register" element={<Auth key="register" register />} />
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="incidents" element={<Incidents />} />
          <Route path="new" element={<Editor />} />
          <Route path="incidents/:id" element={<Details />} />
          <Route path="incidents/:id/edit" element={<Editor />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route
          path="*"
          element={
            <main className="p-12">
              <h1>404 · Page not found</h1>
              <Link className="link" to="/">
                Back to dashboard
              </Link>
            </main>
          }
        />
      </Routes>
      {message && (
        <div
          role="status"
          className="fixed bottom-5 right-5 bg-slate-900 text-white rounded-xl p-4"
        >
          {message}
        </div>
      )}
    </Session.Provider>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
