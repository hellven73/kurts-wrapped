import type { SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";
import { emptyStudent, validate } from "./shared/data.ts";
import { YEAR } from "./shared/config.ts";
type Json = (data: unknown, status?: number) => Response;
const hex = (a: Uint8Array) =>
  Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
async function passwordMatches(password: string, encoded: string) {
  const [kind, rounds, salt, expected] = encoded.split("$");
  const iterations = Number(rounds);
  if (
    kind !== "pbkdf2" ||
    iterations < 100000 ||
    iterations > 500000 ||
    !/^[a-f\d]{32,64}$/i.test(salt ?? "") ||
    !/^[a-f\d]{64}$/i.test(expected ?? "")
  )
    return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bytes = Uint8Array.from(salt.match(/../g)!, (x) => parseInt(x, 16));
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: bytes, iterations },
    key,
    256,
  );
  const actual = hex(new Uint8Array(bits));
  let difference = 0;
  for (let i = 0; i < expected.length; i++)
    difference |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
  return difference === 0;
}
function studentInput(input: Record<string, unknown>) {
  const s = {
    ...emptyStudent,
    ...Object.fromEntries(
      [...Object.keys(emptyStudent), "passStreak", "failStreak"]
        .filter((k) => input[k] !== undefined)
        .map((k) => [k, input[k]]),
    ),
  };
  if (
    ["name", "teacher", "topic", "achievement", "funny", "message"].some(
      (k) => typeof (s as unknown as Record<string, unknown>)[k] !== "string",
    )
  )
    throw new Error("Invalid student answers.");
  if (
    !Array.isArray(s.custom) ||
    s.custom.some(
      (x) => !x || typeof x.label !== "string" || typeof x.value !== "string",
    )
  )
    throw new Error("Invalid custom statistics.");
  const errors = validate(s);
  if (errors.length) throw new Error(errors[0]);
  if (!["trailer", "phonk", "chill"].includes(s.music ?? ""))
    throw new Error("Unknown soundtrack.");
  return { ...s, name: s.name.trim() };
}
function choiceInput(input: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  const enums: Record<string, string[]> = {
    music: ["trailer", "phonk", "chill"],
    shareFormat: ["square", "portrait", "landscape"],
    shareDesign: [
      "poster",
      "type",
      "orbit",
      "split",
      "ticket",
      "notebook",
      "wave",
      "grid",
    ],
    sharePalette: [
      "auto",
      "lime",
      "violet",
      "cobalt",
      "cherry",
      "tangerine",
      "pink",
      "mint",
      "sun",
      "ice",
      "mono",
    ],
    exportFormat: ["", "mp4", "webm", "record"],
  };
  for (const [key, values] of Object.entries(enums))
    if (input[key] !== undefined) {
      if (
        typeof input[key] !== "string" ||
        !values.includes(input[key] as string)
      )
        throw new Error("Invalid saved option.");
      out[key] = input[key];
    }
  for (const k of ["reducedMotion", "lowQuality", "muted"])
    if (input[k] !== undefined) {
      if (typeof input[k] !== "boolean")
        throw new Error("Invalid saved option.");
      out[k] = input[k];
    }
  if (input.volume !== undefined) {
    if (
      typeof input.volume !== "number" ||
      !Number.isFinite(input.volume) ||
      input.volume < 0 ||
      input.volume > 1
    )
      throw new Error("Invalid volume.");
    out.volume = input.volume;
  }
  if (input.exportWidth !== undefined) {
    if (![720, 1080].includes(input.exportWidth as number))
      throw new Error("Invalid export size.");
    out.exportWidth = input.exportWidth;
  }
  if (input.shareVisibility !== undefined) {
    const v = input.shareVisibility as Record<string, unknown>;
    if (!v || typeof v !== "object")
      throw new Error("Invalid privacy options.");
    out.shareVisibility = {};
    for (const key of [
      "name",
      "passed",
      "rate",
      "personality",
      "achievements",
      "detentions",
    ]) {
      if (typeof v[key] !== "boolean")
        throw new Error("Invalid privacy options.");
      (out.shareVisibility as Record<string, unknown>)[key] = v[key];
    }
  }
  return out;
}
export async function recordAction(
  b: Record<string, any>,
  db: SupabaseClient,
  hash: (s: string) => Promise<string>,
  ipKey: string,
  json: Json,
): Promise<Response | null> {
  const action = b.action as string;
  if (
    !["save-response", "withdraw-response"].includes(action) &&
    !action?.startsWith("admin-")
  )
    return null;
  const gate = async (key: string, seconds: number, max: number) => {
    const r = await db.rpc("wrapped_gate", {
      rate_key: key,
      window_seconds: seconds,
      max_requests: max,
    });
    if (r.error) throw r.error;
    return !!r.data;
  };
  if (action === "admin-login") {
    if (!(await gate("admin-login:" + ipKey, 900, 5)))
      return json(
        { error: "Too many sign-in attempts. Try again in 15 minutes." },
        429,
      );
    if (typeof b.password !== "string" || b.password.length > 128)
      return json({ error: "Incorrect password." }, 401);
    const credential = await db
      .from("wrapped_admin_credentials")
      .select("password_hash")
      .eq("id", true)
      .maybeSingle();
    if (credential.error) throw credential.error;
    if (!credential.data)
      return json({ error: "Admin access has not been configured." }, 503);
    if (!(await passwordMatches(b.password, credential.data.password_hash)))
      return json({ error: "Incorrect password." }, 401);
    const reset = await db
      .from("wrapped_rate_limits")
      .delete()
      .eq("key", "admin-login:" + ipKey);
    if (reset.error) throw reset.error;
    const session = hex(crypto.getRandomValues(new Uint8Array(32))),
      expires = Date.now() + 30 * 60 * 1000;
    const removed = await db
      .from("wrapped_admin_sessions")
      .delete()
      .lt("expires_at", new Date().toISOString());
    if (removed.error) throw removed.error;
    const saved = await db.from("wrapped_admin_sessions").insert({
      token_hash: await hash(session),
      expires_at: new Date(expires).toISOString(),
    });
    if (saved.error) throw saved.error;
    return json({ session, expires });
  }
  if (action.startsWith("admin-")) {
    if (!/^[a-f\d]{64}$/i.test(b.session ?? ""))
      return json({ error: "Sign in to view student records." }, 401);
    const tokenHash = await hash(b.session);
    const auth = await db
      .from("wrapped_admin_sessions")
      .select("token_hash")
      .eq("token_hash", tokenHash)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (auth.error) throw auth.error;
    if (!auth.data)
      return json({ error: "Your admin session expired. Sign in again." }, 401);
    if (action === "admin-logout") {
      const r = await db
        .from("wrapped_admin_sessions")
        .delete()
        .eq("token_hash", tokenHash);
      if (r.error) throw r.error;
      return json({ signedOut: true });
    }
    if (!(await gate("admin-read:" + tokenHash, 900, 600)))
      return json(
        { error: "Too many admin requests. Try again shortly." },
        429,
      );
    if (action === "admin-list") {
      const limit = Number(b.limit ?? 25),
        page = Number(b.page ?? 0);
      if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100 ||
        !Number.isInteger(page) ||
        page < 0 ||
        page > 100000 ||
        typeof (b.query ?? "") !== "string"
      )
        return json({ error: "Invalid page request." }, 400);
      const q = String(b.query ?? "")
        .slice(0, 32)
        .replace(/[\\%_]/g, "");
      let request = db
        .from("wrapped_responses")
        .select(
          "id,edition,payload,choices,consent_version,created_at,updated_at",
          { count: "exact" },
        )
        .eq("edition", YEAR)
        .order("updated_at", { ascending: false })
        .order("id");
      if (q) request = request.ilike("payload->>name", `%${q}%`);
      const r = await request.range(page * limit, page * limit + limit - 1);
      if (r.error) throw r.error;
      return json({ rows: r.data, total: r.count ?? 0 });
    }
    if (action === "admin-delete") {
      if (!/^[a-f\d-]{36}$/i.test(b.id ?? ""))
        return json({ error: "Invalid record identifier." }, 400);
      const r = await db
        .from("wrapped_responses")
        .delete()
        .eq("id", b.id)
        .eq("edition", YEAR)
        .select("id");
      if (r.error) throw r.error;
      if (!r.data?.length)
        return json({ error: "This record no longer exists." }, 404);
      return json({ deleted: true });
    }
    return json({ error: "Unknown admin action." }, 400);
  }
  if (!/^[a-f\d]{64}$/i.test(b.owner ?? ""))
    return json({ error: "A valid private removal key is required." }, 401);
  const owner = await hash(b.owner);
  if (action === "withdraw-response") {
    const r = await db
      .from("wrapped_responses")
      .delete()
      .eq("owner_hash", owner)
      .eq("edition", YEAR);
    if (r.error) throw r.error;
    return json({ deleted: true });
  }
  if (b.consent !== "named-results-v1")
    return json(
      { error: "Choose whether to save your named results first." },
      400,
    );
  if (
    !(await gate("records-owner:" + owner, 3600, 120)) ||
    !(await gate("records-ip:" + ipKey, 3600, 600))
  )
    return json(
      {
        error:
          "Too many saves. Your latest choices are still on this device; try again later.",
      },
      429,
    );
  try {
    const s = studentInput(b.student ?? {}),
      choices = choiceInput(b.choices ?? {});
    const r = await db.rpc("wrapped_save_response", {
      owner_key: owner,
      edition_year: YEAR,
      response: s,
      chosen: choices,
    });
    if (r.error) throw r.error;
    return json({ id: r.data, saved: true });
  } catch (e) {
    return json(
      {
        error: e instanceof Error ? e.message : "Could not save your results.",
      },
      400,
    );
  }
}
