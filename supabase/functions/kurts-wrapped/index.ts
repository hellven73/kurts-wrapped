import { recordAction } from "./admin.ts";
import { Buffer } from "node:buffer";
import { createClient } from "npm:@supabase/supabase-js@2.89.0";
import { PNG } from "npm:pngjs@7.0.0";
import {
  emptyStudent,
  validate,
  personality,
  rate,
  achievements,
} from "./shared/data.ts";
import { TOTAL_TESTS, YEAR } from "./shared/config.ts";
const base = Deno.env.get("SUPABASE_URL")!,
  secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(base, secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const site =
  Deno.env.get("KURTS_WRAPPED_SITE_URL") ??
  "https://hellven73.github.io/kurts-wrapped/";
const origins = new Set([
  new URL(site).origin,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
const hash = async (s: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "",
    headers = {
      "Access-Control-Allow-Origin": origins.has(origin) ? origin : "null",
      "Access-Control-Allow-Headers": "content-type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      Vary: "Origin",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    };
  const json = (data: unknown, status = 200) =>
    Response.json(data, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (origin && !origins.has(origin))
    return json({ error: "Origin not allowed." }, 403);
  try {
    const url = new URL(req.url),
      action = url.pathname.split("/").at(-1);
    if (req.method === "GET") {
      const id = url.searchParams.get("id") ?? "";
      if (!uuid.test(id))
        return json({ error: "Invalid result identifier." }, 400);
      const { data, error } = await db
        .from("wrapped_results")
        .select("id,public_payload,preview_png")
        .eq("id", id)
        .eq("edition", YEAR)
        .maybeSingle();
      if (error) throw error;
      if (!data)
        return json({ error: "This link was revoked or does not exist." }, 404);
      if (action === "image") {
        if (!data.preview_png)
          return json({ error: "No preview available." }, 404);
        const bytes = Uint8Array.from(atob(data.preview_png), (c) =>
          c.charCodeAt(0),
        );
        return new Response(bytes, {
          headers: { ...headers, "Content-Type": "image/png" },
        });
      }
      return json({ id: data.id, ...data.public_payload });
    }
    if (req.method !== "POST")
      return json({ error: "Method not supported." }, 405);
    const raw = await req.text();
    if (raw.length > 1500000) return json({ error: "Request too large." }, 413);
    const b = JSON.parse(raw);
    const connection =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipKey = await hash(
      `${secret}:${new Date().toISOString().slice(0, 10)}:${connection}`,
    );
    const recordResult = await recordAction(b, db, hash, ipKey, json);
    if (recordResult) return recordResult;

    if (!/^[a-f\d]{64}$/i.test(b.owner ?? ""))
      return json({ error: "A valid removal key is required." }, 401);
    const ownerHash = await hash(b.owner);
    if (b.action === "revoke") {
      if (!uuid.test(b.id ?? ""))
        return json({ error: "Invalid result identifier." }, 400);
      const { data, error } = await db
        .from("wrapped_results")
        .delete()
        .eq("id", b.id)
        .eq("owner_hash", ownerHash)
        .select("id");
      if (error) throw error;
      if (!data?.length)
        return json({ error: "No matching result for this removal key." }, 403);
      return json({ revoked: true });
    }
    if (b.action !== "publish") return json({ error: "Unknown action." }, 400);
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const key = await hash(
      `${secret}:${new Date().toISOString().slice(0, 10)}:${ip}`,
    );
    const slot = await db.rpc("wrapped_take_slot", { rate_key: key });
    if (slot.error) throw slot.error;
    if (!slot.data)
      return json(
        {
          error:
            "Too many publications from this connection. Try again in an hour.",
        },
        429,
      );
    const s = { ...emptyStudent, ...b.student };
    const issues = validate(s);
    if (issues.length) return json({ error: issues[0] }, 400);
    if (!["trailer", "phonk", "chill"].includes(s.music))
      return json({ error: "Unknown soundtrack." }, 400);
    if (!/^[\p{L}\p{N} ._'’-]{1,32}$/u.test(s.name))
      return json(
        { error: "Use a simple nickname with letters and numbers." },
        400,
      );
    const normalized = s.name.toLowerCase().replace(/[^a-z]/g, "");
    if (/fuck|shit|nigg|cunt|retard|fagg/.test(normalized))
      return json({ error: "Choose a different nickname." }, 400);
    const v = b.visibility;
    if (
      !v ||
      [
        "name",
        "passed",
        "rate",
        "personality",
        "achievements",
        "detentions",
      ].some((k) => typeof v[k] !== "boolean")
    )
      return json({ error: "Choose the fields to publish." }, 400);
    const payload = {
      year: YEAR,
      total: TOTAL_TESTS,
      music: s.music,
      ...(v.name ? { name: s.name } : {}),
      ...(v.passed ? { passed: s.passed, attempted: s.attempted } : {}),
      ...(v.rate ? { rate: rate(s) } : {}),
      ...(v.personality ? { personality: personality(s).title } : {}),
      ...(v.achievements ? { achievements: achievements(s) } : {}),
      ...(v.detentions ? { detentions: s.detentions } : {}),
    };
    let image: string | null = null;
    if (b.preview) {
      if (typeof b.preview !== "string" || b.preview.length > 1400000)
        return json({ error: "Preview too large." }, 400);
      const bytes = Uint8Array.from(atob(b.preview), (c) => c.charCodeAt(0));
      if (
        bytes.length < 24 ||
        bytes[0] !== 137 ||
        new DataView(bytes.buffer).getUint32(16) !== 1200 ||
        new DataView(bytes.buffer).getUint32(20) !== 630
      )
        return json({ error: "Invalid PNG." }, 400);
      const decoded = PNG.sync.read(Buffer.from(bytes), { checkCRC: true });
      if (decoded.width !== 1200 || decoded.height !== 630)
        return json({ error: "Invalid preview dimensions." }, 400);
      const clean = PNG.sync.write(decoded);
      image = clean.toString("base64");
    }
    const id = crypto.randomUUID();
    const { error } = await db.from("wrapped_results").upsert(
      {
        id,
        owner_hash: ownerHash,
        edition: YEAR,
        total_tests: TOTAL_TESTS,
        passed: s.passed,
        public_payload: payload,
        preview_png: image,
      },
      { onConflict: "owner_hash,edition" },
    );
    if (error) throw error;
    const shareOrigin = Deno.env.get("KURTS_WRAPPED_SHARE_ORIGIN");
    return json({
      id,
      url: shareOrigin
        ? `${shareOrigin.replace(/\/$/, "")}/?id=${id}`
        : `${site}#id=${id}`,
    });
  } catch (e) {
    console.error(
      "Wrapped API failure",
      e instanceof Error ? e.name : "Unknown",
    );
    return json(
      {
        error:
          "Could not process this request. Check the backend configuration or try again.",
      },
      400,
    );
  }
});
