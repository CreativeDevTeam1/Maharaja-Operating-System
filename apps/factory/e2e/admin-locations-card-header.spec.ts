import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Route, type TestInfo } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import enCatalog from "../localization/en.json";
import arCatalog from "../localization/ar.json";

type Language = "en" | "ar";

const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";
const messages = {
  en: enCatalog as Record<string, string>,
  ar: arCatalog as Record<string, string>,
};

const locations = [
  {
    id: "location-factory",
    code: "FACTORY-MAIN",
    nameEn: "Main Factory",
    nameAr: "\u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u0631\u0626\u064a\u0633\u064a",
    type: "Factory",
    address: "Industrial Zone",
    isDefault: true,
    isActive: true,
  },
  {
    id: "location-branch",
    code: "BRANCH-ZAMALEK",
    nameEn: "Zamalek Branch",
    nameAr: "\u0641\u0631\u0639 \u0627\u0644\u0632\u0645\u0627\u0644\u0643",
    type: "Branch",
    address: "Zamalek",
    isDefault: false,
    isActive: true,
  },
  {
    id: "location-factory-secondary",
    code: "FACTORY-SECONDARY",
    nameEn: "Secondary Factory",
    nameAr: "المصنع الثانوي",
    type: "Factory",
    address: "Industrial Zone 2",
    isDefault: false,
    isActive: true,
  },
  {
    id: "location-virtual",
    code: "VIRTUAL-ARCHIVE",
    nameEn: "Archive",
    nameAr: "\u0627\u0644\u0623\u0631\u0634\u064a\u0641",
    type: "Virtual",
    address: null,
    isDefault: false,
    isActive: false,
  },
];

const session = {
  user: {
    id: "e2e-location-admin",
    name: "Location Administrator",
    email: "locations@maharaja.test",
    role: "factory_admin",
    permissions: ["locations.manage"],
  },
  tokens: {
    accessToken: "e2e_location_layout_token",
    tokenType: "Bearer",
    expiresAt: "2036-07-26T00:00:00.000Z",
  },
  issuedAt: "2026-07-26T00:00:00.000Z",
  expiresAt: "2036-07-26T00:00:00.000Z",
};

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(json),
  });
}

async function prepareLocationPage(page: Page, language: Language) {
  const currentLocations = locations.map((location) => ({ ...location }));
  await page.context().addCookies([
    {
      name: "maharaja_auth_session",
      value: session.tokens.accessToken,
      url: baseURL,
    },
    {
      name: "maharaja-language",
      value: language,
      url: baseURL,
    },
  ]);

  await page.addInitScript(
    ({ authSession, selectedLanguage }) => {
      const serialized = JSON.stringify(authSession);
      window.localStorage.setItem("maharaja_auth_session_payload", serialized);
      window.localStorage.setItem("maharaja_access_token", authSession.tokens.accessToken);
      window.sessionStorage.setItem("maharaja_auth_session_payload", serialized);
      window.sessionStorage.setItem("maharaja_access_token", authSession.tokens.accessToken);
      window.localStorage.setItem("maharaja-language", selectedLanguage);
    },
    { authSession: session, selectedLanguage: language },
  );

  await page.route("**/api/factory/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (url.pathname === "/api/identity/auth/me") {
      return fulfill(route, {
        id: session.user.id,
        username: session.user.name,
        roleId: "role-factory-admin",
        role: "FactoryAdmin",
        permissions: session.user.permissions,
        kitchenLocationId: null,
      });
    }

    if (url.pathname === "/api/factory/notifications/recent") {
      return fulfill(route, []);
    }

    if (url.pathname === "/api/factory/locations" && request.method() === "GET") {
      const type = url.searchParams.get("type");
      const isActive = url.searchParams.get("isActive");
      return fulfill(
        route,
        currentLocations.filter(
          (location) =>
            (!type || location.type === type) &&
            (isActive === null || location.isActive === (isActive === "true")),
        ),
      );
    }

    if (url.pathname === "/api/factory/locations/default-receiving" && request.method() === "PUT") {
      const { locationId } = request.postDataJSON() as { locationId: string };
      const selected = currentLocations.find((location) => location.id === locationId);
      if (!selected) return fulfill(route, { message: "Location not found" }, 404);
      for (const location of currentLocations) location.isDefault = location.id === locationId;
      return fulfill(route, selected);
    }

    return fulfill(route, []);
  });

  await page.goto("/dashboard/admin/locations");
  await expect(
    page.getByRole("region", {
      name: messages[language]["adminLocations.allLocations"],
    }),
  ).toBeVisible();
}

