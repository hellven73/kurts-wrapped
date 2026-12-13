import { formatRate, personality, achievements } from "./data";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { adminRequest, recordsCSV, type AdminRow } from "./records";
import { socialAvailable } from "./social";
import { TOTAL_TESTS, YEAR } from "./config";
import { download } from "./export";
export function Administration() {
  const [password, setPassword] = useState(""),
    [token, setToken] = useState(""),
    [expiry, setExpiry] = useState(0),
    [rows, setRows] = useState<AdminRow[]>([]),
    [total, setTotal] = useState(0),
    [page, setPage] = useState(0),
    [query, setQuery] = useState(""),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false),
    [refreshing, setRefreshing] = useState(false),
    [error, setError] = useState(""),
    [selected, setSelected] = useState<AdminRow | null>(null),
    [confirmDelete, setConfirmDelete] = useState<string | null>(null),
    [notice, setNotice] = useState(""),
    [revision, setRevision] = useState(0);
  const requestVersion = useRef(0),
    pendingReads = useRef(0),
    busyRef = useRef(false),
    loadedRef = useRef(false);
  busyRef.current = busy;
  const clear = () => {
    setBusy(false);
    setRefreshing(false);
    requestVersion.current++;
    setToken("");
    setPassword("");
    setRows([]);
    setSelected(null);
    setConfirmDelete(null);
    setTotal(0);
    setLoaded(false);
    loadedRef.current = false;
    setExpiry(0);
  };
  const fail = (e: unknown) => {
    const message = e instanceof Error ? e.message : "Request failed.";
    setError(message);
    if (/session|sign in|unauthori/i.test(message)) clear();
  };
  const login = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await adminRequest("admin-login", undefined, { password });
      setPassword("");
      setToken(r.session);
      setExpiry(r.expires);
      setPage(0);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (!token) return;
    let live = true;
    const version = ++requestVersion.current;
    const timer = setTimeout(() => {
      if (!loadedRef.current) setBusy(true);
      setRefreshing(true);
      pendingReads.current++;
      void adminRequest("admin-list", token, { page, query })
        .then((r) => {
          if (live && version === requestVersion.current) {
            loadedRef.current = true;
            setLoaded(true);
            setRows(r.rows);
            setSelected((previous) =>
              previous
                ? (r.rows.find((row: AdminRow) => row.id === previous.id) ??
                  previous)
                : null,
            );
            setTotal(r.total);
            setError("");
          }
        })
        .catch((e) => {
          if (live) fail(e);
        })
        .finally(() => {
          pendingReads.current--;
          if (live) {
            setBusy(false);
            setRefreshing(false);
          }
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [token, page, query, revision]);
  useEffect(() => {
    if (!token) return;
    const timeout = setTimeout(
      () => {
        clear();
        setNotice("Your session expired. Sign in again.");
      },
      Math.max(0, expiry - Date.now()),
    );
    return () => clearTimeout(timeout);
  }, [token, expiry]);
  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => {
      if (!document.hidden && !busyRef.current && pendingReads.current === 0)
        setRevision((n) => n + 1);
    }, 2000);
    return () => clearInterval(timer);
  }, [token]);
  const logout = async () => {
    const old = token;
    clear();
    setError("");
    try {
      await adminRequest("admin-logout", old);
    } catch {
      setNotice(
        "Signed out on this device. Any remaining server session expires within 30 minutes.",
      );
    }
  };
  const remove = async (id: string) => {
    setBusy(true);
    setError("");
    try {
      await adminRequest("admin-delete", token, { id });
      setSelected(null);
      setConfirmDelete(null);
      setRevision(revision + 1);
      setNotice("Record permanently deleted.");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  const exportAll = async () => {
    setBusy(true);
    setError("");
    try {
      const all: AdminRow[] = [];
      let p = 0,
        target = 1;
      while (all.length < target) {
        const r = await adminRequest("admin-list", token, {
          page: p,
          query,
          limit: 100,
        });
        all.push(...r.rows);
        target = r.total;
        if (!r.rows.length) break;
        setNotice(`Preparing ${all.length} of ${target} records…`);
        p++;
      }
      download(
        new Blob(["\ufeff" + recordsCSV(all)], {
          type: "text/csv;charset=utf-8",
        }),
        `kurts-wrapped-${YEAR}-private-records.csv`,
      );
      setNotice(`${all.length} records exported.`);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="admin-page">
      <header className="admin-header">
        <a href={import.meta.env.BASE_URL} className="admin-brand">
          KURT’S / WRAPPED ’26
        </a>
        <span>ADMINISTRATION</span>
        {token && (
          <button className="outline" onClick={() => void logout()}>
            Sign out
          </button>
        )}
      </header>
      {!token ? (
        <section className="admin-login">
          <span className="eyebrow">PRIVATE ACCESS</span>
          <h1>Administration.</h1>
          <p>Named results and choices shared with the site owner.</p>
          {!socialAvailable && (
            <p className="service-notice">
              The private backend is not connected yet. No student records can
              be loaded.
            </p>
          )}
          <form onSubmit={login}>
            <label>
              Admin password
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                maxLength={128}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={busy}
              />
            </label>
            <button
              className="primary"
              disabled={busy || !socialAvailable || !password}
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="admin-title">
            <div>
              <span className="eyebrow">{YEAR} / PRIVATE RECORDS</span>
              <h1>Student results.</h1>
              <p>
                {loaded ? `${total} saved records` : "Loading saved records…"} ·
                only students who chose to save are included.
              </p>
            </div>
            <button
              className="outline"
              disabled={busy || !total}
              onClick={() => void exportAll()}
            >
              Export filtered CSV
            </button>
          </section>
          <div className="admin-tools">
            <label>
              Search names
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                maxLength={32}
                placeholder="Name or nickname"
              />
            </label>
            <button
              className="outline"
              disabled={busy}
              onClick={() => setRevision(revision + 1)}
            >
              Refresh
            </button>
            <span>
              {!loaded
                ? "Loading records…"
                : `Page ${page + 1} of ${Math.max(1, Math.ceil(total / 25))}`}
            </span>
          </div>
          <div className="admin-table-wrap" aria-busy={busy || refreshing}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Tests passed</th>
                  <th>Detentions</th>
                  <th>Soundtrack</th>
                  <th>Last saved</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.payload.name}</th>
                    <td>
                      {r.payload.passed}/{TOTAL_TESTS}
                    </td>
                    <td>{r.payload.detentions}</td>
                    <td>{r.choices.music ?? r.payload.music ?? "trailer"}</td>
                    <td>
                      {new Date(r.updated_at).toLocaleString("en-AU", {
                        timeZone: "Australia/Sydney",
                      })}
                    </td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => {
                          setSelected(r);
                          setConfirmDelete(null);
                        }}
                      >
                        View record
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && loaded && !busy && (
              <p className="admin-empty">
                {query
                  ? "No matching records."
                  : "No students have saved their results yet."}
              </p>
            )}
          </div>
          <nav className="admin-pagination" aria-label="Record pages">
            <button
              className="outline"
              disabled={busy || page === 0}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <button
              className="outline"
              disabled={busy || (page + 1) * 25 >= total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </nav>
        </>
      )}
      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="admin-notice">
          {notice}
        </p>
      )}
      {selected && (
        <section className="admin-detail" aria-label="Selected student record">
          <div className="admin-detail-heading">
            <h2>{selected.payload.name}</h2>
            <button className="outline" onClick={() => setSelected(null)}>
              Close details
            </button>
          </div>
          <dl>
            <div>
              <dt>Pass percentage</dt>
              <dd>{formatRate(selected.payload)}</dd>
            </div>
            <div>
              <dt>Personality</dt>
              <dd>{personality(selected.payload).title}</dd>
            </div>
            <div>
              <dt>Achievements</dt>
              <dd>{achievements(selected.payload).join(" · ")}</dd>
            </div>
            {Object.entries(selected.payload).map(([k, v]) => (
              <div key={k}>
                <dt>
                  {(
                    {
                      name: "Name",
                      passed: "Tests passed",
                      attempted: "Tests attempted",
                      detentions: "Detentions",
                      passStreak: "Passing streak",
                      failStreak: "Failing streak",
                      teacher: "Favourite teacher",
                      topic: "Hardest topic",
                      achievement: "Biggest achievement",
                      funny: "Funniest moment",
                      message: "Personal message",
                      custom: "Custom statistics",
                      music: "Soundtrack",
                    } as Record<string, string>
                  )[k] ?? k}
                </dt>
                <dd>
                  {Array.isArray(v)
                    ? v.map((x, i) => (
                        <p key={i}>
                          {x.label}: {x.value}
                        </p>
                      ))
                    : String(v ?? "Not entered")}
                </dd>
              </div>
            ))}
          </dl>
          <h3>Selected options</h3>
          <dl>
            {Object.entries(selected.choices).map(([k, v]) => (
              <div key={k}>
                <dt>{k.replace(/([A-Z])/g, " $1")}</dt>
                <dd>
                  {typeof v === "object"
                    ? Object.entries(v ?? {}).map(([key, value]) => (
                        <span className="admin-choice" key={key}>
                          {key}: {value ? "included" : "hidden"}
                        </span>
                      ))
                    : typeof v === "boolean"
                      ? v
                        ? "Yes"
                        : "No"
                      : String(v)}
                </dd>
              </div>
            ))}
          </dl>
          <p className="admin-consent-proof">
            Student consent recorded: {selected.consent_version}. Updated{" "}
            {new Date(selected.updated_at).toLocaleString("en-AU", {
              timeZone: "Australia/Sydney",
            })}
            .
          </p>
          {confirmDelete === selected.id ? (
            <div className="admin-delete-confirm">
              <p>Permanently delete this student’s private record?</p>
              <button
                className="outline"
                disabled={busy}
                onClick={() => void remove(selected.id)}
              >
                Confirm permanent deletion
              </button>
              <button
                className="text-button"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              className="text-button admin-danger"
              disabled={busy}
              onClick={() => setConfirmDelete(selected.id)}
            >
              Delete private record
            </button>
          )}
        </section>
      )}
      <footer>
        Private student data. Keep exports confidential. Signing out clears this
        page’s loaded records.
      </footer>
    </main>
  );
}
