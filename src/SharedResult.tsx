import { useEffect, useState } from "react";
import { api, replayStudent, type Published } from "./social";
import { shareCard } from "./shareCard";
import { download } from "./export";
import type { Student } from "./data";
export function SharedResult({
  id,
  onCreate,
  onReplay,
}: {
  id: string;
  onCreate: () => void;
  onReplay: (s: Student) => void;
}) {
  const [result, setResult] = useState<Published | null>(null),
    [error, setError] = useState(""),
    [run, setRun] = useState(0),
    [playing, setPlaying] = useState(false),
    [part, setPart] = useState(0);
  useEffect(() => {
    let live = true;
    void api(`/result?id=${encodeURIComponent(id)}`)
      .then((r) => {
        if (live) setResult(r);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [id]);
  const r = result,
    frames = r
      ? [
          r.name ?? "A year at Kurt’s",
          ...(r.passed !== undefined
            ? [`${r.passed}/${r.total} tests passed`]
            : []),
          ...(r.rate !== undefined ? [`${r.rate}% pass percentage`] : []),
          ...(r.detentions !== undefined ? [`${r.detentions} detentions`] : []),
          ...(r.personality ? [r.personality] : []),
          ...(r.achievements ?? []),
          "You came. You calculated. You survived.",
        ]
      : [];
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () =>
        setPart((n) => {
          if (n >= frames.length - 1) {
            setPlaying(false);
            return n;
          }
          return n + 1;
        }),
      2400,
    );
    return () => clearInterval(timer);
  }, [playing, frames.length, run]);
  return (
    <main className="shared-page">
      <a className="shared-brand" href="./">
        KURT’S / WRAPPED ’26
      </a>
      {error ? (
        <>
          <h1>This result isn’t available.</h1>
          <p role="alert">{error}</p>
        </>
      ) : !r ? (
        <p role="status">Loading the shared result…</p>
      ) : (
        <>
          <div className="eyebrow">
            SHARED RESULT · SELF-REPORTED · READ ONLY
          </div>
          <h1>{r.name ?? "A year at Kurt’s"}</h1>
          <p>Only the fields selected by the creator appear here.</p>
          {playing ? (
            <div className="shared-highlight" key={`${run}-${part}`}>
              <span>
                {String(part + 1).padStart(2, "0")} / {frames.length}
              </span>
              <strong>{frames[part]}</strong>
              <button className="outline" onClick={() => setPlaying(false)}>
                Close highlights
              </button>
            </div>
          ) : (
            <dl className="shared-stats">
              {r.passed !== undefined && (
                <div>
                  <dt>Tests passed</dt>
                  <dd>
                    {r.passed}/{r.total}
                  </dd>
                </div>
              )}
              {r.rate !== undefined && (
                <div>
                  <dt>Pass percentage</dt>
                  <dd>{r.rate}%</dd>
                </div>
              )}
              {r.detentions !== undefined && (
                <div>
                  <dt>Detentions</dt>
                  <dd>{r.detentions}</dd>
                </div>
              )}
              {r.personality && (
                <div>
                  <dt>Personality</dt>
                  <dd>{r.personality}</dd>
                </div>
              )}
            </dl>
          )}
          {r.achievements?.length && (
            <ul>
              {r.achievements.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
          <div className="studio-actions">
            <button
              className="primary"
              onClick={() => {
                const s = replayStudent(r);
                if (s) onReplay(s);
                else {
                  setPart(0);
                  setRun(run + 1);
                  setPlaying(true);
                }
              }}
            >
              {replayStudent(r)
                ? "Replay shared Wrapped"
                : "Replay shared highlights"}
            </button>
            <button
              className="outline"
              onClick={() =>
                void shareCard(r, "square", "poster")
                  .then((b) => download(b, "shared-wrapped.png"))
                  .catch((e) => setError(e.message))
              }
            >
              Download card
            </button>
          </div>
        </>
      )}
      <div className="studio-actions">
        <button className="primary" onClick={onCreate}>
          Create my Wrapped
        </button>
      </div>
      <small>Unofficial and unaffiliated with Kurt’s Mathematics Centre.</small>
    </main>
  );
}
