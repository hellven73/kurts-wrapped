import type { RecordChoices } from "./records";
import { useEffect, useState } from "react";
import { type Student, achievements } from "./data";
import { TOTAL_TESTS, PERFECT } from "./config";
import {
  api,
  socialAvailable,
  publicResult,
  defaultVisibility,
  publish,
  revoke,
  storedPublication,
  type Visibility,
} from "./social";
import {
  shareCard,
  CARD_SIZES,
  type CardFormat,
  type CardDesign,
} from "./shareCard";
import { CARD_DESIGNS, CARD_PALETTES, type CardPalette } from "./cardStyles";
import { download } from "./export";
export function SocialPanel({
  student,
  glitchUnlocked = false,
  onChoices,
}: {
  student: Student;
  glitchUnlocked?: boolean;
  onChoices?: (choices: RecordChoices) => void;
}) {
  const [visibility, setVisibility] = useState(defaultVisibility),
    [format, setFormat] = useState<CardFormat>("square"),
    [design, setDesign] = useState<CardDesign>("poster"),
    [palette, setPalette] = useState<CardPalette>("auto"),
    [preview, setPreview] = useState(""),
    [blob, setBlob] = useState<Blob | null>(null),
    [saved, setSaved] = useState(storedPublication),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  useEffect(() => {
    setBlob(null);
    let live = true,
      url = "";
    void shareCard(publicResult(student, visibility), format, design, palette)
      .then((b) => {
        if (live) {
          url = URL.createObjectURL(b);
          setPreview(url);
          setBlob(b);
        }
      })
      .catch((e) => setMessage(e.message));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [student, visibility, format, design, palette]);
  useEffect(() => {
    onChoices?.({
      shareFormat: format,
      shareDesign: design,
      sharePalette: palette,
      shareVisibility: visibility,
    });
  }, [format, design, palette, visibility, onChoices]);
  const task = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const copy = () =>
    task(async () => {
      if (!saved) throw new Error("Publish a result link first.");
      await navigator.clipboard.writeText(saved.url);
      setMessage("Link copied. Paste it into Discord or a message.");
    });
  return (
    <section className="social-studio" aria-label="Share studio">
      <div className="studio-heading">
        <span>YOUR YEAR, TO KEEP</span>
        <h2>Make it shareable.</h2>
      </div>
      <p>
        Choose exactly what appears on your card and published result.
        Detentions stay private unless you select them. Personality titles and
        achievements can imply a clean record.
      </p>
      <fieldset className="share-fields" disabled={busy}>
        <legend>What to include</legend>
        {(Object.keys(visibility) as (keyof Visibility)[]).map((key) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={visibility[key]}
              onChange={(e) =>
                setVisibility({ ...visibility, [key]: e.target.checked })
              }
            />
            {
              {
                name: "Display name",
                passed: "Tests passed",
                rate: "Pass percentage",
                personality: "Personality",
                achievements: "Achievements",
                detentions: "Detentions",
              }[key]
            }
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="status-preset"
        aria-pressed={format === "portrait"}
        onClick={() => {
          setFormat("portrait");
          setVisibility((v) => ({
            ...v,
            rate: false,
            achievements: false,
            detentions: false,
          }));
        }}
      >
        <span>
          WhatsApp Status <small>Full-screen · 9:16</small>
        </span>
        <span aria-hidden="true">↗</span>
      </button>
      {format === "portrait" && (
        <p className="status-hint">
          Save the image, then add it in WhatsApp → Updates → My Status. Space
          at the top and bottom keeps your text clear of the app controls.
        </p>
      )}
      <div className="studio-settings">
        <label>
          Card format
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as CardFormat)}
          >
            <option value="square">Square</option>
            <option value="portrait">WhatsApp Status (9:16)</option>
            <option value="landscape">Landscape</option>
          </select>
          <small>{CARD_SIZES[format].join(" × ")} PNG</small>
        </label>
        <label>
          Card design
          <select
            value={design}
            onChange={(e) => setDesign(e.target.value as CardDesign)}
          >
            {CARD_DESIGNS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="palette-picker">
        <legend>
          Colour{" "}
          <span>{CARD_PALETTES.find((p) => p.id === palette)?.name}</span>
        </legend>
        <div>
          {CARD_PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-label={p.name + " palette"}
              aria-pressed={palette === p.id}
              title={p.name}
              style={{
                background:
                  "linear-gradient(135deg, " +
                  p.ink +
                  " 0% 50%, " +
                  p.bg +
                  " 50%)",
              }}
              onClick={() => setPalette(p.id)}
            />
          ))}
        </div>
      </fieldset>
      <div className="design-strip" role="group" aria-label="Card layouts">
        {CARD_DESIGNS.map((d, i) => (
          <button
            type="button"
            key={d.id}
            className={"layout-tile layout-" + d.id}
            aria-pressed={design === d.id}
            onClick={() => setDesign(d.id)}
          >
            <span aria-hidden="true">
              {["Aa", "20", "◎", "◒", "▥", "Aa", "≈", "+"][i]}
            </span>
            {d.name}
          </button>
        ))}
      </div>
      {preview && (
        <img
          className="share-preview"
          src={preview}
          alt="Preview of your selected share card"
        />
      )}
      <div className="studio-actions">
        <button
          className="primary"
          disabled={!blob || busy}
          onClick={() => blob && download(blob, `kurts-wrapped-${format}.png`)}
        >
          Download share card
        </button>
        <button
          className="outline"
          disabled={!blob || busy}
          onClick={() =>
            void task(async () => {
              const f = new File([blob!], "kurts-wrapped.png", {
                type: "image/png",
              });
              if (navigator.canShare?.({ files: [f] }))
                await navigator.share({ files: [f], title: "Kurt’s Wrapped" });
              else {
                download(blob!, "kurts-wrapped.png");
                setMessage(
                  "Image downloaded. Attach it in Discord or WhatsApp.",
                );
              }
            })
          }
        >
          Share image
        </button>
      </div>
      <details className="publishing">
        <summary>Publish a result link</summary>
        <p>
          Publishing sends your counts for validation. Only the selected fields
          appear publicly; detentions are not stored unless selected. You can
          revoke your link here on this device. Save your removal key if you
          need to manage it elsewhere.
        </p>
        {!socialAvailable && (
          <p className="service-notice">
            Live result links are awaiting backend setup. Cards and your film
            work now.
          </p>
        )}
        <button
          className="primary"
          disabled={busy || !socialAvailable}
          onClick={() =>
            void task(async () => {
              const r = await publish(student, visibility);
              setSaved(r);
              setMessage(
                "Published. Updating this result revokes its previous link.",
              );
            })
          }
        >
          {busy
            ? "Working…"
            : saved
              ? "Update published result"
              : "Publish selected result"}
        </button>
        {saved && (
          <>
            <a
              className="published-url"
              href={saved.url}
              target="_blank"
              rel="noreferrer"
            >
              Open your shared result ↗
            </a>
            <div className="studio-actions">
              <button className="outline" onClick={copy}>
                Copy result link
              </button>
              <a
                className="outline"
                href={`https://wa.me/?text=${encodeURIComponent("My Kurt’s Wrapped " + saved.url)}`}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
              <button className="outline" onClick={copy}>
                Copy for Discord
              </button>
              <button
                className="outline"
                onClick={() =>
                  void task(async () => {
                    if (navigator.share)
                      await navigator.share({
                        url: saved.url,
                        title: "My Kurt’s Wrapped",
                      });
                    else await navigator.clipboard.writeText(saved.url);
                  })
                }
              >
                Share link
              </button>
            </div>
            <button
              className="text-button"
              disabled={busy}
              onClick={() =>
                void task(async () => {
                  await revoke();
                  setSaved(null);
                  setMessage("Result revoked.");
                })
              }
            >
              Revoke result link
            </button>
            <button
              className="text-button"
              onClick={() => {
                const token = localStorage.getItem("kw-owner-v1");
                if (token)
                  download(
                    new Blob([JSON.stringify({ id: saved.id, owner: token })], {
                      type: "application/json",
                    }),
                    "kurts-wrapped-removal-key.json",
                  );
              }}
            >
              Save private removal key
            </button>
          </>
        )}
      </details>
      {socialAvailable && (
        <label className="restore-key">
          Restore a private removal key
          <input
            type="file"
            accept="application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              void task(async () => {
                if (f.size > 2048) throw new Error("Invalid removal key.");
                const key = JSON.parse(await f.text());
                if (
                  !/^[a-f\d]{64}$/i.test(key.owner) ||
                  !/^[a-f\d-]{36}$/i.test(key.id)
                )
                  throw new Error("Invalid removal key.");
                localStorage.setItem("kw-owner-v1", key.owner);
                const r = {
                  id: key.id,
                  url: `${location.origin}${location.pathname}#id=${key.id}`,
                };
                localStorage.setItem("kw-publication-v1", JSON.stringify(r));
                setSaved(r);
                setMessage(
                  "Removal key restored. You can revoke this link now.",
                );
              });
            }}
          />
        </label>
      )}
      <details className="unlocked">
        <summary>Your unlocked achievements</summary>
        <ul>
          {[
            ...achievements(student),
            ...(glitchUnlocked ? ["SIGNAL FOUND · The Glitch"] : []),
          ].map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </details>
      <p role="status" className="studio-message">
        {message}
      </p>
    </section>
  );
}
