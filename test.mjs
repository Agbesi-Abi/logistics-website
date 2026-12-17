import { once } from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
process.env.PORT = "0";
process.env.DB_FILE = ":memory:";
const { server } = await import("./server.mjs");
if (!server.listening) await once(server, "listening");
test("Dispatch, prevent duplicates and retain history", async (t) => {
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port + "/jobs";
  const send = (url, body, method = "POST") =>
    fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const parcel = {
    pickup: "Osu",
    drop: "Tema",
    recipient: "Test",
    fee: 20,
    rider: "",
  };
  assert.equal((await send(base, { ...parcel, fee: -1 })).status, 400);
  const job = await (await send(base, parcel)).json();
  const update = (version, rider) =>
    send(base + "/" + job.id, { version, rider }, "PATCH");
  assert.equal((await update(1, "Unknown")).status, 400);
  const { riders } = await (await fetch(base)).json();
  assert.equal((await update(1, riders[0])).status, 200);
  assert.equal((await update(1, riders[1])).status, 409);
  for (const n of [2, 3]) assert.equal((await update(n)).status, 200);
  assert.equal((await update(4)).status, 409);
  const { jobs } = await (await fetch(base)).json();
  const saved = jobs.find((j) => j.id === job.id);
  assert.equal(saved.events.length, 4);
  assert.equal(saved.rider, riders[0]);
});
