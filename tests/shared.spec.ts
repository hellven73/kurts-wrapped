import { test, expect } from "@playwright/test";
test("published links open in a fresh browser context and revocation removes them", async ({
  page,
  browser,
}) => {
  let published: Record<string, unknown> | null = null;
  const id = "f2b8f56a-07b6-4c3a-a05b-bd4977936dd1";
  const handler = async (route: any) => {
    const req = route.request();
    if (req.method() === "POST") {
      const b = req.postDataJSON();
      if (b.action === "revoke") {
        published = null;
        await route.fulfill({ json: { revoked: true } });
        return;
      }
      expect(b.student.message).toBe("");
      expect(b.student.detentions).toBe(3);
      expect(b.visibility.detentions).toBe(false);
      expect(b.preview.length).toBeGreaterThan(1000);
      published = {
        id,
        name: b.student.name,
        passed: b.student.passed,
        attempted: b.student.attempted,
        rate: (b.student.passed / 20) * 100,
        personality: "The Professional Survivor",
        achievements: ["Full season completed"],
        total: 20,
        year: 2026,
      };
      await route.fulfill({
        json: { id, url: `http://127.0.0.1:5173/kurts-wrapped/#id=${id}` },
      });
    } else
      await route.fulfill({
        status: published ? 200 : 404,
        json: published ?? {
          error: "This link was revoked or does not exist.",
        },
      });
  };
  await page.route("**/api**", handler);
  await page.goto("./");
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("Shared test");
  await page
    .getByRole("spinbutton", { name: "Total detentions", exact: true })
    .fill("3");
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Preview privately" }).click();
  await expect(
    page.getByRole("button", { name: "Share & save cards", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await page
    .getByRole("button", { name: "Share & save cards", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Download share card", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await page.getByText("Publish a result link", { exact: true }).click();
  await page.getByRole("button", { name: "Publish selected result" }).click();
  await expect(
    page.getByRole("link", { name: "Open your shared result" }),
  ).toBeVisible();
  const fresh = await browser.newContext();
  await fresh.route("**/api**", handler);
  const other = await fresh.newPage();
  await other.goto(`http://127.0.0.1:5173/kurts-wrapped/#id=${id}`);
  await expect(other.getByRole("heading", { level: 1 })).toHaveText(
    "Shared test’s year.",
  );
  await expect(other.getByText("Detentions", { exact: true })).toHaveCount(0);
  await other.getByRole("button", { name: "Replay shared Wrapped" }).click();
  await expect(
    other.getByRole("img", {
      name: "Animated film of the student's selected shared results",
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Revoke result link", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Open your shared result" }),
  ).toHaveCount(0);
  await other.reload();
  await expect(other.getByRole("heading", { level: 1 })).toHaveText(
    "This result isn’t available.",
  );
  await fresh.close();
});
