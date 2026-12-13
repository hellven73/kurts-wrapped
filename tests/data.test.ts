import { BOSS_DURATION } from "../src/boss";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyStudent,
  validate,
  personality,
  rate,
  achievements,
  TOTAL_TESTS,
  detentionsPerScheduledTest,
} from "../src/data";
import { scenesFor } from "../src/director";
const base = { ...emptyStudent, name: "Test" };
test("zero, perfect, partial and high detention cases remain independent", () => {
  for (let attempted = 0; attempted <= 20; attempted++)
    for (let passed = 0; passed <= attempted; passed++)
      for (const detentions of [0, 1, 20, 99999]) {
        const s = { ...base, attempted, passed, detentions };
        assert.deepEqual(validate(s), []);
        assert.equal(rate(s), attempted ? (passed / attempted) * 100 : null);
        assert.equal(s.attempted - s.passed, attempted - passed);
      }
  assert.equal(personality({ ...base, passed: 20 }).title, "The Untouchable");
  assert.equal(
    personality({ ...base, passed: 20, detentions: 2 }).title,
    "The Final Boss",
  );
  assert.equal(
    personality({ ...base, detentions: 400 }).title,
    "The Detention DLC Owner",
  );
});
test("rejects invalid numbers and impossible streaks", () => {
  for (const s of [
    { ...base, passed: 21 },
    { ...base, passed: 1, attempted: 0 },
    { ...base, detentions: -1 },
    { ...base, detentions: 1.5 },
    { ...base, passed: NaN },
    { ...base, passed: 20, passStreak: 10 },
    { ...base, passed: 0, failStreak: 19 },
    { ...base, passed: 10, passStreak: 10, failStreak: 1 },
  ])
    assert.ok(validate(s).length);
  assert.deepEqual(
    validate({ ...base, passed: 10, passStreak: 5, failStreak: 2 }),
    [],
  );
});
test("validates streaks against all short real result sequences", () => {
  for (let n = 1; n <= 10; n++) {
    const possible = new Set<string>();
    for (let mask = 0; mask < 2 ** n; mask++) {
      let pass = 0,
        ps = 0,
        fs = 0,
        pm = 0,
        fm = 0;
      for (let i = 0; i < n; i++) {
        if ((mask >> i) & 1) {
          pass++;
          ps++;
          fs = 0;
          pm = Math.max(pm, ps);
        } else {
          fs++;
          ps = 0;
          fm = Math.max(fm, fs);
        }
      }
      possible.add(`${pass}:${pm}:${fm}`);
    }
    for (let p = 0; p <= n; p++)
      for (let a = 0; a <= p; a++)
        for (let b = 0; b <= n - p; b++) {
          const s = {
            ...base,
            attempted: n,
            passed: p,
            passStreak: a,
            failStreak: b,
          };
          assert.equal(
            validate(s).length === 0,
            possible.has(`${p}:${a}:${b}`),
            JSON.stringify(s),
          );
        }
  }
});
test("timeline stays within requested length and skips absent optional information", () => {
  for (const s of [
    base,
    { ...base, teacher: "Teacher", custom: [{ label: "X", value: "Y" }] },
  ]) {
    const scenes = scenesFor(s);
    assert.equal(
      scenes.some((x) => x.id === "details"),
      Boolean(s.teacher),
    );
    const total = scenes.at(-1)!.start + scenes.at(-1)!.duration;
    assert.ok(total >= 44 && total <= 66);
    for (let i = 1; i < scenes.length; i++)
      assert.equal(
        scenes[i].start,
        scenes[i - 1].start + scenes[i - 1].duration,
      );
  }
});
test("achievements and personality use supplied evidence", () => {
  assert.ok(!achievements(base).includes("Twenty out of twenty"));
  assert.ok(!personality(base).title.includes("Comeback"));
  assert.ok(
    achievements({ ...base, passed: 20 }).includes("Twenty out of twenty"),
  );
});

test("parody mode is explicit and does not alter academic statistics", () => {
  const plain = { ...base, rageMode: false };
  const parody = { ...base, rageMode: true };
  assert.equal(rate(plain), rate(parody));
  assert.deepEqual(achievements(plain), achievements(parody));
  assert.equal(personality(plain).title, personality(parody).title);
  assert.equal(
    scenesFor(plain).some((x) => x.id === "rage"),
    false,
  );
  assert.equal(
    scenesFor(parody).find((x) => x.id === "rage")?.duration,
    BOSS_DURATION,
  );
});

test("all scheduled counts and detention ratios use twenty tests", () => {
  assert.equal(TOTAL_TESTS, 20);
  assert.equal(emptyStudent.attempted, 20);
  assert.equal(detentionsPerScheduledTest({ ...base, detentions: 10 }), 0.5);
  assert.ok(validate({ ...base, attempted: 21 }).length);
  assert.equal(rate({ ...base, attempted: 20, passed: 10 }), 50);
});
