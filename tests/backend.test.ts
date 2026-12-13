import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { TOTAL_TESTS, YEAR } from "../src/config";
test("SQL enforces the edition, score limits, uniqueness, RLS and publication throttle", async () => {
  const db = new PGlite();
  await db.exec(
    "create role anon; create role authenticated; create role service_role;",
  );
  await db.exec(
    await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8"),
  );
  const insert = `insert into wrapped_results(owner_hash,edition,total_tests,passed,public_payload) values ($1,$2,$3,$4,$5)`;
  await db.query(insert, [
    "owner",
    YEAR,
    TOTAL_TESTS,
    TOTAL_TESTS,
    { total: TOTAL_TESTS, year: YEAR },
  ]);
  await assert.rejects(() =>
    db.query(insert, [
      "bad",
      YEAR,
      TOTAL_TESTS,
      TOTAL_TESTS + 1,
      { total: TOTAL_TESTS, year: YEAR },
    ]),
  );
  await assert.rejects(() =>
    db.query(insert, [
      "owner",
      YEAR,
      TOTAL_TESTS,
      0,
      { total: TOTAL_TESTS, year: YEAR },
    ]),
  );
  await assert.rejects(() =>
    db.query(insert, [
      "bad2",
      YEAR,
      TOTAL_TESTS + 1,
      0,
      { total: TOTAL_TESTS + 1, year: YEAR },
    ]),
  );
  await assert.rejects(() =>
    db.query(insert, [
      "wrong-rate",
      YEAR,
      TOTAL_TESTS,
      10,
      { total: TOTAL_TESTS, year: YEAR, rate: 100 },
    ]),
  );
  await assert.rejects(() =>
    db.query(insert, [
      "wrong-attempts",
      YEAR,
      TOTAL_TESTS,
      10,
      { total: TOTAL_TESTS, year: YEAR, attempted: 21 },
    ]),
  );
  await db.query(insert, [
    "rounding",
    YEAR,
    TOTAL_TESTS,
    11,
    { total: TOTAL_TESTS, year: YEAR, rate: 55.00000000000001 },
  ]);
  const student = {
    name: "Private test",
    passed: 11,
    attempted: 20,
    detentions: 2,
  };
  const saved = await db.query<{ id: string }>(
    "select wrapped_save_response($1,$2,$3,$4) as id",
    ["record-owner", YEAR, student, { music: "phonk" }],
  );
  const updated = await db.query<{ id: string }>(
    "select wrapped_save_response($1,$2,$3,$4) as id",
    [
      "record-owner",
      YEAR,
      { ...student, name: "Updated name" },
      { music: "chill" },
    ],
  );
  assert.equal(saved.rows[0].id, updated.rows[0].id);
  await assert.rejects(() =>
    db.query("select wrapped_save_response($1,$2,$3,$4)", [
      "bad-score",
      YEAR,
      { ...student, passed: 21 },
      {},
    ]),
  );
  await db.exec("set role anon");
  for (const name of [
    "wrapped_responses",
    "wrapped_admin_credentials",
    "wrapped_admin_sessions",
  ])
    await assert.rejects(() => db.query(`select * from ${name}`));
  await assert.rejects(() => db.query("select wrapped_gate('forbidden',60,1)"));
  await assert.rejects(() =>
    db.query("select wrapped_save_response('forbidden',2026,'{}','{}')"),
  );
  await assert.rejects(() => db.query("select * from wrapped_results"));
  await assert.rejects(() => db.query("select wrapped_take_slot('x')"));
  await db.exec("reset role");
  for (let i = 0; i < 7; i++) {
    const r = await db.query<{ ok: boolean }>(
      "select wrapped_take_slot('test') as ok",
    );
    assert.equal(r.rows[0].ok, i < 6);
  }
  const r = await db.query<{ relrowsecurity: boolean }>(
    "select relrowsecurity from pg_class where relname='wrapped_results'",
  );
  assert.equal(r.rows[0].relrowsecurity, true);
  await db.close();
});
