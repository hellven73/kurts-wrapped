export type CustomStat = { label: string; value: string };
export type Student = {
  name: string;
  passed: number;
  attempted: number;
  detentions: number;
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
  attempted: 40,
  detentions: 0,
  teacher: "",
  topic: "",
  achievement: "",
  funny: "",
  message: "",
  custom: [],
};
export const rate = (s: Student) =>
  s.attempted ? (s.passed / s.attempted) * 100 : null;
export function validate(s: Student) {
  const errors: string[] = [];
  if (!s.name.trim() || s.name.length > 32)
    errors.push("Enter a name or nickname, up to 32 characters.");
  if (!Number.isInteger(s.attempted) || s.attempted < 0 || s.attempted > 40)
    errors.push("Tests attempted must be a whole number from 0 to 40.");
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
  if (s.passed === 40 && s.detentions === 0)
    return {
      title: "The Untouchable",
      rule: "All 40 tests passed and zero detentions.",
    };
  if (s.passed === 40)
    return { title: "The Final Boss", rule: "All 40 scheduled tests passed." };
  if (s.detentions >= 20)
    return {
      title: "The Detention DLC Owner",
      rule: "20 or more detentions, independent of test results.",
    };
  if (p >= 90)
    return {
      title: "The Academic Weapon",
      rule: "At least 90% of attempted tests passed.",
    };
  if ((s.passStreak ?? 0) >= 10)
    return {
      title: "The Locked-In Legend",
      rule: "A reported passing streak of at least 10 tests.",
    };
  if (p >= 75)
    return {
      title: "The Calculator Overlord",
      rule: "At least 75% of attempted tests passed.",
    };
  if (p >= 50 && s.detentions >= 5)
    return {
      title: "The Mathematical Menace",
      rule: "At least 50% passed and 5–19 detentions.",
    };
  return {
    title: "The Professional Survivor",
    rule: "You attempted tests. That is a story worth telling.",
  };
}
export function achievements(s: Student) {
  return [
    s.achievement || null,
    s.passed === 40 ? "Forty out of forty" : null,
    s.detentions === 0 ? "Clean record" : null,
    (s.passStreak ?? 0) >= 5 ? `${s.passStreak}-test hot streak` : null,
    s.attempted === 40 ? "Full season completed" : null,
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
      passed: 34,
      detentions: 3,
      passStreak: 12,
      topic: "Trigonometry",
      funny: "When the answer was actually C.",
      achievement: "Finally understood quadratics",
    },
    {
      ...emptyStudent,
      name: "Sam",
      passed: 40,
      detentions: 0,
      passStreak: 40,
      teacher: "The one who gives hints",
      achievement: "The perfect season",
    },
    {
      ...emptyStudent,
      name: "Riley",
      passed: 18,
      detentions: 22,
      topic: "Algebra",
      message: "Next year, we lock in.",
    },
  ];
  return structuredClone(samples[Math.floor(Math.random() * samples.length)]);
}
export const captions = (s: Student) =>
  s.attempted === 0
    ? "The origin story starts next year."
    : s.passed === 40
      ? "No crumbs. No working left behind."
      : s.passed === 0
        ? "The comeback has a release date: next year."
        : (rate(s) ?? 0) >= 80
          ? "The calculator was just emotional support."
          : (rate(s) ?? 0) >= 50
            ? "Somehow, the maths started mathing."
            : "Character development. With extra working.";
export const formatRate = (s: Student) =>
  rate(s) === null ? "N/A" : `${Number(rate(s)!.toFixed(1))}%`;
