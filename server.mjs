import express from "express";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
const db = new DatabaseSync(process.env.DB_FILE || "dispatch.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, body TEXT NOT NULL)",
);
const save = db.prepare("INSERT OR REPLACE INTO jobs VALUES (?,?)");
const riders = ["Kojo Mensah", "Ama Asare", "Yaw Owusu", "Nana Adjei"];
function create(
  { pickup, drop, recipient, fee, rider },
  date = Date.now(),
  stage = rider ? 1 : 0,
) {
  let id;
  do {
    id = "SD-" + randomUUID().slice(0, 8).toUpperCase();
  } while (db.prepare("SELECT id FROM jobs WHERE id=?").get(id));
  const job = {
    id,
    token: randomUUID(),
    pickup,
    drop,
    recipient,
    fee,
    rider,
    events: Array.from(
      { length: stage + 1 },
      (_, i) => date - (stage - i) * 600000,
    ),
  };
  save.run(id, JSON.stringify(job));
  return job;
}
if (!db.prepare("select id from jobs limit 1").get()) {
  const areas = [
    "Osu",
    "East Legon",
    "Tema",
    "Airport City",
    "Spintex",
    "Adabraka",
    "Labone",
    "Cantonments",
    "Madina",
  ];
  const names = [
    "Esi Quaye",
    "Kwame Boateng",
    "Adwoa Badu",
    "Kofi Marfo",
    "Yaa Asante",
    "Akua Ofori",
    "Fiifi Nartey",
  ];
  let j = 0;
  [6, 11, 8, 14, 9, 16, 10].forEach((n, d) => {
    for (let i = 0; i < n; i++, j++) {
      const stage = d === 6 ? [3, 3, 2, 1, 2, 0, 3, 1, 0, 2][i] : 3;
      create(
        {
          pickup: areas[j % 9],
          drop: areas[(j + 2 + (j % 6)) % 9],
          recipient: names[j % 7],
          fee: 25 + (j % 8) * 5,
          rider: stage ? riders[j % 4] : "",
        },
        Date.now() - (6 - d) * 86400000 - (n - i) * 60000,
        stage,
      );
    }
  });
}
db.exec("CREATE TABLE IF NOT EXISTS paused(name TEXT PRIMARY KEY)");
for (const row of db.prepare("SELECT body FROM jobs").all()) {
  const j = JSON.parse(row.body);
  if (!j.token) save.run(j.id, JSON.stringify({ ...j, token: randomUUID() }));
}
const available = (name) =>
  riders.includes(name) &&
  !db.prepare("SELECT name FROM paused WHERE name=?").get(name);
const app = express();
app.use(express.static("public"), express.json({ limit: "4kb" }));
app.get("/track/:id/:token", (req, res) => {
  const row = db.prepare("select body from jobs where id=?").get(req.params.id);
  const j = row && JSON.parse(row.body);
  if (!j || j.token !== req.params.token) return res.sendStatus(404);
  res.set("Cache-Control", "no-store").json({ id: j.id, events: j.events });
});
app.put("/availability", (req, res) => {
  const { name, paused } = req.body || {};
  if (!riders.includes(name) || typeof paused !== "boolean")
    return res.sendStatus(400);
  db.prepare(
    paused
      ? "INSERT OR IGNORE INTO paused VALUES (?)"
      : "DELETE FROM paused WHERE name=?",
  ).run(name);
  res.sendStatus(204);
});
app.get("/jobs", (_, res) =>
  res.json({
    riders,
    paused: riders.filter((r) => !available(r)),
    jobs: db
      .prepare("select body from jobs")
      .all()
      .map((r) => JSON.parse(r.body))
      .sort((a, b) => b.events.at(-1) - a.events.at(-1)),
  }),
);
app.post("/jobs", (req, res) => {
  const j = req.body || {};
  if (
    ![j.pickup, j.drop, j.recipient].every(
      (s) => typeof s === "string" && s.trim() && s.length <= 70,
    ) ||
    j.pickup.trim().toLowerCase() === j.drop.trim().toLowerCase() ||
    !Number.isFinite(j.fee) ||
    j.fee <= 0 ||
    j.fee > 10000 ||
    (j.rider !== "" && !available(j.rider))
  )
    return res.sendStatus(400);
  res.status(201).json(create(j));
});
app.patch("/jobs/:id", (req, res) => {
  const row = db.prepare("select body from jobs where id=?").get(req.params.id);
  if (!row) return res.sendStatus(404);
  const job = JSON.parse(row.body);
  if (req.body?.version !== job.events.length || job.events.length >= 4)
    return res.sendStatus(409);
  if (!job.rider) {
    if (!available(req.body.rider)) return res.sendStatus(400);
    job.rider = req.body.rider;
  }
  job.events.push(Date.now());
  save.run(job.id, JSON.stringify(job));
  res.json(job);
});
export const server = app.listen(process.env.PORT || 3310, "127.0.0.1");
