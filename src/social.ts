import { shareCard } from "./shareCard";
import {
  emptyStudent,
  validate,
  personality,
  achievements,
  type Student,
} from "./data";
import { TOTAL_TESTS, YEAR } from "./config";
export type Visibility = {
  name: boolean;
  passed: boolean;
  rate: boolean;
  personality: boolean;
  achievements: boolean;
  detentions: boolean;
};
export const defaultVisibility: Visibility = {
  name: true,
  passed: true,
  rate: true,
  personality: true,
  achievements: true,
  detentions: false,
};
export type Published = {
  id: string;
  name?: string;
  passed?: number;
  attempted?: number;
  rate?: number;
  personality?: string;
  achievements?: string[];
  detentions?: number;
  music?: Student["music"];
  year: number;
  total: number;
};
const endpoint = import.meta.env.VITE_WRAPPED_API_URL as string | undefined;
export const socialAvailable = !!endpoint;
export function publicResult(s: Student, v: Visibility): Omit<Published, "id"> {
  return {
    year: YEAR,
    total: TOTAL_TESTS,
    music: s.music,
    ...(v.name ? { name: s.name } : {}),
    ...(v.passed ? { passed: s.passed, attempted: s.attempted } : {}),
    ...(v.rate ? { rate: (s.passed / TOTAL_TESTS) * 100 } : {}),
    ...(v.personality ? { personality: personality(s).title } : {}),
    ...(v.achievements ? { achievements: achievements(s) } : {}),
    ...(v.detentions ? { detentions: s.detentions } : {}),
  };
}
export function ownerToken() {
  let token = localStorage.getItem("kw-owner-v1");
  if (!token) {
    const a = crypto.getRandomValues(new Uint8Array(32));
    token = Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
    localStorage.setItem("kw-owner-v1", token);
  }
  return token;
}
export function storedPublication() {
  try {
    return JSON.parse(localStorage.getItem("kw-publication-v1") ?? "null") as {
      id: string;
      url: string;
    } | null;
  } catch {
    return null;
  }
}
export async function api(path: string, body?: unknown) {
  if (!endpoint)
    throw new Error(
      "Live sharing are not connected yet. PNG downloads work now.",
    );
  const r = await fetch(`${endpoint.replace(/\/$/, "")}${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok)
    throw new Error(
      data.error ?? "The service is unavailable. Try again shortly.",
    );
  return data;
}
export async function publish(s: Student, v: Visibility) {
  const errors = validate(s);
  if (errors.length) throw new Error(errors[0]);
  const card = await shareCard(publicResult(s, v), "landscape", "poster");
  const preview = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("Could not prepare link preview."));
    reader.readAsDataURL(card);
  });
  const r = await api("", {
    action: "publish",
    preview,
    owner: ownerToken(),
    student: {
      ...emptyStudent,
      name: v.name ? s.name : "Anonymous",
      passed: s.passed,
      attempted: s.attempted,
      detentions: s.detentions,
      music: s.music,
      passStreak: v.achievements ? s.passStreak : undefined,
      achievement: v.achievements ? s.achievement : "",
    },
    visibility: v,
  });
  const saved = { id: r.id, url: r.url };
  localStorage.setItem("kw-publication-v1", JSON.stringify(saved));
  return saved;
}
export async function revoke() {
  const saved = storedPublication();
  if (!saved) return;
  await api("", { action: "revoke", owner: ownerToken(), id: saved.id });
  localStorage.removeItem("kw-publication-v1");
}
export function replayStudent(r: Published): Student | null {
  if (
    r.passed === undefined ||
    r.attempted === undefined ||
    r.detentions === undefined ||
    !r.personality ||
    !r.achievements
  )
    return null;
  const s = {
    ...emptyStudent,
    name: r.name ?? "Anonymous",
    passed: r.passed,
    attempted: r.attempted,
    detentions: r.detentions,
    music: r.music,
  };
  return validate(s).length ? null : s;
}
