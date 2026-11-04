import { expect, test, type Page } from "@playwright/test";
import { addCategory, addItem, login, unique } from "./helpers";

/* SCRUM-24 (POS-E2-FE-TEST): the E2 menu and pricing screens against the real API. */

/** The price grid narrowed to one category. */
async function openPrices(page: Page, category: string) {
  await page.goto("/preview/menu/prices");
  await page.getByLabel("Category").click();
  await page.getByRole("option", { name: category }).click();
}

test("T-E2-FE-01 an item without an English name is refused, and its type can't be left empty", async ({ page }) => {
  await login(page, "/preview/menu/categories");
  await addCategory(page, unique("T01"));

  await page.getByRole("button", { name: "Add item" }).click();
  const dialog = page.getByRole("dialog");
  // the type always holds a value: it starts on "Prepared" and offers no empty choice
  await expect(dialog.getByLabel("Item type")).toContainText("Prepared in the branch");
  await dialog.getByLabel("Item type").click();
  await expect(page.getByRole("option")).toHaveText(["Stock — sold as it is", "Prepared in the branch", "Made in the factory"]);
  await page.getByRole("option", { name: "Prepared in the branch" }).click();

  await dialog.getByLabel("Name in Arabic").fill("صنف بلا اسم إنجليزي");
  await dialog.getByRole("tab", { name: "Sizes and prices" }).click();
  await dialog.getByLabel("Size (Arabic)").fill("عادي");
  await dialog.getByLabel("Size (English)").fill("Regular");
  await dialog.getByRole("button", { name: "Create item" }).click();

  // refused with a clear message, and the card jumps back to the tab that has the problem
  await expect(dialog.getByText("Write the name in English")).toBeVisible();
  await expect(dialog.getByRole("tab", { name: "General" })).toHaveAttribute("aria-selected", "true");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("No items in this category yet")).toBeVisible();
});

test("T-E2-FE-02 an item with three sizes and a printer station is saved", async ({ page }) => {
  test.info().annotations.push({
    type: "not covered",
    description: "\"Appears in the order screen\": the order screen (E3) has no real API yet, so the sizes are checked in the item list, the item card and the price grid instead.",
  });
  await login(page, "/preview/menu/categories");
  const category = unique("T02");
  await addCategory(page, category);
  const name = unique("Mixed grill");
  await addItem(page, name, ["Small", "Medium", "Large"], "Bar");

  const row = page.getByRole("row", { name: new RegExp(name) });
  await expect(row).toContainText("Small · Medium · Large");
  await expect(row).toContainText("Bar");

  // reload from the server and open the card: the sizes and the station were saved
  await page.reload();
  await page.getByRole("button", { name: new RegExp(`^${category}`) }).click();
  await page.getByRole("row", { name: new RegExp(name) }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Sizes and prices" }).click();
  for (const [i, size] of ["Small", "Medium", "Large"].entries()) await expect(dialog.getByLabel("Size (English)").nth(i)).toHaveValue(size);
  await dialog.getByRole("tab", { name: "Printing" }).click();
  await expect(dialog.getByRole("radio", { name: /^Bar/ })).toHaveAttribute("aria-checked", "true");
  await dialog.getByRole("button", { name: "Cancel" }).click();

  // each size is a sellable line in the price grid
  await openPrices(page, category);
  await expect(page.locator("tbody tr").filter({ hasText: name })).toHaveCount(3);
});

test("T-E2-FE-03 leaving the price grid with 20 unsaved prices warns, and changed cells stay marked until saved", async ({ page }) => {
  await login(page, "/preview/menu/categories");
  const category = unique("T03");
  await addCategory(page, category);
  const name = unique("Tandoori platter");
  await addItem(page, name, ["Quarter", "Half", "Three quarters", "Whole"]);

  await openPrices(page, category);
  const cells = page.locator("tbody tr").filter({ hasText: name }).locator("input");
  await expect(cells).toHaveCount(20); // 4 sizes x (3 channels + 2 apps)
  for (let i = 0; i < 20; i++) await cells.nth(i).fill(String(100 + i));

  const marked = page.locator("tbody input.border-info");
  await expect(page.getByText("20 changed prices aren't saved yet")).toBeVisible();
  await expect(marked).toHaveCount(20);

  // an in-app link asks first; staying keeps every change
  const asked: string[] = [];
  page.on("dialog", (dialog) => {
    asked.push(`${dialog.type()}: ${dialog.message()}`);
    void dialog.dismiss();
  });
  await page.getByRole("link", { name: "Back to Menu & Pricing" }).click();
  await expect(page).toHaveURL(/\/preview\/menu\/prices$/);
  // closing or reloading the tab gets the browser's own prompt
  await page.close({ runBeforeUnload: true });
  await expect.poll(() => asked.length).toBe(2);
  expect(asked[0]).toBe("confirm: You have price changes that aren't saved. Leave and lose them?");
  expect(asked[1]).toMatch(/^beforeunload/);
  await expect(marked).toHaveCount(20);

  // switching to another category hides the rows but keeps the changes, and they still save
  await page.getByLabel("Category").click();
  await page.getByRole("option").filter({ hasNotText: category }).nth(1).click();
  await expect(page.getByText("20 changed prices aren't saved yet")).toBeVisible();

  // saving clears the marks, and leaving no longer asks
  await page.getByRole("button", { name: "Save new prices" }).click();
  await expect(page.getByText("New prices saved (20), in effect now")).toBeVisible();
  await expect(marked).toHaveCount(0);
  await page.getByRole("link", { name: "Back to Menu & Pricing" }).click();
  await expect(page).toHaveURL(/\/preview\/menu$/);
  expect(asked).toHaveLength(2);
});

test("T-E2-FE-04 the bulk update preview shows old and new prices side by side", async ({ page }) => {
  await login(page, "/preview/menu/categories");
  const category = unique("T04");
  await addCategory(page, category);
  const name = unique("Lamb biryani");
  await addItem(page, name, ["Regular"]);
  await openPrices(page, category);
  await page.getByLabel(`${name} Regular Dine-in`).fill("200");
  await page.getByRole("button", { name: "Save new prices" }).click();
  await expect(page.getByText(/New prices saved \(1\)/)).toBeVisible();

  // only this run's category, so the preview holds just the price set above
  await page.goto("/preview/menu/bulk-update");
  const categories = page.getByRole("group", { name: "Categories" });
  await categories.getByRole("checkbox").first().waitFor();
  for (const box of await categories.getByRole("checkbox").all()) {
    const label = (await box.locator("..").innerText()).trim();
    if ((label === category) !== ((await box.getAttribute("aria-checked")) === "true")) await box.click();
  }
  await page.getByLabel("Percentage (%)").fill("10");
  await page.getByRole("button", { name: "Preview the new prices" }).click();
  await expect(page.getByRole("columnheader", { name: "New price" })).toBeVisible();

  const headers = await page.getByRole("columnheader").allInnerTexts();
  expect(headers.indexOf("New price")).toBe(headers.indexOf("Current price") + 1);
  const row = page.getByRole("row", { name: new RegExp(name) });
  await expect(row).toContainText("Dine-in");
  await expect(row.getByRole("cell").nth(headers.indexOf("Current price"))).toHaveText("200.00");
  await expect(row.getByRole("cell").nth(headers.indexOf("New price"))).toHaveText("220.00");
  // a preview saves nothing
  await expect(page.getByText("Raise by 10% · Prices: 1")).toBeVisible();
});
