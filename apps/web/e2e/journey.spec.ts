import { expect, type Page, test } from "@playwright/test";
import { saveEnquiry, signIn, someone } from "./helpers.ts";

test("L22: an enquiry is sent, read, answered and deleted", async ({ page }) => {
  const name = someone("Helena");

  await page.goto("/");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill("helena");
  await page.getByLabel("Message").fill("A 1950s armchair with a loose leg");
  await page.getByRole("button", { name: "Send enquiry" }).click();

  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeFocused();
  await expect(page.getByLabel("Name")).toHaveValue(name);

  await page.getByLabel("Email").fill("helena@example.com");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByRole("heading", { name: "Thank you" })).toBeVisible();

  await signIn(page);
  const row = page.getByRole("row").filter({ hasText: name });
  await expect(row).toContainText("A 1950s armchair with a loose leg");
  await row.getByRole("button", { name: "Mark as contacted" }).click();
  await expect(row.getByText("Contacted", { exact: true })).toBeVisible();

  await row.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Keep enquiry" }).click();
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete enquiry", exact: true }).click();
  await expect(row).toHaveCount(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("L12: HTML in a message is shown as text", async ({ page }) => {
  const name = someone("Mallory");
  await saveEnquiry(name, "<img src=x onerror=alert(1)> <b>bold</b>");

  await signIn(page);

  const row = page.getByRole("row").filter({ hasText: name });
  await expect(row).toContainText("<img src=x onerror=alert(1)> <b>bold</b>");
  await expect(row.locator("img, b")).toHaveCount(0);
});

test("a change made by someone else is explained, and the row is refreshed", async ({
  browser,
}) => {
  const name = someone("Conflict");
  await saveEnquiry(name);
  const [anna, bruno] = await Promise.all([browser.newPage(), browser.newPage()]);
  await signIn(anna);
  await signIn(bruno);
  const rowOf = (page: Page) => page.getByRole("row").filter({ hasText: name });
  const contact = (page: Page) =>
    rowOf(page).getByRole("button", { name: "Mark as contacted" }).click();
  await expect(rowOf(bruno)).toBeVisible();

  await contact(anna);
  await expect(rowOf(anna).getByText("Contacted", { exact: true })).toBeVisible();
  await contact(bruno);

  await expect(bruno.getByText(`Someone else changed the enquiry from ${name}`)).toBeVisible();
  await expect(rowOf(bruno).getByText("Contacted", { exact: true })).toBeVisible();
});

test("what was typed survives a lost connection", async ({ page }) => {
  await page.route("**/api/leads", (route) => route.abort());
  await page.goto("/");
  await page.getByLabel("Name").fill("Helena Costa");
  await page.getByLabel("Email").fill("helena@example.com");
  await page.getByLabel("Message").fill("A 1950s armchair with a loose leg");

  await page.getByRole("button", { name: "Send enquiry" }).click();

  await expect(page.getByText("We could not reach the studio")).toBeVisible();
  await expect(page.getByLabel("Message")).toHaveValue("A 1950s armchair with a loose leg");
});

test("an enquiry is answered with the keyboard alone", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have no keyboard to test");
  const name = someone("Tab");
  await saveEnquiry(name);
  await signIn(page);
  const change = page.getByRole("button", { name: `Mark as contacted, enquiry from ${name}` });
  const remove = page.getByRole("button", { name: `Delete enquiry from ${name}` });

  await change.focus();
  await page.keyboard.press("Tab");
  await expect(remove).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Keep enquiry" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText(`The enquiry from ${name} is marked as contacted.`)).toBeVisible();
});

test("the table shows one status at a time", async ({ page }) => {
  const name = someone("Filter");
  await saveEnquiry(name);
  await signIn(page);
  const row = page.getByRole("row").filter({ hasText: name });

  await page.getByRole("button", { name: "Contacted", exact: true }).click();
  await expect(page.getByText("Loading enquiries")).toBeHidden();
  await expect(row).toHaveCount(0);

  await page.getByRole("button", { name: "New", exact: true }).click();
  await expect(row).toBeVisible();
});

test("a long table is loaded in pages", async ({ page }) => {
  const pageWith = (name: string, nextCursor: string | null) => ({
    items: [
      {
        id: name,
        name,
        email: "helena@example.com",
        message: "A chair with a loose leg",
        status: "new",
        version: 1,
        createdAt: "2026-03-16T13:05:00.000Z",
      },
    ],
    nextCursor,
  });
  // The pages themselves are tested in the API. Many rows here would disturb the other tests.
  await page.route("**/api/leads?*", (route) => {
    const second = new URL(route.request().url()).searchParams.get("cursor") === "second";
    return route.fulfill({
      json: second ? pageWith("Oldest", null) : pageWith("Newest", "second"),
    });
  });
  await signIn(page);
  await expect(page.getByText("Oldest")).toHaveCount(0);

  await page.getByRole("button", { name: "Load more enquiries" }).click();

  await expect(page.getByRole("row").filter({ hasText: "Oldest" })).toBeFocused();
  await expect(page.getByText("Newest")).toBeVisible();
  await expect(page.getByRole("button", { name: "Load more enquiries" })).toHaveCount(0);
});
