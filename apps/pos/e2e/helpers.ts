import { expect, type Page } from "@playwright/test";

export const PASSWORD = process.env.POS_E2E_PASSWORD ?? "Maharaja@2026";

/** Signs in and lands on `path`. pos.admin is the seeded user with every menu permission. */
export async function login(page: Page, path: string, username = "pos.admin") {
  await page.goto(`/login?next=${encodeURIComponent(path)}`);
  await page.locator("#email").fill(username);
  await page.locator("#password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((url) => `${url.pathname}${url.search}` === path);
}

/** The menu tiles on the order screen; note and favourite buttons also start with "Add". */
export const menuItems = (page: Page) => page.locator('button[aria-label^="Add "]:not([aria-label^="Add a note"]):not([aria-label$="to favourites"])');

/** A name no earlier run has used, so tests can run again against the same database. */
export const unique = (name: string) => `${name} ${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

/** Adds a category on the categories screen and leaves it selected. */
export async function addCategory(page: Page, nameEn: string) {
  await page.getByRole("button", { name: "Add category" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name in Arabic").fill(`${nameEn} ع`);
  await dialog.getByLabel("Name in English").fill(nameEn);
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: nameEn, exact: true }).or(page.getByText(nameEn, { exact: true }).first())).toBeVisible();
}

/** Creates an item in the selected category through the item card. */
export async function addItem(page: Page, nameEn: string, sizes: string[], station = "Kitchen") {
  await page.getByRole("button", { name: "Add item" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name in Arabic").fill(`${nameEn} ع`);
  await dialog.getByLabel("Name in English").fill(nameEn);
  await dialog.getByRole("tab", { name: "Sizes and prices" }).click();
  for (const [i, size] of sizes.entries()) {
    if (i > 0) await dialog.getByRole("button", { name: "Add size" }).click();
    await dialog.getByLabel("Size (Arabic)").nth(i).fill(`${size} ع`);
    await dialog.getByLabel("Size (English)").nth(i).fill(size);
  }
  await dialog.getByRole("tab", { name: "Printing" }).click();
  await dialog.getByRole("radio", { name: new RegExp(`^${station}`) }).click();
  await dialog.getByRole("button", { name: "Create item" }).click();
  await expect(dialog).toBeHidden();
}
