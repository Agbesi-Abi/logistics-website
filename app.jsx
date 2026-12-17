import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Box,
  LayoutDashboard,
  Truck,
  Bike,
  Plus,
  ArrowRight,
  Search,
  Clock3,
  CheckCheck,
  X,
  ChevronRight,
  Wallet,
} from "lucide-react";
import "./style.css";
const stages = ["Pending", "Assigned", "In transit", "Delivered"];
const stage = (j) => j.events.length - 1;
const nav = ["Overview", "Deliveries", "Riders"];
const day = (t) => new Date(t).toISOString().slice(0, 10);
const initials = (n) =>
  n
    .split(" ")
    .map((x) => x[0])
    .join("");
function App() {
  const [{ jobs, riders }, set] = state({ jobs: [], riders: [] }),
    [page, P] = state(0),
    [q, Q] = state(""),
    [filter, F] = state(""),
    [id, I] = state(""),
    [error, E] = state(""),
    [busy, B] = state(false);
  const job = jobs.find((j) => j.id === id);
  async function load() {
    const r = await fetch("/jobs");
    if (!r.ok) throw Error();
    set(await r.json());
  }
  useEffect(() => {
    load().catch(() => E("Could not load dispatch data. Reload to retry."));
  }, []);
  function go(p, query = "", f = "") {
    P(p);
    Q(query);
    F(f);
    window.scrollTo(0, 0);
  }
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    B(true);
    E("");
    try {
      const r = await fetch(job ? "/jobs/" + id : "/jobs", {
        method: job ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          job
            ? { ...data, version: job.events.length }
            : { ...data, fee: Number(data.fee) },
        ),
      });
      if (!r.ok) {
        await load();
        return E(
          r.status === 409
            ? "This delivery changed. Review its current status."
            : "Check the details and enter different pickup and drop-off locations.",
        );
      }
      const updated = await r.json();
      await load();
      I(updated.id);
    } catch {
      E("Connection interrupted. Refresh to check the latest status.");
    } finally {
      B(false);
    }
  }
  const rows = jobs.filter(
    (j) =>
      (!filter || stages[stage(j)] === filter) &&
      [j.id, j.recipient, j.pickup, j.drop, j.rider]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = Date.now() - (6 - i) * 86400000;
    return {
      date,
      n: jobs.filter((j) => day(j.events[0]) === day(date)).length,
    };
  });
  const active = jobs.filter((j) => [1, 2].includes(stage(j)));
  const done = jobs.filter((j) => stage(j) === 3);
  const close = () => {
    I("");
    E("");
  };
  return (
    <>
      <aside>
        <strong>
          <i>
            <Box />
          </i>
          SwiftDrop
        </strong>
        <nav>
          {[LayoutDashboard, Truck, Bike].map((Icon, i) => (
            <button
              key={i}
              className={page === i ? "on" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              {nav[i]}
            </button>
          ))}
        </nav>
        <footer>
          <b>Accra hub</b>
          <br />
          Demo workspace
        </footer>
      </aside>
      <main>
        <header>
          <div>
            <small>OPERATIONS　 /　 GHANA</small>
            <h1>{nav[page]}</h1>
          </div>
          <button
            className="cta"
            onClick={() => {
              E("");
              I("new");
            }}
          >
            <Plus />
            New delivery
          </button>
        </header>
        {error && !id && <p role="alert">{error}</p>}
        {!page && (
          <section>
            {[
              [Box, "Total deliveries", jobs.length],
              [Truck, "On the move", active.length],
              [CheckCheck, "Delivered", done.length],
              [
                Wallet,
                "Delivered fees",
                "GH₵ " +
                  done
                    .reduce((s, j) => s + j.fee, 0)
                    .toLocaleString("en", { maximumFractionDigits: 2 }),
              ],
            ].map(([Icon, name, value]) => (
              <article key={name}>
                <i>
                  <Icon />
                </i>
                {name}
                <b>{value}</b>
              </article>
            ))}
          </section>
        )}
        {page !== 1 && (
          <div className={page ? "" : "split"}>
            {!page && (
              <article>
                <h2>
                  Pickup requests <span>Last 7 days · GMT</span>
                </h2>
                <div className="chart">
                  {week.map(({ date, n }, i) => (
                    <div key={i}>
                      <b>{n}</b>
                      <div
                        style={{
                          height:
                            (110 * n) / Math.max(1, ...week.map((d) => d.n)),
                        }}
                      />
                      {new Date(date).toLocaleDateString("en", {
                        weekday: "short",
                        timeZone: "UTC",
                      })}
                    </div>
                  ))}
                </div>
              </article>
            )}
            <article>
              <h2>
                Rider workload <span>{active.length} active jobs</span>
              </h2>
              {riders.map((r, i) => (
                <button className="rider" key={r} onClick={() => go(1, r)}>
                  <i>{initials(r)}</i>
                  {r}
                  <span>
                    {active.filter((j) => j.rider === r).length} active
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </article>
          </div>
        )}
        {page !== 2 && (
          <article className="table">
            <h2>
              {page ? "All deliveries" : "Recent activity"}
              {!page && (
                <button onClick={() => go(1)}>
                  View all <ArrowRight />
                </button>
              )}
            </h2>
            <div className="tools">
              <label>
                <Search />
                <input
                  placeholder="Search ID, name or location"
                  value={q}
                  onChange={(e) => Q(e.target.value)}
                />
              </label>
              <select
                aria-label="Status"
                value={filter}
                onChange={(e) => F(e.target.value)}
              >
                <option value="">All statuses</option>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            {!rows.length && <p>No matching deliveries.</p>}
            <div className="row labels">
              <span>Tracking ID</span>
              <span>Route</span>
              <span>Rider</span>
              <span>Status</span>
              <span>Fee</span>
            </div>
            {rows.slice(0, page || q || filter ? rows.length : 5).map((j) => (
              <button className="row" key={j.id} onClick={() => I(j.id)}>
                <b>{j.id}</b>
                <span>
                  {j.pickup} → {j.drop}
                </span>
                <span>{j.rider || "Unassigned"}</span>
                <em className={"s" + stage(j)}>{stages[stage(j)]}</em>
                <span>GH₵ {j.fee}</span>
                <ChevronRight />
              </button>
            ))}
          </article>
        )}
      </main>
      {id && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={close}
        >
          <h2>
            {job ? id : "New delivery"}
            <button onClick={close} aria-label="Close">
              <X />
            </button>
          </h2>
          <form onSubmit={submit}>
            {job ? (
              <>
                <h3>
                  {job.pickup} → {job.drop}
                </h3>
                {job.recipient} · GH₵ {job.fee} · {job.rider || "Unassigned"}
                {stages.map((s, i) => (
                  <p key={s} className={job.events[i] ? "done" : ""}>
                    {job.events[i] ? <CheckCheck /> : <Clock3 />}
                    {s}
                    <span>
                      {job.events[i] &&
                        new Date(job.events[i]).toLocaleString("en-GB", {
                          timeZone: "UTC",
                          dateStyle: "medium",
                          timeStyle: "short",
                        }) + " GMT"}
                    </span>
                  </p>
                ))}
              </>
            ) : (
              <>
                {["Recipient", "Pickup", "Drop"].map((s) => (
                  <label key={s}>
                    {s === "Drop" ? "Drop-off" : s}
                    <input required maxLength={70} name={s.toLowerCase()} />
                  </label>
                ))}
                <label>
                  Delivery fee (GH₵)
                  <input
                    type="number"
                    step=".01"
                    min=".01"
                    max="10000"
                    name="fee"
                    required
                  />
                </label>
              </>
            )}
            {!job?.rider && (
              <label>
                Rider
                <select name="rider" required={!!job}>
                  <option value="">
                    {job ? "Choose rider" : "Assign later"}
                  </option>
                  {riders.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            {(!job || stage(job) < 3) && (
              <button disabled={busy} className="cta">
                {job
                  ? ["Assign rider", "Confirm pickup", "Mark delivered"][
                      stage(job)
                    ]
                  : "Create delivery"}
              </button>
            )}
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
