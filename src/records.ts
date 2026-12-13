import { api, ownerToken, socialAvailable } from "./social";
import type { Student } from "./data";
export const RECORD_CONSENT = "named-results-v1";
export type RecordChoices = {
  music?: string;
  lowQuality?: boolean;
  reducedMotion?: boolean;
  volume?: number;
  muted?: boolean;
  exportWidth?: number;
  exportFormat?: string;
  shareFormat?: string;
  shareDesign?: string;
  sharePalette?: string;
  shareVisibility?: Record<string, boolean>;
};
export function hasPrivateRecord() {
  return !!localStorage.getItem("kw-private-record-v1");
}
let saves = Promise.resolve();
export function saveResponse(student: Student, choices: RecordChoices) {
  const work = saves
    .catch(() => {})
    .then(async () => {
      if (!socialAvailable)
        throw new Error(
          "Saving is not connected. Your results remain on this device.",
        );
      const data = await api("", {
        action: "save-response",
        owner: ownerToken(),
        consent: RECORD_CONSENT,
        student,
        choices,
      });
      localStorage.setItem("kw-private-record-v1", data.id);
      return data.id as string;
    });
  saves = work.then(
    () => {},
    () => {},
  );
  return work;
}
export async function withdrawResponse() {
  await saves.catch(() => {});
  await api("", { action: "withdraw-response", owner: ownerToken() });
  localStorage.removeItem("kw-private-record-v1");
}
export type AdminRow = {
  id: string;
  edition: number;
  payload: Student;
  choices: RecordChoices;
  consent_version: string;
  created_at: string;
  updated_at: string;
};
export async function adminRequest(
  action: string,
  token?: string,
  details: Record<string, unknown> = {},
) {
  return api("", { action, ...details, ...(token ? { session: token } : {}) });
}
export function recordsCSV(rows: AdminRow[]) {
  const safe = (v: unknown) => {
    let s = typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
    if (/^\s*[=+\-@]|^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const fields = [
    "Name",
    "Tests passed",
    "Tests attempted",
    "Detentions",
    "Passing streak",
    "Failing streak",
    "Favourite teacher",
    "Hardest topic",
    "Achievement",
    "Funniest moment",
    "Personal message",
    "Custom statistics",
    "Choices",
    "Created",
    "Updated",
  ];
  return [
    fields.map(safe).join(","),
    ...rows.map((r) =>
      [
        r.payload.name,
        r.payload.passed,
        r.payload.attempted,
        r.payload.detentions,
        r.payload.passStreak,
        r.payload.failStreak,
        r.payload.teacher,
        r.payload.topic,
        r.payload.achievement,
        r.payload.funny,
        r.payload.message,
        r.payload.custom,
        r.choices,
        r.created_at,
        r.updated_at,
      ]
        .map(safe)
        .join(","),
    ),
  ].join("\r\n");
}
