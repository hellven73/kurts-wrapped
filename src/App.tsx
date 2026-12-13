import { Administration } from "./Administration";
import {
  saveResponse,
  withdrawResponse,
  hasPrivateRecord,
  type RecordChoices,
} from "./records";
import { socialAvailable } from "./social";
import { SocialPanel } from "./SocialPanel";
import { SharedResult } from "./SharedResult";
import { TAGLINE, WEEKS } from "./config";
import { MUSIC_STYLES, type MusicStyle } from "./music";
import {
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Plus,
  Minus,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  RotateCcw,
  SkipForward,
  Download,
  Share2,
  X,
  Check,
  LoaderCircle,
  ShieldCheck,
  AudioLines,
  Sparkles,
  Settings2,
  ChevronDown,
} from "lucide-react";
import gsap from "gsap";
import {
  emptyStudent,
  TOTAL_TESTS,
  example,
  validate,
  rate,
  formatRate,
  personality,
  achievements,
  shortName,
  type Student,
} from "./data";
import { Director, scenesFor } from "./director";
import { prepareFonts } from "./fonts";
import { SoundPlayer, soundtrack } from "./audio";
import { download, formats, renderVideo, type ExportFormat } from "./export";
const cx = (...s: (string | false | undefined)[]) =>
  s.filter(Boolean).join(" ");
