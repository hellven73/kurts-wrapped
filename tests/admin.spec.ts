import { test, expect } from "@playwright/test";
test("admin route requires a backend session and safely renders names and private choices", async ({
  page,
}, info) => {
  const endpoint = "**/functions/v1/kurts-wrapped";
  let authenticated = false,
    deleted = false;
  let listReads = 0;
  const row = {
    id: "91c187cb-0443-4e09-9fc4-761b99bc0180",
    edition: 2026,
    payload: {
      name: "<img onerror=alert(1)>",
      passed: 11,
      attempted: 20,
      detentions: 2,
      music: "phonk",
      teacher: "Teacher",
      topic: "Algebra",
      achievement: "Finally understood fractions",
      funny: "A test moment",
      message: '=HYPERLINK("example")',
      custom: [{ label: "Homework", value: "Complete" }],
    },
    choices: { music: "phonk", shareFormat: "landscape", reducedMotion: true },
    consent_version: "named-results-v1",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  await page.route(endpoint, async (route) => {
    const b = route.request().postDataJSON();
    if (b.action === "admin-login") {
      if (b.password === "test-only-password") {
        authenticated = true;
        return route.fulfill({
          json: { session: "a".repeat(64), expires: Date.now() + 1800000 },
        });
      }
      return route.fulfill({
        status: 401,
        json: { error: "Incorrect password." },
      });
    }
    if (!authenticated || b.session !== "a".repeat(64))
      return route.fulfill({
        status: 401,
        json: { error: "Sign in to view student records." },
      });
    if (b.action === "admin-list") {
      listReads++;
      return route.fulfill({
        json: { rows: deleted ? [] : [row], total: deleted ? 0 : 1 },
      });
    }
    if (b.action === "admin-delete") {
      deleted = true;
      return route.fulfill({ json: { deleted: true } });
    }
    if (b.action === "admin-logout") {
      authenticated = false;
      return route.fulfill({ json: { signedOut: true } });
    }
    return route.fulfill({ status: 400, json: { error: "Unknown action" } });
  });
  await page.goto("administration");
  await expect(
    page.getByRole("heading", { name: "Administration.", exact: true }),
  ).toBeVisible();
  await expect(page.locator("table")).toHaveCount(0);
  await page.getByLabel("Admin password").fill("wrong");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Incorrect password.");
  await expect(page.locator("table")).toHaveCount(0);
  await page.getByLabel("Admin password").fill("test-only-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Student results." }),
  ).toBeVisible();
  await expect(page.getByRole("rowheader")).toHaveText(row.payload.name);
  await expect.poll(() => listReads, { timeout: 5000 }).toBeGreaterThan(1);
  await expect(page.locator("tbody img")).toHaveCount(0);
  await page.getByRole("button", { name: "View record" }).click();
  await expect(page.getByText("Algebra", { exact: true })).toBeVisible();
  await expect(page.getByText("landscape", { exact: true })).toBeVisible();
  await page.screenshot({
    path: `../verification/admin-${info.project.name}.png`,
    fullPage: true,
  });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export filtered CSV" }).click();
  expect((await download).suggestedFilename()).toContain("private-records.csv");
  await page
    .getByRole("button", { name: "Delete private record", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm permanent deletion" })
    .click();
  await expect(page.getByRole("rowheader")).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Admin password")).toBeVisible();
  await expect(page.locator("table")).toHaveCount(0);
});
test("named record saving is explicit, captures choices and supports withdrawal", async ({
  page,
}) => {
  const posts: any[] = [];
  await page.route("**/functions/v1/kurts-wrapped", async (route) => {
    const b = route.request().postDataJSON();
    posts.push(b);
    await route.fulfill({
      json: {
        id: "91c187cb-0443-4e09-9fc4-761b99bc0180",
        saved: true,
        deleted: true,
      },
    });
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("Named test");
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Preview privately" }).click();
  await expect(
    page.getByRole("button", { name: "Share & save cards", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await page.waitForTimeout(1200);
  expect(posts.filter((x) => x.action === "save-response")).toHaveLength(0);
  await page.getByRole("button", { name: "Edit my numbers" }).click();
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page
    .getByRole("button", { name: "Save & preview", exact: true })
    .click();
  await expect
    .poll(() => posts.filter((x) => x.action === "save-response").length)
    .toBeGreaterThan(0);
  const saved = posts.find((x) => x.action === "save-response");
  expect(saved.student.name).toBe("Named test");
  expect(saved.consent).toBe("named-results-v1");
  await page.getByRole("button", { name: "Phonk", exact: true }).click();
  await expect
    .poll(() =>
      posts
        .filter((x) => x.action === "save-response")
        .some((x) => x.choices.music === "phonk"),
    )
    .toBe(true);
  await page.locator(".record-management > summary").click();
  await page.getByRole("button", { name: "Remove my private record" }).click();
  await expect
    .poll(() => posts.some((x) => x.action === "withdraw-response"))
    .toBe(true);
  await expect(
    page.getByRole("button", { name: "Remove my private record" }),
  ).toHaveCount(0);
});
test("a failed preview save is visible and can be retried", async ({
  page,
}) => {
  let attempts = 0;
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/functions/v1/kurts-wrapped", async (route) => {
    const b = route.request().postDataJSON();
    if (b.action === "save-response") {
      attempts++;
      await route.fulfill({
        status: attempts === 1 ? 503 : 200,
        json:
          attempts === 1
            ? { error: "Temporary save failure" }
            : { id: "91c187cb-0443-4e09-9fc4-761b99bc0180", saved: true },
      });
    } else await route.fulfill({ json: { deleted: true } });
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("Retry test");
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page
    .getByRole("button", { name: "Save & preview", exact: true })
    .click();
  await expect(page.getByRole("button", { name: "Retry saving" })).toBeVisible({
    timeout: 30000,
  });
  await page.getByRole("button", { name: "Retry saving" }).click();
  await expect(page.locator(".record-management>summary")).toHaveText(
    "Saved for site owner",
    { timeout: 30000 },
  );
  expect(attempts).toBe(2);
  expect(errors).toEqual([]);
});