function locationsCard(page: Page, language: Language) {
  return page.getByRole("region", {
    name: messages[language]["adminLocations.allLocations"],
  });
}

async function headerGeometry(page: Page, language: Language) {
  return locationsCard(page, language)
    .locator('[data-layout="interactive"]')
    .evaluate((header) => {
      const heading = header.querySelector<HTMLElement>(
        '[data-slot="card-header-heading"]',
      )!;
      const controls = header.querySelector<HTMLElement>(
        '[data-slot="card-header-controls"]',
      )!;
      const leading = header.querySelector<HTMLElement>(
        '[data-slot="card-header-leading"]',
      )!;
      const title = header.querySelector<HTMLElement>(
        '[data-slot="card-title"] h2',
      )!;
      const headerRect = header.getBoundingClientRect();
      const headingRect = heading.getBoundingClientRect();
      const controlsRect = controls.getBoundingClientRect();
      const leadingRect = leading.getBoundingClientRect();
      const titleRect = title.getBoundingClientRect();
      const style = getComputedStyle(header);

      return {
        direction: style.direction,
        flexDirection: style.flexDirection,
        flexWrap: style.flexWrap,
        header: {
          left: headerRect.left,
          right: headerRect.right,
          width: headerRect.width,
        },
        heading: {
          left: headingRect.left,
          right: headingRect.right,
          top: headingRect.top,
          bottom: headingRect.bottom,
          centerY: headingRect.top + headingRect.height / 2,
        },
        leading: {
          top: leadingRect.top,
          bottom: leadingRect.bottom,
        },
        title: {
          top: titleRect.top,
          lineHeight: Number.parseFloat(getComputedStyle(title).lineHeight),
        },
        controls: {
          left: controlsRect.left,
          right: controlsRect.right,
          top: controlsRect.top,
          width: controlsRect.width,
          centerY: controlsRect.top + controlsRect.height / 2,
        },
        scrollWidth: header.scrollWidth,
        clientWidth: header.clientWidth,
      };
    });
}

test("Locations composes filters through the shared card-header abstraction", () => {
  const source = fs.readFileSync(
    path.resolve(
      __dirname,
      "../features/admin-control/ui/admin-locations-page.tsx",
    ),
    "utf8",
  );

  expect(source).toContain("<SectionCard");
  expect(source).toContain("headerActionsLabel={t(\"adminLocations.filters\")}");
  expect(source).toContain("headerActions={");
  expect(source).toContain("<CardHeaderFilters columns={2}");
  expect(source).not.toContain("<FilterBar");
  expect(source).not.toMatch(/<CardHeader\b/);
});

test("Locations header filters and actions preserve behavior and accessibility", async ({
  page,
}) => {
  await prepareLocationPage(page, "en");
  const card = locationsCard(page, "en");
  const header = card.locator('[data-layout="interactive"]');
  const controls = header.locator('[data-slot="card-header-controls"]');
  const filters = controls.getByRole("group", { name: "Location filters" });
  const typeFilter = filters.getByRole("combobox", { name: "Type" });
  const statusFilter = filters.getByRole("combobox", { name: "Status" });

  await expect(filters).toBeVisible();
  await expect(typeFilter).toBeVisible();
  await expect(statusFilter).toBeVisible();
  await expect(card.getByText("FACTORY-MAIN", { exact: true })).toBeVisible();
  await expect(card.getByText("BRANCH-ZAMALEK", { exact: true })).toBeVisible();

  await typeFilter.focus();
  await expect(typeFilter).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "Branch", exact: true })).toBeVisible();
  await page.getByRole("option", { name: "Branch", exact: true }).click();
  await expect(card.getByText("BRANCH-ZAMALEK", { exact: true })).toBeVisible();
  await expect(card.getByText("FACTORY-MAIN", { exact: true })).toBeHidden();

  await statusFilter.click();
  await page.getByRole("option", { name: "Inactive only", exact: true }).click();
  await expect(card.getByText("No locations match the selected filters.", { exact: true })).toBeVisible();

  await typeFilter.click();
  await page.getByRole("option", { name: "All types", exact: true }).click();
  await expect(card.getByText("VIRTUAL-ARCHIVE", { exact: true })).toBeVisible();

  const newLocation = page.getByRole("button", { name: "New Location", exact: true });
  await newLocation.click();
  await expect(page.getByRole("dialog", { name: "New Location" })).toBeVisible();
  await expect(page.locator("#location-code")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "New Location" })).toBeHidden();
  await expect(page.locator("#location-code")).toHaveCount(0);

  await injectAxe(page);
  await checkA11y(page, '[data-layout="interactive"]', {
    axeOptions: {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    },
    includedImpacts: ["serious", "critical"],
    detailedReport: true,
    detailedReportOptions: { html: true },
  });
});