const IconArrow = () => <ArrowUpRight size={21} />;
function Brand({ onHome }: { onHome?: () => void }) {
  return (
    <a
      className="brand"
      href="#"
      onClick={(e) => {
        if (onHome) {
          e.preventDefault();
          onHome();
        }
      }}
      aria-label="Kurt's Wrapped home"
    >
      <span className="brand-symbol">
        k<span>✳</span>
      </span>
      <span>
        KURT’S
        <br />
        <b>WRAPPED ’26</b>
      </span>
    </a>
  );
}
function HeroArt({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const d = new Director(
      c,
      { ...emptyStudent, name: "DEMO" },
      false,
      reduced,
    );
    let raf = 0;
    const start = performance.now();
    const draw = () => {
      const t = reduced ? 3 : (performance.now() - start) / 1000;
      c.width = 720;
      c.height = 800;
      const ctx = d.ctx;
      ctx.save();
      ctx.scale(720 / 540, 800 / 960);
      d.background(t, "personality");
      ctx.restore();
      ctx.save();
      ctx.scale(720 / 540, 800 / 650);
      d.mesh(t, 315, 1.25);
      ctx.restore();
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      d.dispose();
    };
  }, [reduced]);
  return (
    <div
      className="hero-art"
      onPointerMove={(e) => {
        if (reduced || e.pointerType === "touch") return;
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--tilt-y",
          `${((e.clientX - box.left) / box.width - 0.5) * 7}deg`,
        );
        e.currentTarget.style.setProperty(
          "--tilt-x",
          `${-((e.clientY - box.top) / box.height - 0.5) * 5}deg`,
        );
        e.currentTarget.style.setProperty(
          "--light-x",
          `${((e.clientX - box.left) / box.width) * 100}%`,
        );
        e.currentTarget.style.setProperty(
          "--light-y",
          `${((e.clientY - box.top) / box.height) * 100}%`,
        );
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.setProperty("--tilt-x", "0deg");
        e.currentTarget.style.setProperty("--tilt-y", "0deg");
      }}
      aria-label="A rotating chrome mathematical knot inside a purple light field"
    >
      <div className="art-grid" />
      <div className="art-top">
        <span>WRAPPED / 2026</span>
        <ArrowUpRight size={24} />
      </div>
      <span className="year-outline">26</span>
      <canvas ref={ref} width="720" height="800" />
      <div className="poster-caption">
        <span>KURT’S MATHEMATICS CENTRE</span>
        <strong>
          A year in
          <br />
          your numbers.
        </strong>
      </div>
      <div className="art-bottom">
        <span>{TOTAL_TESTS} TESTS</span>
        <span>{WEEKS} WEEKS</span>
        <span>YOUR STORY</span>
      </div>
    </div>
  );
}
function Home({
  onCreate,
  onExample,
  reduced,
  setReduced,
}: {
  onCreate: () => void;
  onExample: () => void;
  reduced: boolean;
  setReduced: (v: boolean) => void;
}) {
  return (
    <>
      <header>
        <Brand />
        <div className="nav-right">
          <span className="edition">UNOFFICIAL STUDENT PROJECT</span>
          <button className="text-button" onClick={onCreate}>
            Make yours <IconArrow />
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">KURT’S WRAPPED — THE 2026 EDITION</div>
            <h1>
              YOUR YEAR.
              <br />
              BY THE
              <br />
              <span className="math-word">NUMBERS.</span>
            </h1>
            <p className="hero-tag">{TAGLINE}</p>
            <p className="hero-description">
              Your tests, detentions and everything in between.
              <br />
              Turn your year at Kurt’s into a film of your own.
            </p>
            <div className="hero-actions">
              <button className="primary" onClick={onCreate}>
                Make my Wrapped <ArrowUpRight size={22} />
              </button>
              <button className="outline" onClick={onExample}>
                <Play size={15} fill="currentColor" /> Watch an example
              </button>
            </div>
            <div className="privacy-line">
              <ShieldCheck size={15} />
              <span>No account. Choose what you save or share.</span>
            </div>
          </div>
          <HeroArt reduced={reduced} />
          <div className="hero-serial">
            KW—2026
            <br />
            AN UNOFFICIAL ORIGINAL
          </div>
        </section>
        <div className="year-index">
          <span>
            <b>{TOTAL_TESTS}</b> tests
          </span>
          <span>
            <b>{WEEKS}</b> weeks
          </span>
          <span>One year. Your version.</span>
        </div>
        <section className="how">
          <div>
            <span className="eyebrow">HOW IT WORKS</span>
            <h2>
              A year worth
              <br />
              <em>replaying.</em>
            </h2>
          </div>
          <div className="how-list">
            <article>
              <span>01</span>
              <div>
                <h3>Start with your numbers.</h3>
                <p>
                  Passes and detentions. Add a few memories if you’re feeling
                  it.
                </p>
              </div>
            </article>
            <article>
              <span>02</span>
              <div>
                <h3>Make it yours.</h3>
                <p>Choose a soundtrack. Add the moments you remember.</p>
              </div>
            </article>
            <article>
              <span>03</span>
              <div>
                <h3>Keep a copy.</h3>
                <p>
                  Save your video and share card. Only your selected results are
                  published.
                </p>
              </div>
            </article>
          </div>
        </section>
        <section className="closing">
          <span>TWENTY TESTS LATER.</span>
          <button onClick={onCreate}>
            Let’s see your year. <ArrowUpRight />
          </button>
        </section>
      </main>
      <Footer reduced={reduced} setReduced={setReduced} />
    </>
  );
}
function Footer({
  reduced,
  setReduced,
}: {
  reduced: boolean;
  setReduced: (v: boolean) => void;
}) {
  return (
    <footer>
      <div>
        <strong>KURT’S WRAPPED 2026</strong>
        <p>
          Unofficial, student-made entertainment. Unaffiliated with Kurt’s
          Mathematics Centre.
        </p>
      </div>
      <div className="footer-controls">
        <button onClick={() => setReduced(!reduced)} aria-pressed={reduced}>
          {reduced ? "Reduced motion on" : "Reduce motion"}
        </button>
        <a
          href="https://github.com/hellven73/kurts-wrapped"
          target="_blank"
          rel="noreferrer"
        >
          View source ↗
        </a>
      </div>
    </footer>
  );
}
function NumberField({
  label,
  value,
  onChange,
  max,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  max: number;
  hint?: string;
}) {
  return (
    <label className="number-field">
      <span>{label}</span>
      <div className="number-control">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
        >
          <Minus size={18} />
        </button>
        <input
          aria-label={label}
          type="number"
          inputMode="numeric"
          min="0"
          max={max}
          step="1"
          required
          value={Number.isNaN(value) ? "" : value}
          onChange={(e) =>
            onChange(e.target.value === "" ? NaN : Number(e.target.value))
          }
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() =>
            onChange(Math.min(max, (Number.isNaN(value) ? 0 : value) + 1))
          }
          disabled={value >= max}
        >
          <Plus size={18} />
        </button>
      </div>
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Entry({
  value,
  setValue,
  onClose,
  onStart,
  onConsentChange,
}: {
  value: Student;
  setValue: (s: Student) => void;
  onClose: () => void;
  onStart: (s: Student) => void;
  onConsentChange: (v: boolean) => void;
}) {
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const formRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof Student>(key: K, v: Student[K]) =>
    setValue({ ...value, [key]: v });
  const proceed = (e: FormEvent) => {
    e.preventDefault();
    const issues = validate(
      step
        ? value
        : {
            ...emptyStudent,
            name: value.name,
            passed: value.passed,
            attempted: value.attempted,
            detentions: value.detentions,

            music: value.music,
          },
    );
    setErrors(issues);
    if (issues.length) return;
    if (!step) setStep(1);
    else {
      onConsentChange(socialAvailable);
      onStart({ ...value, name: value.name.trim() });
    }
  };
  useEffect(() => {
    if (
      formRef.current &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      gsap.fromTo(
        formRef.current,
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" },
      );
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);
  return (
    <>
      <header>
        <Brand onHome={onClose} />
        <button className="text-button" onClick={onClose}>
          <X size={19} /> Close
        </button>
      </header>
      <main className="entry-page">
        <aside className="entry-aside">
          <div className="eyebrow">YOUR 2026, IN NUMBERS.</div>
          <h1>{step ? "THE LITTLE\nTHINGS." : "FIRST, YOUR\nNUMBERS."}</h1>
          <p>
            {step
              ? "Add a favourite teacher, a memorable moment or a message to yourself."
              : "Start with your test results and detentions. The personal details come next."}
          </p>
          <p className="handwritten entry-handnote">
            {value.name.trim()
              ? `${shortName(value)}, make yourself at home.`
              : "Start with what you remember."}
          </p>
          <div className="entry-step">
            <span className={cx("step-circle", step === 0 && "active")}>
              01
            </span>
            <span className="step-line" />
            <span className={cx("step-circle", step === 1 && "active")}>
              02
            </span>
          </div>
          <div className="entry-note">
            <ShieldCheck size={21} />
            <p>
              Stored only in this tab.
              <br />
              Nothing is uploaded unless you choose private saving or publish
              selected results.
            </p>
          </div>
        </aside>
        <div className="entry-form" ref={formRef}>
          <div className="form-heading">
            <span>0{step + 1} / 02</span>
            <span>{step ? "THE OPTIONAL EXTRAS" : "THE ESSENTIALS"}</span>
          </div>
          <form onSubmit={proceed} noValidate>
            <div
              role="alert"
              className={errors.length ? "error-box" : "sr-only"}
            >
              {errors.map((x) => (
                <p key={x}>{x}</p>
              ))}
            </div>
            {!step ? (
              <>
                <label className="text-field">
                  <span>What should we call you?</span>
                  <input
                    autoComplete="off"
                    maxLength={32}
                    required
                    value={value.name}
                    onChange={(e) => set("name", e.target.value)}
                    placeholder="Name or nickname"
                  />
                  <small>This is how your name will appear in the film.</small>
                </label>
                <div className="number-grid">
                  <NumberField
                    label="Tests passed"
                    value={value.passed}
                    max={value.attempted}
                    onChange={(v) => set("passed", v)}
                    hint="Out of your attempted tests."
                  />
                  <NumberField
                    label="Total detentions"
                    value={value.detentions}
                    max={99999}
                    onChange={(v) => set("detentions", v)}
                    hint="Separate from your test results."
                  />
                </div>
                <details className="attempts">
                  <summary>
                    Didn’t attempt all {TOTAL_TESTS} tests?{" "}
                    <ChevronDown size={16} />
                  </summary>
                  <NumberField
                    label="Tests attempted"
                    value={value.attempted}
                    max={TOTAL_TESTS}
                    onChange={(v) => set("attempted", v)}
                    hint={`All ${TOTAL_TESTS} are assumed attempted unless you change this.`}
                  />
                </details>
                <MusicPicker
                  value={value.music ?? "trailer"}
                  onChange={(v) => set("music", v)}
                />
                <div className="live-maths">
                  <span>THE MATHS SO FAR</span>
                  <div>
                    <strong>
                      {Number.isFinite(rate(value)) &&
                      value.passed <= value.attempted
                        ? formatRate(value)
                        : "—"}
                    </strong>
                    <span>of {TOTAL_TESTS} tests</span>
                    <strong>
                      {Math.max(0, value.attempted - value.passed) || 0}
                    </strong>
                    <span>not passed</span>
                  </div>
                </div>
                <button className="primary wide" type="submit">
                  Next: personal details <ArrowRight size={19} />
                </button>
                <p className="form-footnote">
                  Next step is optional. You can skip straight to your film.
                </p>
              </>
            ) : (
              <>
                <div className="optional-heading">
                  <h2>
                    {value.name.trim()
                      ? `${shortName(value)}, add the little things.`
                      : "Add the little things."}
                  </h2>
                  <p>
                    Every field is optional. Blank answers won’t appear in your
                    film.
                  </p>
                </div>
                <div className="optional-grid">
                  {(["passStreak", "failStreak"] as const).map((key, i) => (
                    <label className="text-field" key={key}>
                      <span>Longest {i ? "failing" : "passing"} streak</span>
                      <input
                        type="number"
                        min="0"
                        max={i ? value.attempted - value.passed : value.passed}
                        step="1"
                        placeholder="Leave blank if unknown"
                        value={value[key] ?? ""}
                        onChange={(e) =>
                          set(
                            key,
                            e.target.value === ""
                              ? undefined
                              : Number(e.target.value),
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
                {(
                  [
                    [
                      "teacher",
                      "Favourite teacher",
                      "The one who made it make sense",
                    ],
                    ["topic", "Hardest maths topic", "Your final boss topic"],
                    [
                      "achievement",
                      "Biggest academic achievement",
                      "A win is a win",
                    ],
                    ["funny", "Funniest moment", "A core memory"],
                    ["message", "Personal message", "A note to future you"],
                  ] as const
                ).map(([key, label, placeholder]) => (
                  <label className="text-field optional-field" key={key}>
                    <span>{label}</span>
                    <input
                      value={value[key]}
                      maxLength={100}
                      placeholder={placeholder}
                      onChange={(e) => set(key, e.target.value)}
                    />
                  </label>
                ))}
                <div className="custom-heading">
                  <span>YOUR OWN STATS</span>
                  <span>{value.custom.length} / 4</span>
                </div>
                {value.custom.map((stat, i) => (
                  <div className="custom-row" key={i}>
                    <input
                      aria-label={`Custom stat ${i + 1} label`}
                      value={stat.label}
                      maxLength={32}
                      placeholder="Label"
                      onChange={(e) =>
                        set(
                          "custom",
                          value.custom.map((x, j) =>
                            j === i ? { ...x, label: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <input
                      aria-label={`Custom stat ${i + 1} value`}
                      value={stat.value}
                      maxLength={60}
                      placeholder="Value"
                      onChange={(e) =>
                        set(
                          "custom",
                          value.custom.map((x, j) =>
                            j === i ? { ...x, value: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      aria-label={`Remove custom stat ${i + 1}`}
                      onClick={() =>
                        set(
                          "custom",
                          value.custom.filter((_, j) => i !== j),
                        )
                      }
                    >
                      <X size={17} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="add-stat"
                  disabled={value.custom.length >= 4}
                  onClick={() =>
                    set("custom", [...value.custom, { label: "", value: "" }])
                  }
                >
                  <Plus size={17} /> Add a custom stat
                </button>
                <p className="preview-consent-note">
                  Save & preview stores your name, results, answers and settings
                  privately for the site owner. Preview privately keeps them on
                  this device. You can remove saved results later.
                </p>
                <button className="primary wide" type="submit">
                  {socialAvailable ? "Save & preview" : "Preview my Wrapped"}{" "}
                  <Sparkles size={19} />
                </button>
                <div className="form-bottom">
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setStep(0);
                      setErrors([]);
                    }}
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      const issues = validate(value);
                      if (issues.length) {
                        setErrors(issues);
                        return;
                      }
                      onConsentChange(false);
                      onStart({ ...value, name: value.name.trim() });
                    }}
                  >
                    Preview privately <ArrowRight size={16} />
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </main>
      <footer>
        <p>
          Unofficial and unaffiliated with Kurt’s Mathematics Centre. Your
          results are saved only when you choose to save or share.
        </p>
      </footer>
    </>
  );
}
function PersonalityRules({
  student,
  mobile = false,
}: {
  student: Student;
  mobile?: boolean;
}) {
  return (
    <details className={mobile ? "rules mobile-rules" : "rules"}>
      <summary>
        How your title was chosen <ChevronDown size={15} />
      </summary>
      <p>{personality(student).rule}</p>
      <p>
        Detentions never count as failed tests. Comeback titles require
        improvement data and are not assigned here.
      </p>
    </details>
  );
}
function Film({
  student,
  onEdit,
  onHome,
  reduced,
  setReduced,
  audio,
  demo,
  readOnly = false,
  recordConsent = false,
  onConsentChange,
}: {
  readOnly?: boolean;
  recordConsent?: boolean;
  onConsentChange: (v: boolean) => void;
  student: Student;
  onEdit: () => void;
  onHome: () => void;
  reduced: boolean;
  setReduced: (v: boolean) => void;
  audio: SoundPlayer;
  demo: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<HTMLDivElement>(null),
    director = useRef<Director | null>(null),
    timeRef = useRef(0),
    playingRef = useRef(false),
    startClock = useRef(0),
    baseTime = useRef(0),
    abort = useRef<AbortController | null>(null);
  const [time, setTime] = useState(0),
    [playing, setPlaying] = useState(false),
    [ready, setReady] = useState(false),
    [muted, setMuted] = useState(false),
    [volume, setVolume] = useState(0.65),
    [music, setMusic] = useState<MusicStyle>(student.music ?? "trailer"),
    [musicBusy, setMusicBusy] = useState(false),
    [low, setLow] = useState(window.innerWidth < 600),
    [exportOpen, setExportOpen] = useState(false),
    [shareOpen, setShareOpen] = useState(false),
    [recordError, setRecordError] = useState(false),
    [saveRevision, setSaveRevision] = useState(0),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(0),
    [status, setStatus] = useState(""),
    [width, setWidth] = useState(1080),
    [choices, setChoices] = useState<ExportFormat[]>([]),
    [selected, setSelected] = useState(""),
    [error, setError] = useState(""),
    [result, setResult] = useState<{ blob: Blob; ext: string } | null>(null),
    [toast, setToast] = useState(""),
    [logoTaps, setLogoTaps] = useState(0),
    [glitched, setGlitched] = useState(false),
    [glitchUnlocked, setGlitchUnlocked] = useState(false),
    [recordChoices, setRecordChoices] = useState<RecordChoices>({}),
    [recordStatus, setRecordStatus] = useState(""),
    [recordExists, setRecordExists] = useState(hasPrivateRecord);
  useEffect(() => {
    if (!glitched) return;
    const timer = setTimeout(() => setGlitched(false), 4000);
    return () => clearTimeout(timer);
  }, [glitched]);
  const changeMusic = async (next: MusicStyle) => {
    if (!director.current || musicBusy || busy) return;
    const wasPlaying = playingRef.current;
    setMusicBusy(true);
    stop();
    try {
      const d = director.current;
      const pcm = await soundtrack(
        d.duration,
        d.scenes,
        student.detentions === 0,
        next,
      );
      await audio.init(pcm);
      setMusic(next);
      setResult(null);
      if (wasPlaying) await play(timeRef.current);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Music could not load.");
    } finally {
      setMusicBusy(false);
    }
  };
  const sharingStudent = useMemo(
    () => ({ ...student, music }),
    [student, music],
  );
  const initialRecordSave = useRef(false);
  useEffect(() => {
    if (!recordConsent || demo || readOnly) return;
    let live = true;
    const commit = () => {
      setRecordError(false);
      setRecordStatus("Saving your private record…");
      void saveResponse(sharingStudent, {
        ...recordChoices,
        music,
        lowQuality: low,
        reducedMotion: reduced,
        volume,
        muted,
        exportWidth: width,
        exportFormat: selected,
      })
        .then(() => {
          if (live) {
            setRecordExists(true);
            setRecordStatus(
              "Your name, results and selected settings are saved privately for the site owner.",
            );
          }
        })
        .catch((e) => {
          if (live) {
            setRecordError(true);
            setRecordStatus(e.message);
          }
        });
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!initialRecordSave.current) {
      initialRecordSave.current = true;
      commit();
    } else timer = setTimeout(commit, 800);
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [
    recordConsent,
    saveRevision,
    sharingStudent,
    recordChoices,
    music,
    low,
    reduced,
    volume,
    muted,
    width,
    selected,
    demo,
    readOnly,
  ]);
  useEffect(() => {
    if (!shareOpen) return;
    const prior = document.activeElement as HTMLElement,
      scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const drawer = document.querySelector(".share-drawer") as HTMLElement;
    const focusables = () =>
      Array.from(
        drawer?.querySelectorAll<HTMLElement>(
          "button:not(:disabled),input,select,a[href],summary",
        ) ?? [],
      ).filter((e) => e.getClientRects().length > 0);
    focusables()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShareOpen(false);
        return;
      }
      if (e.key === "Tab") {
        const list = focusables(),
          first = list[0],
          last = list.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = scroll;
      document.removeEventListener("keydown", key);
      prior?.focus();
    };
  }, [shareOpen]);
  const modalRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!exportOpen) return;
    const prior = document.activeElement as HTMLElement;
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focus = () =>
      modalRef.current
        ?.querySelector<HTMLElement>(
          "button:not(:disabled),select:not(:disabled)",
        )
        ?.focus();
    focus();
    const trap = (e: KeyboardEvent) => {
      const els = Array.from(
        modalRef.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled),select:not(:disabled),a[href]",
        ) ?? [],
      );
      if (e.key === "Escape" && !busy) setExportOpen(false);
      if (e.key === "Tab" && els.length) {
        const first = els[0],
          last = els.at(-1)!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.body.style.overflow = scroll;
      document.removeEventListener("keydown", trap);
      prior?.focus();
    };
  }, [exportOpen, busy]);
  useLayoutEffect(() => {
    const fit = () => {
      const el = stage.current;
      if (!el) return;
      if (window.innerWidth > 600) {
        el.style.removeProperty("--phone-stage-height");
        return;
      }
      const column = el.parentElement!;
      const controls =
        column.querySelector(".player-controls")?.getBoundingClientRect()
          .height ?? 78;
      const caption =
        column.querySelector(".player-now")?.getBoundingClientRect().height ??
        25;
      const actions =
        column.querySelector(".mobile-film-actions")?.getBoundingClientRect()
          .height ?? 48;
      const top = Math.max(0, el.getBoundingClientRect().top);
      const viewport = window.visualViewport?.height ?? window.innerHeight;
      el.style.setProperty(
        "--phone-stage-height",
        `${Math.max(220, viewport - top - controls - caption - actions - 25)}px`,
      );
    };
    fit();
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, [ready]);
  const scenes = scenesFor(student),
    duration = scenes.reduce((a, s) => a + s.duration, 0),
    current =
      scenes.find((s) => time < s.start + s.duration) ||
      scenes[scenes.length - 1];
  const stop = () => {
    playingRef.current = false;
    setPlaying(false);
    audio.stop();
  };
  const seek = (t: number) => {
    const target = Math.min(duration, Math.max(0, t));
    timeRef.current = target;
    baseTime.current = target;
    startClock.current = performance.now();
    setTime(target);
    director.current?.draw(target);
    if (playingRef.current) void audio.play(target);
  };
  const play = async (t = timeRef.current) => {
    if (!ready) return;
    if (t >= duration) t = 0;
    try {
      await audio.play(t);
    } catch {
      setToast("Tap play again to enable sound.");
    }
    baseTime.current = t;
    startClock.current = performance.now();
    playingRef.current = true;
    setPlaying(true);
  };
  useEffect(() => {
    let disposed = false;
    let raf = 0;
    const initialise = async () => {
      await prepareFonts();
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
      if (disposed) return;
      const d = new Director(canvas.current!, student, low, reduced);
      director.current = d;
      const [pcm] = await Promise.all([
        soundtrack(
          d.duration,
          d.scenes,
          student.detentions === 0,
          student.music,
        ),
        d.warmup(),
      ]);
      if (disposed) return;
      await audio.init(pcm);
      if (disposed) return;
      await audio.play(0);
      if (disposed) {
        audio.stop();
        return;
      }
      setReady(true);
      baseTime.current = 0;
      startClock.current = performance.now();
      playingRef.current = true;
      setPlaying(true);
      let last = 0;
      let lastRender = -Infinity;
      const frame = () => {
        if (disposed) return;
        if (playingRef.current) {
          const t =
            audio.ctx?.state === "running"
              ? audio.time()
              : baseTime.current +
                (performance.now() - startClock.current) / 1000;
          timeRef.current = Math.min(duration, Math.max(0, t));
          const now = performance.now();
          const fps = director.current?.low ? 30 : 60;
          if (now - lastRender >= 1000 / fps - 0.5) {
            director.current?.draw(Math.floor(timeRef.current * fps) / fps);
            lastRender = now;
          }
          if (now - last > 80) {
            setTime(timeRef.current);
            last = performance.now();
          }
          if (t >= duration) {
            playingRef.current = false;
            setPlaying(false);
            setTime(duration);
            audio.stop();
          }
        }
        raf = requestAnimationFrame(frame);
      };
      frame();
    };
    void initialise().catch((e) => setError(e.message));
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      playingRef.current = false;
      audio.stop();
      director.current?.dispose();
      director.current = null;
      abort.current?.abort();
    };
  }, [student]);
  useEffect(() => {
    if (!director.current) return;
    const t = timeRef.current;
    director.current.dispose();
    director.current = new Director(canvas.current!, student, low, reduced);
    director.current.draw(t);
  }, [low, reduced]);
  useEffect(() => {
    audio.setVolume(volume, muted);
  }, [volume, muted]);
  useEffect(() => {
    if (!exportOpen) return;
    let live = true;
    void formats(width, (width * 16) / 9).then((f) => {
      if (live) {
        setChoices(f);
        setSelected(f[0]?.id || "");
      }
    });
    return () => {
      live = false;
    };
  }, [width, exportOpen]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).matches("input,select,textarea,button") ||
        exportOpen
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        if (playingRef.current) stop();
        else void play();
      }
      if (e.code === "ArrowRight") {
        e.preventDefault();
        seek(timeRef.current + 5);
      }
      if (e.code === "ArrowLeft") {
        e.preventDefault();
        seek(timeRef.current - 5);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [ready, exportOpen]);
  const render = async () => {
    const f = choices.find((x) => x.id === selected);
    if (!f) return;
    stop();
    setBusy(true);
    setError("");
    setResult(null);
    setProgress(0);
    abort.current = new AbortController();
    try {
      const result = await renderVideo(
        { ...student, music },
        width,
        low,
        reduced,
        f,
        (n, l) => {
          setProgress(n);
          setStatus(l);
        },
        abort.current.signal,
      );
      setResult(result);
      setStatus("Your film is ready.");
      setProgress(1);
    } catch (e) {
      if ((e as Error).name === "AbortError")
        setStatus("Render cancelled. You can start again.");
      else
        setError(
          (e as Error).message ||
            "Export failed. Try 720p or another available format.",
        );
    } finally {
      setBusy(false);
      abort.current = null;
    }
  };
  return (
    <>
      <header>
        <button
          className="brand home-button"
          onClick={() => {
            if (timeRef.current >= duration - 7) {
              const taps = logoTaps + 1;
              setLogoTaps(taps);
              if (taps === 7) {
                setGlitched(true);
                setGlitchUnlocked(true);
                setToast(
                  "Achievement unlocked: The Glitch. Seven signals. One hidden frequency.",
                );
                return;
              }
            } else onHome();
          }}
        >
          <span className="brand-symbol">
            k<span>✳</span>
          </span>
          <span>
            KURT’S
            <br />
            <b>WRAPPED ’26</b>
          </span>
        </button>
        <button className="text-button" onClick={onEdit}>
          <ArrowLeft size={16} /> Edit my numbers
        </button>
      </header>
      {glitched && (
        <div
          className="glitch-reveal"
          role="status"
          onAnimationEnd={() => setGlitched(false)}
        >
          <span>THE GLITCH</span>
          <strong>
            Seven signals.
            <br />
            One hidden frequency.
          </strong>
          <small>Achievement unlocked · SIGNAL FOUND</small>
        </div>
      )}
      <main className="film-page">
        <div className="film-side">
          <div className="eyebrow">
            {demo
              ? "EXAMPLE FILM · FICTIONAL DATA"
              : "YOUR 2026. THE TRAILER CUT."}
          </div>
          <h1>
            THE YEAR.
            <br />
            THE NUMBERS.
            <br />
            <span>THE FILM.</span>
          </h1>
          <p>
            {student.name}, {duration} seconds. Your year, ready to replay.
          </p>
          <div className="scene-list">
            {scenes.map((s, i) => (
              <button
                className={cx(current.id === s.id && "active")}
                key={s.id}
                onClick={() => seek(s.start)}
                disabled={!ready || musicBusy}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                {s.label}
                <span>{s.start.toString().padStart(2, "0")}s</span>
              </button>
            ))}
          </div>
          <PersonalityRules student={student} />
        </div>
        <div className="player-column">
          <div className="personal-player-note handwritten">
            <span>{shortName(student)}, this one’s yours.</span>
            <span>2026 ♡</span>
          </div>
          <div className="player-stage" ref={stage}>
            <div className="scene-segments" aria-hidden="true">
              {scenes.map((segment) => (
                <span key={segment.id}>
                  <i
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, (time - segment.start) / segment.duration))})`,
                    }}
                  />
                </span>
              ))}
            </div>
            <canvas
              ref={canvas}
              width={540}
              height={960}
              aria-label={`Animated Wrapped film for ${student.name}. ${student.passed} passed of ${student.attempted} attempts, ${formatRate(student)} pass rate, ${student.detentions} detentions. ${personality(student).title}.`}
              role="img"
            />
            {!ready && (
              <div className="preparing">
                <LoaderCircle className="spin" />
                <strong>Cooking the edit.</strong>
                <span>Lining up the bass drop…</span>
              </div>
            )}
            <div className="stage-overlay">
              <span>{demo ? "EXAMPLE" : "PERSONALISED"} / 9:16</span>
              <button
                title="Fullscreen"
                aria-label="Fullscreen"
                onClick={() => {
                  if (stage.current?.requestFullscreen)
                    void stage.current
                      .requestFullscreen()
                      .catch(() =>
                        setToast(
                          "Fullscreen is unavailable. Rotate your device for a larger view.",
                        ),
                      );
                  else setToast("Fullscreen is unavailable in this browser.");
                }}
              >
                <Maximize size={17} />
              </button>
            </div>
            <button
              className="canvas-toggle"
              aria-label={playing ? "Pause film" : "Play film"}
              disabled={!ready || musicBusy}
              onClick={() => (playing ? stop() : void play())}
            >
              {!playing && ready && <Play size={44} fill="currentColor" />}
            </button>
            {time >= duration && (
              <div className="final-actions">
                <button className="outline" onClick={() => void play(0)}>
                  Replay
                </button>
                <button className="primary" onClick={() => setShareOpen(true)}>
                  Share your year
                </button>
              </div>
            )}
          </div>
          <div className="player-now">
            <span className="desktop-scene-label">
              {current.label.toUpperCase()}
            </span>
            <select
              className="mobile-scene-select"
              aria-label="Jump to scene"
              value={current.id}
              disabled={!ready || musicBusy}
              onChange={(e) => {
                const scene = scenes.find((x) => x.id === e.target.value);
                if (scene) seek(scene.start);
              }}
            >
              {scenes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <span>
              {playing ? "NOW ROLLING" : "PAUSED"}{" "}
              <i className={playing ? "rolling" : ""} />
            </span>
          </div>
          <div className="player-controls">
            <input
              className="scrubber"
              aria-label="Film timeline"
              type="range"
              min="0"
              max={duration}
              step="0.05"
              value={time}
              disabled={!ready || musicBusy}
              onChange={(e) => seek(Number(e.target.value))}
              style={
                {
                  "--progress": `${(time / duration) * 100}%`,
                } as React.CSSProperties
              }
            />
            <div className="playback-row">
              <button
                aria-label={playing ? "Pause" : "Play"}
                disabled={!ready || musicBusy}
                onClick={() => (playing ? stop() : void play())}
              >
                {playing ? <Pause size={19} /> : <Play size={19} />}
              </button>
              <button
                aria-label="Replay"
                disabled={!ready || musicBusy}
                onClick={() => {
                  seek(0);
                  void play(0);
                }}
              >
                <RotateCcw size={17} />
              </button>
              <button
                aria-label="Skip scene"
                disabled={!ready || current.id === "recap"}
                onClick={() => seek(current.start + current.duration)}
              >
                <SkipForward size={19} />
              </button>
              <span className="time-code">
                {Math.floor(time).toString().padStart(2, "0")} / {duration}s
              </span>
              <button
                aria-label={muted ? "Unmute" : "Mute"}
                onClick={() => setMuted(!muted)}
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min="0"
                max="1"
                step=".05"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="mobile-film-actions">
            <button
              className="primary"
              disabled={!ready || musicBusy}
              onClick={() => {
                stop();
                setExportOpen(true);
                setError("");
              }}
            >
              <Download size={16} /> Save film
            </button>
            <button
              className="outline"
              disabled={!ready || musicBusy}
              onClick={() => {
                stop();
                setShareOpen(true);
              }}
            >
              <Share2 size={16} /> Share
            </button>
          </div>
        </div>
        <aside className="export-side">
          <span className="film-action-label">YOUR WRAPPED</span>
          <h2 className="film-action-title">Keep this one.</h2>
          <button
            className="primary wide"
            disabled={!ready || musicBusy}
            onClick={() => {
              stop();
              setExportOpen(true);
              setError("");
            }}
          >
            <Download size={18} /> Export film <ArrowUpRight size={20} />
          </button>
          <button
            className="outline wide"
            disabled={!ready || musicBusy}
            onClick={() => {
              stop();
              setShareOpen(true);
            }}
          >
            <Share2 size={16} /> Share & save cards
          </button>
          <button
            className="text-button compact-replay"
            aria-label="Replay my Wrapped"
            disabled={!ready || musicBusy}
            onClick={() => void play(0)}
          >
            <RotateCcw size={16} />
            Replay
          </button>
          <MusicPicker
            value={music}
            disabled={!ready || musicBusy || busy}
            onChange={(v) => void changeMusic(v)}
          />
          <p className="music-hint" aria-live="polite">
            {musicBusy
              ? "Mixing your track…"
              : "Your track goes in the download, too."}
          </p>
          <details className="film-settings">
            <summary>
              Playback settings <ChevronDown size={15} />
            </summary>
            <div className="quality-controls">
              <span>
                <Settings2 size={15} /> PLAYBACK SETTINGS
              </span>
              <label>
                <input
                  type="checkbox"
                  checked={low}
                  onChange={(e) => setLow(e.target.checked)}
                />{" "}
                Low-power mode
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={reduced}
                  onChange={(e) => setReduced(e.target.checked)}
                />{" "}
                Reduced motion
              </label>
              <small>
                Exports use the same effects settings. Soundtrack is included,
                even if playback is muted.
              </small>
            </div>
          </details>
          <PersonalityRules student={student} mobile />
          {!readOnly && !demo && (
            <details
              className="record-management"
              open={recordError || undefined}
            >
              <summary>
                {recordError
                  ? "Saving failed — retry"
                  : recordConsent
                    ? recordExists
                      ? "Saved for site owner"
                      : "Saving your record…"
                    : recordExists
                      ? "Previously saved record"
                      : "Private preview · not saved"}
              </summary>
              <p>
                Your name, results, answers and selected options are saved
                privately only if you choose to save.
              </p>
              {recordStatus && <p role="status">{recordStatus}</p>}
              {(!recordConsent || recordError) && (
                <button
                  className="text-button"
                  onClick={() => {
                    initialRecordSave.current = false;
                    onConsentChange(true);
                    setSaveRevision((n) => n + 1);
                  }}
                >
                  {recordError
                    ? "Retry saving"
                    : "Save results for the site owner"}
                </button>
              )}
              {(recordExists || recordConsent) && (
                <button
                  className="text-button"
                  onClick={() => {
                    onConsentChange(false);
                    setRecordStatus("Removing your private record…");
                    void withdrawResponse()
                      .then(() => {
                        setRecordExists(false);
                        setRecordError(false);
                        setRecordStatus(
                          "Your private record has been removed.",
                        );
                      })
                      .catch((e) => {
                        setRecordError(true);
                        setRecordStatus(e.message);
                      });
                  }}
                >
                  Remove my private record
                </button>
              )}
            </details>
          )}
        </aside>
      </main>
      <Footer reduced={reduced} setReduced={setReduced} />
      {shareOpen && (
        <div
          className="share-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShareOpen(false);
          }}
        >
          <section
            className="share-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Share and save your Wrapped"
          >
            <header>
              <span>SHARE YOUR YEAR</span>
              <button
                className="text-button"
                aria-label="Close share options"
                onClick={() => setShareOpen(false)}
              >
                <X size={20} />
              </button>
            </header>
            <SocialPanel
              student={sharingStudent}
              glitchUnlocked={glitchUnlocked}
              onChoices={setRecordChoices}
            />
          </section>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
        </div>
      )}
      {error && !exportOpen && (
        <div className="toast error" role="alert">
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={15} />
          </button>
        </div>
      )}
      {exportOpen && (
        <div className="modal-backdrop">
          <section
            ref={modalRef}
            className="export-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-title"
          >
            <button
              className="modal-close"
              aria-label="Close export"
              disabled={busy}
              onClick={() => setExportOpen(false)}
            >
              <X size={20} />
            </button>
            <span className="eyebrow">SAVE YOUR WRAPPED</span>
            <h2 id="export-title">Save the evidence.</h2>
            <p>
              Rendered directly from the animation timeline. Your data and video
              stay private unless you choose saving or sharing.
            </p>
            <label className="select-label">
              Resolution
              <select
                value={width}
                disabled={busy}
                onChange={(e) => {
                  setWidth(Number(e.target.value));
                  setResult(null);
                }}
              >
                <option value={1080}>1080 × 1920 · Full HD</option>
                <option value={720}>720 × 1280 · Faster render</option>
              </select>
            </label>
            <label className="select-label">
              Available format
              <select
                value={selected}
                disabled={busy || !choices.length}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setResult(null);
                }}
              >
                {choices.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            {!choices.length && (
              <p role="status">
                Checking encoders. If no format appears, this browser cannot
                export video. You can still download the PNG.
              </p>
            )}
            <small className="export-hint">
              Full animations + original audio · 30 fps · {duration} seconds.
              Keep this tab open while rendering. A real-time fallback needs the
              tab visible.
            </small>
            {(busy || result) && (
              <div className="render-progress">
                <progress max="1" value={progress} />
                <span>
                  {Math.round(progress * 100)}% · {status}
                </span>
              </div>
            )}
            {!busy && !result && status && <p role="status">{status}</p>}
            {error && (
              <p className="error-box" role="alert">
                {error}
              </p>
            )}
            {result ? (
              <>
                <button
                  className="primary wide"
                  onClick={() =>
                    download(result.blob, `kurts-wrapped-2026.${result.ext}`)
                  }
                >
                  <Download size={18} /> Download {result.ext.toUpperCase()} ·{" "}
                  {(result.blob.size / 1e6).toFixed(1)} MB
                </button>
                <button
                  className="text-button"
                  onClick={() => {
                    setResult(null);
                    setStatus("");
                  }}
                >
                  Render again
                </button>
              </>
            ) : busy ? (
              <button
                className="outline wide"
                onClick={() => abort.current?.abort()}
              >
                Cancel render
              </button>
            ) : (
              <button
                className="primary wide"
                disabled={!choices.length}
                onClick={() => void render()}
              >
                Render my film <ArrowRight size={18} />
              </button>
            )}
          </section>
        </div>
      )}
    </>
  );
}
export default function App() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  if (location.pathname.replace(/\/$/, "") === `${base}/administration`)
    return <Administration />;
  return <WrappedApp />;
}
function WrappedApp() {
  const [page, setPage] = useState<"home" | "entry" | "film">("home"),
    [student, setStudent] = useState<Student>(structuredClone(emptyStudent)),
    [film, setFilm] = useState<Student | null>(null),
    [reduced, setReduced] = useState(
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [demo, setDemo] = useState(false),
    [readOnly, setReadOnly] = useState(false),
    [saveForAdmin, setSaveForAdmin] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? "reduced" : "full";
  }, [reduced]);
  const audio = useRef<SoundPlayer | null>(null);
  const start = (s: Student, isDemo = false) => {
    if (validate(s).length) return;
    audio.current?.dispose();
    const player = new SoundPlayer();
    void player.init(new Float32Array(1));
    audio.current = player;
    setFilm(s);
    setDemo(isDemo);
    setPage("film");
    window.scrollTo(0, 0);
  };
  useEffect(() => () => audio.current?.dispose(), []);
  const sharedId =
    new URLSearchParams(location.hash.slice(1)).get("id") ??
    new URLSearchParams(location.search).get("id");
  if (sharedId && page === "home")
    return (
      <SharedResult
        id={sharedId}
        onCreate={() => {
          history.replaceState(null, "", location.pathname);
          setReadOnly(false);
          setPage("entry");
        }}
      />
    );
  return page === "home" ? (
    <Home
      onCreate={() => {
        setReadOnly(false);
        setPage("entry");
      }}
      onExample={() => start(example(), true)}
      reduced={reduced}
      setReduced={setReduced}
    />
  ) : page === "entry" ? (
    <Entry
      value={student}
      setValue={setStudent}
      onConsentChange={setSaveForAdmin}
      onClose={() => setPage("home")}
      onStart={(s) => start(s)}
    />
  ) : (
    <Film
      key={JSON.stringify(film)}
      student={film!}
      audio={audio.current!}
      onEdit={() => {
        if (readOnly) {
          history.replaceState(null, "", location.pathname);
          setReadOnly(false);
        }
        setStudent(readOnly ? structuredClone(emptyStudent) : film!);
        setPage("entry");
      }}
      onHome={() => setPage("home")}
      reduced={reduced}
      setReduced={setReduced}
      demo={demo}
      readOnly={readOnly}
      recordConsent={saveForAdmin}
      onConsentChange={setSaveForAdmin}
    />
  );
}

function MusicPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: MusicStyle;
  onChange: (v: MusicStyle) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="music-picker" disabled={disabled}>
      <legend>SET THE SOUNDTRACK</legend>
      <div className="music-options">
        {MUSIC_STYLES.map((x) => (
          <button
            type="button"
            key={x.id}
            aria-pressed={value === x.id}
            onClick={() => onChange(x.id)}
          >
            <span className="music-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {x.label.split(" · ")[0]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
