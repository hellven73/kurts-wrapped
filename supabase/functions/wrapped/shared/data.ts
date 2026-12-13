import type { MusicStyle } from "./music.ts";
import { TOTAL_TESTS, PERFECT } from "./config.ts";
export { TOTAL_TESTS } from "./config.ts";
export type CustomStat = { label: string; value: string };
export type Student = {
  name: string;
  passed: number;
  attempted: number;
  detentions: number;
  music?: MusicStyle;
  passStreak?: number;
  failStreak?: number;
  teacher: string;
  topic: string;
  achievement: string;
  funny: string;
  message: string;
  custom: CustomStat[];
};
export const emptyStudent: Student = {
  name: "",
  passed: 0,
  attempted: TOTAL_TESTS,
  detentions: 0,
  music: "trailer",
  teacher: "",
  topic: "",
  achievement: "",
  funny: "",
  message: "",
  custom: [],
};
export const rate = (s: Student) => (s.passed / TOTAL_TESTS) * 100;
export function validate(s: Student) {
  const errors: string[] = [];
  if (!s.name.trim() || s.name.length > 32)
    errors.push("Enter a name or nickname, up to 32 characters.");
  if (
    !Number.isInteger(s.attempted) ||
    s.attempted < 0 ||
    s.attempted > TOTAL_TESTS
  )
    errors.push(
      `Tests attempted must be a whole number from 0 to ${TOTAL_TESTS}.`,
    );
  if (!Number.isInteger(s.passed) || s.passed < 0 || s.passed > s.attempted)
    errors.push(
      "Tests passed must be a whole number between 0 and tests attempted.",
    );
  if (
    !Number.isSafeInteger(s.detentions) ||
    s.detentions < 0 ||
    s.detentions > 99999
  )
    errors.push("Detentions must be a whole number from 0 to 99,999.");
  if (
    s.passStreak !== undefined &&
    (!Number.isInteger(s.passStreak) ||
      s.passStreak < 0 ||
      s.passStreak > s.passed ||
      (s.passed > 0 && s.passStreak === 0))
  )
    errors.push(
      "Passing streak must be between 1 and your passes, or 0 if you passed no tests.",
    );
  const failed = s.attempted - s.passed;
  if (
    s.failStreak !== undefined &&
    (!Number.isInteger(s.failStreak) ||
      s.failStreak < 0 ||
      s.failStreak > failed ||
      (failed > 0 && s.failStreak === 0))
  )
    errors.push(
      "Failing streak must be between 1 and your tests not passed, or 0 if none.",
    );
  if (
    s.passStreak !== undefined &&
    s.passed > 0 &&
    s.passed > s.passStreak * (failed + 1)
  )
    errors.push(
      "That passing streak is too short for this combination of passes and attempts.",
    );
  if (
    s.failStreak !== undefined &&
    failed > 0 &&
    failed > s.failStreak * (s.passed + 1)
  )
    errors.push(
      "That failing streak is too short for this combination of passes and attempts.",
    );
  if (
    s.passStreak !== undefined &&
    s.failStreak !== undefined &&
    s.passStreak > 0 &&
    s.failStreak > 0
  ) {
    const a = Math.ceil(s.passed / s.passStreak),
      b = s.passed - s.passStreak + 1,
      c = Math.ceil(failed / s.failStreak),
      d = failed - s.failStreak + 1;
    if (a > d + 1 || c > b + 1)
      errors.push("Those two longest streaks cannot both fit your results.");
  }
  if (
    [s.teacher, s.topic, s.achievement, s.funny, s.message].some(
      (x) => x.length > 100,
    )
  )
    errors.push("Keep each optional answer to 100 characters.");
  if (
    s.custom.length > 4 ||
    s.custom.some(
      (x) =>
        !x.label.trim() ||
        !x.value.trim() ||
        x.label.length > 32 ||
        x.value.length > 60,
    )
  )
    errors.push(
      "Custom stats need a label (32 characters) and value (60 characters). Maximum four.",
    );
  return errors;
}
export function personality(s: Student) {
  const p = rate(s) ?? 0;
  if (s.attempted === 0)
    return {
      title: "The Next Chapter",
      rule: "No tests attempted yet. Your story is still loading.",
    };
  if (s.passed === TOTAL_TESTS && s.detentions === 0)
    return {
      title: "The Untouchable",
      rule: `All ${TOTAL_TESTS} tests passed and zero detentions.`,
    };
  if (s.passed === TOTAL_TESTS)
    return {
      title: "The Final Boss",
      rule: `All ${TOTAL_TESTS} scheduled tests passed.`,
    };
  if (s.passed === TOTAL_TESTS - 1)
    return {
      title: "The Almost Perfect",
      rule: `${TOTAL_TESTS - 1}/${TOTAL_TESTS} tests passed. One mark from a perfect season.`,
    };
  if (s.passed === TOTAL_TESTS / 2 && s.detentions === 0)
    return {
      title: "The Anomaly",
      rule: `${TOTAL_TESTS / 2}/${TOTAL_TESTS} tests passed, with zero detentions.`,
    };
  if (s.passed >= Math.ceil(TOTAL_TESTS * 0.9) && s.detentions === 0)
    return {
      title: "The Locked-In Legend",
      rule: `At least ${Math.ceil(TOTAL_TESTS * 0.9)}/${TOTAL_TESTS} tests passed and zero detentions.`,
    };
  if (s.detentions >= 20)
    return {
      title: "The Detention DLC Owner",
      rule: "20 or more detentions, independent of test results.",
    };
  if (p >= 90)
    return {
      title: "The Academic Weapon",
      rule: "At least 90% of scheduled tests passed.",
    };
  if (p >= 75)
    return {
      title: "The Calculator Overlord",
      rule: "At least 75% of scheduled tests passed.",
    };
  if (p >= 50 && s.detentions >= 5)
    return {
      title: "The Mathematical Menace",
      rule: "At least 50% passed and 5–19 detentions.",
    };
  return {
    title: "The Professional Survivor",
    rule: "You showed up. The plot continues.",
  };
}
export function achievements(s: Student) {
  return [
    s.achievement || null,
    s.passed === TOTAL_TESTS ? `${PERFECT} Club` : null,
    s.detentions === 0 ? "Clean record" : null,
    rareIdentity(s)?.emblem ?? null,
    (s.passStreak ?? 0) >= 5 ? `${s.passStreak}-test hot streak` : null,
    s.attempted === TOTAL_TESTS ? "Full season completed" : null,
  ].filter(Boolean) as string[];
}
export function details(s: Student): CustomStat[] {
  return [
    {
      label: "Longest passing streak",
      value: s.passStreak !== undefined ? `${s.passStreak} tests` : "",
    },
    {
      label: "Longest failing streak",
      value: s.failStreak !== undefined ? `${s.failStreak} tests` : "",
    },
    { label: "Favourite teacher", value: s.teacher },
    { label: "The final boss topic", value: s.topic },
    { label: "Biggest achievement", value: s.achievement },
    { label: "Core memory", value: s.funny },
    { label: "A note to future you", value: s.message },
    ...s.custom,
  ].filter((x) => x.value.trim());
}
export function example(): Student {
  const samples: Student[] = [
    {
      ...emptyStudent,
      name: "Alex",
      passed: 17,
      detentions: 3,
      passStreak: 6,
      topic: "Trigonometry",
      funny: "When the answer was actually C.",
      achievement: "Finally understood quadratics",
    },
    {
      ...emptyStudent,
      name: "Sam",
      passed: TOTAL_TESTS,
      detentions: 0,
      passStreak: TOTAL_TESTS,
      teacher: "The one who gives hints",
      achievement: "The perfect season",
    },
    {
      ...emptyStudent,
      name: "Riley",
      passed: 9,
      detentions: 22,
      topic: "Algebra",
      message: "Next year, we lock in.",
    },
  ];
  return structuredClone(samples[Math.floor(Math.random() * samples.length)]);
}
export function shortName(s: Student) {
  const name = s.name.trim().split(/\s+/)[0] || "you";
  return name.length > 18 ? name.slice(0, 17) + "…" : name;
}
export function personalNotes(s: Student) {
  const name = shortName(s);
  const brief = (text: string) =>
    text.length > 30 ? text.slice(0, 29) + "…" : text;
  return {
    greeting: `${name}, this one's just for you.`,
    passing:
      (s.passStreak ?? 0) >= 5
        ? `${s.passStreak} in a row. That felt good.`
        : s.passed === TOTAL_TESTS
          ? "You can be proud of this one."
          : s.passed > 0
            ? "Every one of those counts."
            : "One year doesn’t define you.",
    margin: s.topic
      ? `${brief(s.topic)}. Yeah… that one.`
      : s.teacher
        ? `A little thank-you to ${brief(s.teacher)}.`
        : "Just one part of your story.",
    closing: s.message.trim() || `Keep this one, ${name}.`,
  };
}
export const captions = (s: Student) => {
  const name = shortName(s);
  return s.attempted === 0
    ? `${name}, your story is still loading.`
    : s.passed === TOTAL_TESTS
      ? `${PERFECT}, ${name}. Okay, you cooked.`
      : s.passed === 0
        ? `A training arc, ${name}. We go again.`
        : (rate(s) ?? 0) >= 80
          ? `${name}, you were pretty locked in.`
          : (rate(s) ?? 0) >= 50
            ? `${name}, the maths was mostly mathing.`
            : `You made it through, ${name}. That counts.`;
};
export const formatRate = (s: Student) => `${Number(rate(s).toFixed(1))}%`;

