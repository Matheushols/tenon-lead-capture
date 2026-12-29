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

  test("thank you", async ({ page }) => {
    await page.goto("/thank-you");
    await expectAccessible(page);
  });

  test("sign in", async ({ page }) => {
    await page.goto("/admin/sign-in");
    await expectAccessible(page);
  });

  test("admin table and confirmation", async ({ page }) => {
    const name = someone("Axe");
    await saveEnquiry(name);
    await signIn(page);
    await expect(page.getByRole("columnheader")).toHaveCount(5);
    await expectAccessible(page);

    await page.getByRole("button", { name: `Delete enquiry from ${name}` }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectAccessible(page);
  });

  test("admin table while loading, empty and after an error", async ({ page }) => {
    await signIn(page);

    await page.route("**/api/leads*", () => undefined);
    await page.reload();
    await expect(page.getByText("Loading enquiries")).toBeVisible();
    await expectAccessible(page);

    await page.unrouteAll({ behavior: "ignoreErrors" });
    await page.route("**/api/leads*", (route) => route.fulfill({ status: 500, body: "" }));
    await page.reload();
    await expect(page.getByText("Something went wrong on our side")).toBeVisible();
    await expectAccessible(page);

    await page.unrouteAll();
    await page.route("**/api/leads*", (route) =>
      route.fulfill({ json: { items: [], nextCursor: null } }),
    );
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("No enquiries yet")).toBeVisible();
    await expectAccessible(page);
  });
});
