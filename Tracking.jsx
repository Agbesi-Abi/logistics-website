import React, { useState, useEffect } from "react";
import { Box, Check, Clock3, ArrowUpRight } from "lucide-react";
export function Tracking({ stages }) {
  const [data, set] = useState(null),
    [error, fail] = useState("");
  useEffect(() => {
    let live = true;
    async function refresh() {
      try {
        const key = new URLSearchParams(location.search).get("track");
        if (!/^(?:PL|SD)-[A-F0-9]{8}\/[a-f0-9-]{36}$/.test(key)) throw Error();
        const r = await fetch("/track/" + key);
        if (!r.ok) throw Error();
        const j = await r.json();
        if (live) {
          set(j);
          fail("");
        }
      } catch {
        if (live)
          fail("Tracking unavailable. Check the link or try again shortly.");
      }
    }
    refresh();
    const interval = setInterval(refresh, 10000);
    return () => {
      live = false;
      clearInterval(interval);
    };
  }, []);
  const step = data?.events.length - 1;
  return (
    <div className="tracker">
      <strong>
        <i>
          <Box />
        </i>
        ParcelLane
      </strong>
      <article>
        <small>PARCEL TRACKING　 /　 ACCRA</small>
        {error && <p role="alert">{error}</p>}
        {data ? (
          <>
            <h1 aria-live="polite">{stages[step]}</h1>
            <p>{data.id}</p>
            <h3>
              {
                [
                  "Your pickup is in the queue.",
                  "A rider has been assigned.",
                  "Your parcel has been picked up.",
                  "Your parcel has been delivered.",
                ][step]
              }
            </h3>
            {stages.map((s, i) => (
              <div
                key={s}
                className={"milestone " + (i <= step ? "reached" : "")}
              >
                <i>{i <= step ? <Check /> : <Clock3 />}</i>
                <div>
                  <b>{s}</b>
                  {i <= step && (
                    <p>
                      {new Date(data.events[i]).toLocaleString("en-GB", {
                        timeZone: "UTC",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      GMT
                    </p>
                  )}
                </div>
              </div>
            ))}
          </>
        ) : (
          !error && "Loading…"
        )}
        <p>Demo parcel · Checks for updates every 10 seconds</p>
      </article>
    </div>
  );
}
export function TrackingLink({ job }) {
  const url = "?track=" + job.id + "/" + job.token;
  return (
    <a
      className="trackLink"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      Customer tracking view <ArrowUpRight />
    </a>
  );
}
