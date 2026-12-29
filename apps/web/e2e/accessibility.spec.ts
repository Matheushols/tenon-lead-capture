import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { saveEnquiry, signIn, someone } from "./helpers.ts";

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map((n) => n.html) }))).toEqual([]);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow, "nothing is cut at the side").toBeLessThanOrEqual(0);
}

test.describe("L23: every screen is accessible", () => {
  test("form, empty and with errors", async ({ page }) => {
    await page.goto("/");
    await expectAccessible(page);

    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page.getByLabel("Name")).toHaveAccessibleDescription("Enter your name");
    await expectAccessible(page);
  });

  test("following a repair", async ({ page }) => {
    await page.goto("/track");
    await expectAccessible(page);

    await page.goto("/track/0123456789AB");
    await expect(page.getByText("We could not find")).toBeVisible();
    await expectAccessible(page);

    for (const status of ["new", "finished", "declined"]) {
      const json = { piece: "sofa", status, quote: 24_000, receivedAt: "2026-03-16T13:05:00.000Z" };
      await page.route("**/api/tracking/*", (route) => route.fulfill({ json }));
      await page.reload();
      await expect(page.getByText("£240")).toBeVisible();
      await expectAccessible(page);
    }
  });

  test("sign in", async ({ page }) => {
    await page.goto("/admin/sign-in");
    await expectAccessible(page);
  });

  test("list, details and confirmation", async ({ page }) => {
    const id = await saveEnquiry(someone("Axe"));
    await signIn(page);
    await expect(page.getByText("Waiting for a first answer")).toBeVisible();
    await expectAccessible(page);

    await page.goto(`/admin/enquiries/${id}`);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Enter an amount")).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("button", { name: "Delete enquiry" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectAccessible(page);
  });

  test("list while loading, empty and after an error", async ({ page }) => {
    await signIn(page);

    await page.route("**/api/leads?*", () => undefined);
    await page.reload();
    await expect(page.getByText("Loading enquiries")).toBeVisible();
    await expectAccessible(page);

    await page.unrouteAll({ behavior: "ignoreErrors" });
    await page.route("**/api/leads?*", (route) => route.fulfill({ status: 500, body: "" }));
    await page.reload();
    await expect(page.getByText("Something went wrong on our side")).toBeVisible();
    await expectAccessible(page);

    await page.unrouteAll();
    await page.route("**/api/leads?*", (route) =>
      route.fulfill({ json: { items: [], nextCursor: null } }),
    );
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("No enquiries yet")).toBeVisible();
    await expectAccessible(page);
  });
});