export const detentionsPerScheduledTest = (s: Student) =>
  s.detentions / TOTAL_TESTS;

export function rareIdentity(s: Student) {
  const identities: Record<
    string,
    {
      color: string;
      ink: string;
      emblem: string;
      message: string;
      kind: string;
    }
  > = {
    "The Untouchable": {
      color: "#d8ffe7",
      ink: "#082c24",
      emblem: "CLEAN SWEEP",
      message: "Every test. Not a single detention.",
      kind: "orbit",
    },
    "The Final Boss": {
      color: "#e6b96b",
      ink: "#29170b",
      emblem: "PERFECT SEASON",
      message: "Nothing left to prove.",
      kind: "monolith",
    },
    "The Almost Perfect": {
      color: "#ff775b",
      ink: "#281019",
      emblem: "THE MISSING MARK",
      message: "Somewhere, one test is still celebrating.",
      kind: "missing",
    },
    "The Anomaly": {
      color: "#87e3ff",
      ink: "#0c2034",
      emblem: "EXACTLY BALANCED",
      message: "Perfectly unpredictable. Somehow completely balanced.",
      kind: "split",
    },
    "The Locked-In Legend": {
      color: "#cbfa4a",
      ink: "#18220b",
      emblem: "LOCKED IN",
      message: "Focus looks good on you.",
      kind: "lock",
    },
  };
  return identities[personality(s).title] ?? null;
}
