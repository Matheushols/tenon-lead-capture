import { expect, type Page, test } from "@playwright/test";
import { openEnquiry, saveEnquiry, signIn, someone } from "./helpers.ts";

async function fillForm(page: Page, name: string, email = "helena@example.com") {
  await page.getByLabel("Message").fill("A 1950s armchair with a loose leg");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
}

const send = (page: Page) => page.getByRole("button", { name: "Send enquiry" }).click();

test("L22: a piece goes from the form to the workshop, and the client follows it", async ({
  page,
}) => {
  const name = someone("Helena");

  await page.goto("/");
  const photo = await page.screenshot();
  await page.getByText("Sofa", { exact: true }).click();
  await page
    .getByLabel("Add photos")
    .setInputFiles({ name: "sofa.png", mimeType: "image/png", buffer: photo });
  await expect(page.getByAltText("Photo 1")).toBeVisible();

  await fillForm(page, name, "helena");
  await send(page);
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeFocused();
  await expect(page.getByLabel("Name")).toHaveValue(name);

  await page.getByLabel("Email").fill("helena@example.com");
  await send(page);
  await expect(page.getByRole("heading", { name: "Thank you" })).toBeVisible();
  await expect(page.locator("[aria-current=step]")).toContainText("Received");
  const tracking = new URL(page.url()).pathname;

  await signIn(page);
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name: "Sofa" })).toBeVisible();
  const picture = page.getByAltText("Photo 1, open full size");
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);

  await page.getByRole("button", { name: "Mark as contacted" }).click();
  await page.getByLabel("Quote, in pounds").fill("240.50");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Quote of £240.50 saved.")).toBeVisible();
  await page.getByRole("button", { name: "Start the work" }).click();
  await expect(page.getByText("Work started")).toBeVisible();

  await page.goto(tracking);
  await expect(page.locator("[aria-current=step]")).toContainText("In the workshop");
  await expect(page.getByText("£240.50")).toBeVisible();
  await expect(page.getByText(name)).toHaveCount(0);

  await page.goto("/admin");
  await page.getByRole("link", { name }).click();
  await page.getByRole("button", { name: "Delete enquiry" }).click();
  await page.getByRole("button", { name: "Keep enquiry" }).click();
  await page.getByRole("button", { name: "Delete enquiry" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete enquiry" }).click();
  await expect(page.getByRole("heading", { name: "Enquiries" })).toBeVisible();
  await expect(page.getByText("Loading enquiries")).toBeHidden();
  await expect(page.getByRole("link", { name })).toHaveCount(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("L12: HTML in a message is shown as text", async ({ page }) => {
  const message = "<img src=x onerror=alert(1)> <b>bold</b>";
  await openEnquiry(page, await saveEnquiry(someone("Mallory"), message));

  await expect(page.getByText(message)).toBeVisible();
  await expect(page.locator("main img, main b")).toHaveCount(0);
});

test("a change made by someone else is explained, and the page is refreshed", async ({
  browser,
}) => {
  const id = await saveEnquiry(someone("Conflict"));
  const [anna, bruno] = await Promise.all([browser.newPage(), browser.newPage()]);
  await openEnquiry(anna, id);
  await openEnquiry(bruno, id);

  await anna.getByRole("button", { name: "Mark as contacted" }).click();
  await expect(anna.getByText("Moved to “Contacted”.")).toBeVisible();
  await bruno.getByLabel("Only the studio sees them").fill("Call before noon");
  await bruno.getByRole("button", { name: "Save notes" }).click();

  await expect(bruno.getByText("Someone else changed this enquiry")).toBeVisible();
  await expect(bruno.getByText("Client contacted")).toBeVisible();
  // What Bruno wrote is still there, ready to be saved again.
  await expect(bruno.getByLabel("Only the studio sees them")).toHaveValue("Call before noon");
  await bruno.getByRole("button", { name: "Save notes" }).click();
  await expect(bruno.getByText("Notes saved.")).toBeVisible();
});

test("what was typed survives a lost connection", async ({ page }) => {
  await page.route("**/api/leads", (route) => route.abort());
  await page.goto("/");
  await fillForm(page, "Helena Costa");

  await send(page);

  await expect(page.getByText("We could not reach the studio")).toBeVisible();
  await expect(page.getByLabel("Message")).toHaveValue("A 1950s armchair with a loose leg");
});

test("a file that is not a photo is explained", async ({ page }) => {
  await page.goto("/");

  await page
    .getByLabel("Add photos")
    .setInputFiles({ name: "fake.jpg", mimeType: "image/jpeg", buffer: Buffer.from("text") });

  await expect(page.getByText("One of the files could not be read")).toBeVisible();
});

test("a wrong tracking code is explained", async ({ page }) => {
  await page.goto("/track");
  await page.getByLabel("Tracking code").fill("abc");
  await page.getByRole("button", { name: "Show the repair" }).click();
  await expect(page.getByText("The code has 12 letters and numbers")).toBeVisible();

  await page.getByLabel("Tracking code").fill("0123-4567-89ab");
  await page.getByRole("button", { name: "Show the repair" }).click();
  await expect(page.getByText("We could not find an enquiry with this code")).toBeVisible();
});

test("the site and the studio work with the keyboard alone", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have no keyboard to test");
  await page.goto("/");
  const slider = page.getByRole("slider");
  await slider.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(slider).toHaveValue("49");

  await openEnquiry(page, await saveEnquiry(someone("Tab")));
  await page.getByRole("button", { name: "Mark as contacted" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Client contacted")).toBeVisible();

  const remove = page.getByRole("button", { name: "Delete enquiry" });
  await remove.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Keep enquiry" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();
});

test("enquiries are found by stage and by text", async ({ page }) => {
  const name = someone("Filter");
  await saveEnquiry(name);
  await signIn(page);
  const row = page.getByRole("link", { name });
  const stages = page.getByRole("group", { name: "Show stage" });

  await stages.getByRole("button", { name: "Finished" }).click();
  await expect(page.getByText("Loading enquiries")).toBeHidden();
  await expect(row).toHaveCount(0);

  await stages.getByRole("button", { name: "New" }).click();
  await expect(row).toBeVisible();

  await page.getByLabel("Search enquiries").fill("nobody has this name");
  await expect(page.getByText("Nothing found")).toBeVisible();
  await page.getByLabel("Search enquiries").fill(name.toUpperCase());
  await expect(row).toBeVisible();
});

test("a long list is loaded in pages", async ({ page }) => {
  const pageWith = (name: string, nextCursor: string | null) => ({
    items: [
      {
        id: name,
        name,
        email: "helena@example.com",
        message: "A chair with a loose leg",
        piece: "chair",
        status: "new",
        quote: null,
        notes: "",
        photoCount: 0,
        trackingCode: "0123456789AB",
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
  await expect(page.getByRole("link", { name: "Oldest" })).toHaveCount(0);

  await page.getByRole("button", { name: "Load more enquiries" }).click();

  await expect(page.getByRole("link", { name: "Oldest" })).toBeFocused();
  await expect(page.getByText("Newest")).toBeVisible();
  await expect(page.getByRole("button", { name: "Load more enquiries" })).toHaveCount(0);
});
