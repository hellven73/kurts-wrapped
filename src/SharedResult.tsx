import { useEffect, useState } from "react";
import { api, type Published } from "./social";
import { shareCard } from "./shareCard";
import { download } from "./export";
import { SharedVideo } from "./SharedVideo";
export function SharedResult({
  id,
  onCreate,
}: {
  id: string;
  onCreate: () => void;
}) {
  const [result, setResult] = useState<Published | null>(null),
    [error, setError] = useState("");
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
  return (
    <main className="shared-page">
      <a className="shared-brand" href={import.meta.env.BASE_URL}>
        KURT’S / WRAPPED ’26
      </a>
      {error ? (
        <>
          <h1>This result isn’t available.</h1>
          <p role="alert">{error}</p>
          <button className="primary" onClick={onCreate}>
            Create my Wrapped
          </button>
        </>
      ) : !result ? (
        <p role="status">Loading the shared result…</p>
      ) : (
        <section className="shared-watch">
          <SharedVideo result={result} />
          <div className="shared-copy">
            <div className="eyebrow">SHARED FILM · READ ONLY</div>
            <h1>
              {result.name ? `${result.name}’s year.` : "A year at Kurt’s."}
            </h1>
            <p>
              Their numbers. Their soundtrack. Watch the film, or make one of
              your own.
            </p>
            <p className="shared-privacy-note">
              Only selected results appear. Hidden answers and statistics stay
              private.
            </p>
            <div className="studio-actions">
              <button className="primary" onClick={onCreate}>
                Create my Wrapped
              </button>
              <button
                className="outline"
                onClick={() =>
                  void shareCard(result, "square", "poster")
                    .then((b) => download(b, "shared-wrapped.png"))
                    .catch((e) => setError(e.message))
                }
              >
                Download card
              </button>
            </div>
            <details className="shared-details">
              <summary>Shared statistics</summary>
              <dl className="shared-stats">
                {result.passed !== undefined && (
                  <div>
                    <dt>Tests passed</dt>
                    <dd>
                      {result.passed}/{result.total}
                    </dd>
                  </div>
                )}
                {result.rate !== undefined && (
                  <div>
                    <dt>Pass percentage</dt>
                    <dd>{result.rate}%</dd>
                  </div>
                )}
                {result.detentions !== undefined && (
                  <div>
                    <dt>Detentions</dt>
                    <dd>{result.detentions}</dd>
                  </div>
                )}
                {result.personality && (
                  <div>
                    <dt>Personality</dt>
                    <dd>{result.personality}</dd>
                  </div>
                )}
              </dl>
              {result.achievements?.length ? (
                <ul>
                  {result.achievements.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              ) : null}
            </details>
          </div>
        </section>
      )}
      <small>
        Unofficial, self-reported results. Unaffiliated with Kurt’s Mathematics
        Centre.
      </small>
    </main>
  );
}