test("Locations lets an administrator change the default receiving factory", async ({ page }) => {
  await prepareLocationPage(page, "en");
  const card = locationsCard(page, "en");
  const secondary = card.getByRole("row").filter({ hasText: "FACTORY-SECONDARY" });

  await secondary.getByRole("button", { name: "Set as default receiving location" }).click();

  await expect(secondary.getByText("Default", { exact: true })).toBeVisible();
  await expect(card.getByRole("row").filter({ hasText: "FACTORY-MAIN" }).getByText("Default", { exact: true })).toHaveCount(0);
});

for (const language of ["en", "ar"] as const) {
  test(`Locations card header is responsive and direction-safe in ${language}`, async ({
    page,
  }, testInfo: TestInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await prepareLocationPage(page, language);

    const desktop = await headerGeometry(page, language);
    expect(desktop.direction).toBe(language === "ar" ? "rtl" : "ltr");
    expect(desktop.flexDirection).toBe("row");
    expect(desktop.flexWrap).toBe("nowrap");
    expect(Math.abs(desktop.heading.centerY - desktop.controls.centerY)).toBeLessThan(3);
    expect(Math.abs(desktop.leading.top - desktop.title.top)).toBeLessThan(1);
    expect(desktop.leading.bottom).toBeLessThanOrEqual(
      desktop.title.top + desktop.title.lineHeight,
    );
    expect(desktop.scrollWidth).toBeLessThanOrEqual(desktop.clientWidth);
    if (language === "ar") {
      expect(desktop.heading.right).toBeGreaterThan(desktop.controls.right);
      expect(desktop.controls.left).toBeLessThan(desktop.heading.left);
    } else {
      expect(desktop.heading.left).toBeLessThan(desktop.controls.left);
      expect(desktop.controls.right).toBeGreaterThan(desktop.heading.right);
    }

    const desktopScreenshot = testInfo.outputPath(
      `locations-header-desktop-${language}.png`,
    );
    await locationsCard(page, language).screenshot({ path: desktopScreenshot });
    await testInfo.attach(`locations-header-desktop-${language}`, {
      path: desktopScreenshot,
      contentType: "image/png",
    });

    await page.setViewportSize({ width: 768, height: 1024 });
    const tablet = await headerGeometry(page, language);
    expect(tablet.flexDirection).toBe("row");
    expect(tablet.flexWrap).toBe("nowrap");
    expect(Math.abs(tablet.heading.centerY - tablet.controls.centerY)).toBeLessThan(3);
    expect(Math.abs(tablet.leading.top - tablet.title.top)).toBeLessThan(1);
    expect(tablet.scrollWidth).toBeLessThanOrEqual(tablet.clientWidth);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobile = await headerGeometry(page, language);
    expect(mobile.flexDirection).toBe("column");
    expect(Math.abs(mobile.leading.top - mobile.title.top)).toBeLessThan(1);
    expect(mobile.controls.top).toBeGreaterThanOrEqual(mobile.heading.bottom);
    expect(mobile.controls.width).toBeGreaterThan(mobile.header.width * 0.8);
    expect(mobile.scrollWidth).toBeLessThanOrEqual(mobile.clientWidth);

    const mobileScreenshot = testInfo.outputPath(
      `locations-header-mobile-${language}.png`,
    );
    await locationsCard(page, language).screenshot({ path: mobileScreenshot });
    await testInfo.attach(`locations-header-mobile-${language}`, {
      path: mobileScreenshot,
      contentType: "image/png",
    });
  });
}
