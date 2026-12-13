import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../preview-worker/worker.js";
test("preview worker escapes names, embeds the PNG URL and honours revocation", async () => {
  const original = globalThis.fetch;
  let revoked = false;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify(
        revoked
          ? { error: "Gone" }
          : {
              name: "<script>bad</script>",
              year: 2026,
              total: 20,
              passed: 19,
              personality: "The Almost Perfect",
            },
      ),
      { status: revoked ? 404 : 200 },
    )) as typeof fetch;
  try {
    const id = "f2b8f56a-07b6-4c3a-a05b-bd4977936dd1",
      env = {
        SITE_URL: "https://hellven73.github.io/kurts-wrapped/",
        WRAPPED_API_URL: "https://example.supabase.co/functions/v1/wrapped",
      };
    const r = await worker.fetch(
      new Request(`https://preview.example/?id=${id}`),
      env,
    );
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.ok(html.includes("&lt;script&gt;"));
    assert.ok(!html.includes("<script>bad"));
    assert.ok(html.includes("19/20"));
    assert.ok(html.includes("/image?id="));
    assert.equal(r.headers.get("cache-control"), "no-store");
    revoked = true;
    assert.equal(
      (
        await worker.fetch(
          new Request(`https://preview.example/?id=${id}`),
          env,
        )
      ).status,
      404,
    );
  } finally {
    globalThis.fetch = original;
  }
});
