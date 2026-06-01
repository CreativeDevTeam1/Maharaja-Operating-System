# Factory Localization

Centralized string catalogue for the Factory app. This module holds **what** the
copy says; the **active language + direction** are owned by the shared
`AppPreferencesProvider` in `@maharaja/ui` (the documented language source of
truth). Localization here is layered on top of that provider — it does not
replace it.

## Files

| File | Purpose |
| ---- | ------- |
| `en.json` | English catalogue — flat map of `"<feature>.<key>": "value"`. |
| `ar.json` | Arabic catalogue — **identical key set**, translated values. |
| `../lib/i18n.ts` | Resolver: `translateKey(locale, key, params?)` with `{placeholder}` interpolation and `en → key` fallback. |
| `../lib/use-factory-translation.ts` | React hook exposing `{ language, isRtl, dir, t }`. |

The two JSON files **must always share the exact same keys**; only values differ.

## How it works

```
RootLayout (app/layout.tsx)
  ├─ reads `maharaja-language` cookie  ──►  <html lang dir> seeded for SSR (no flash)
  └─ AppPreferencesProvider (@maharaja/ui)  ──►  language state + setLanguage/toggleLanguage
                                                  + sets document.documentElement.dir on change
                          │
                          ▼
   useFactoryTranslation()  ──►  reads language, derives { isRtl, dir, t }
                          │
                          ▼
   t("kitchenManager.kitchenManagerDashboard")  ──►  translateKey(lang, key)  ──►  en.json / ar.json
```

- **Language switching** is dynamic: `useLanguagePreference().toggleLanguage()` (wired into the Factory shell) flips `en`↔`ar`, persists to cookie + `localStorage`, and updates `document.documentElement.dir`.
- **Direction**: `en → ltr`, `ar → rtl`. Applied to `<html dir>` by the provider and consumed by the radix `DirectionProvider`. Components use Tailwind **logical properties** (`ps-*`, `pe-*`, `start-*`, `end-*`) so layout, alignment, and positioning mirror automatically.

## Using translations in components

```tsx
import { useFactoryTranslation } from "@/lib";

function Example() {
  const { t, dir, isRtl } = useFactoryTranslation();

  return (
    <>
      {/* catalogue key (standard) */}
      <h1>{t("kitchenManager.kitchenManagerDashboard")}</h1>

      {/* key + interpolation: value is "{count} urgent" / "{count} عاجل" */}
      <Badge>{t("inventory.urgentCount", { count: 3 })}</Badge>

      {/* enum → key map pattern (see kitchen/GM pages) */}
      <span>{t(requestStatusKey[row.status])}</span>
    </>
  );
}
```

### Interpolation
Catalogue values may contain `{name}` placeholders, filled from the params
object: `translateKey("ar", "inventory.urgentCount", { count: 3 })` → `"3 عاجل"`.

### Legacy inline form (still supported)
`t("English", "العربية")` continues to work for any runtime/interpolated string
that is not yet keyed. New code should prefer catalogue keys.

## Key naming convention

`"<featureNamespace>.<slug>"` — e.g. `kitchenManager.deliveryStatus.partial`,
`generalManager.analytics.approvalSla.target`. The namespace is the feature
folder name in camelCase. Enum labels are grouped under a sub-namespace
(`requestStatus`, `priority`, `area`, …).

## Adding a new language (e.g. French)

1. Copy `en.json` → `fr.json` and translate every value (keep all keys).
2. Register it in `../lib/i18n.ts`:
   ```ts
   import frCatalog from "../localization/fr.json";
   export type FactoryLocale = "en" | "ar" | "fr";
   const catalogs = { en: enCatalog, ar: arCatalog, fr: frCatalog };
   ```
3. Add `"fr"` to the shared `Language` union + the language selector in
   `@maharaja/ui` `AppPreferencesProvider`, and map its direction
   (`fr → ltr`) in `applyDocumentLanguage`.

No feature/component changes are required — they already call `t(key)`.

## Keeping catalogues in sync

`en.json` is canonical. A missing key in another locale falls back to the
English value, then to the raw key, so gaps degrade visibly rather than
rendering blank. A simple parity check:

```bash
node -e "const e=require('./en.json'),a=require('./ar.json');\
const me=Object.keys(e).filter(k=>!(k in a)),ma=Object.keys(a).filter(k=>!(k in e));\
console.log('missing in ar:',me,'\nmissing in en:',ma)"
```

## RTL polish (set once in `app/globals.css`)

Direction-dependent styling that is identical across the app lives in
`apps/factory/app/globals.css`, not in components:

- **Directional icons** (`chevron-left/right`, `arrow-*`, …) mirror in RTL via
  the `lucide-<icon>` class names lucide-react emits. New screens get this for
  free — **do not** add `rtl:rotate-180` to icons (it double-flips).
- **Numbers** — `.font-mono` values keep LTR digit order but right-align in RTL,
  so figures, codes, and numeric inputs sit on the reading edge.

## Currency

The app is for Egypt — currency is **EGP**. All money rendering goes through
`formatMoney` (`apps/factory/lib/formatting.ts`); never hardcode a currency code.

## Scope

Feature/persona **screens**, the shared **dashboard**, and the **shell sidebar /
nav / breadcrumbs / quick actions** are fully keyed. Nav labels live in
`apps/factory/config/navigation.ts` as `labelKey` values resolved by the shell
via `t(labelKey)`.
