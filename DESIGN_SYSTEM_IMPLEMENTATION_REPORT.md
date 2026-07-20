# Maharaja Design System — Critical and High-Priority Implementation Report

**Implementation completed:** 20 July 2026
**Product:** Maharaja Factory Management System for an Indian restaurant
**MVP personas:** Inventory Manager, Kitchen Manager, General Manager
**Authoritative context:** repository PRD, Glossary, UX Guidelines, Functional Specifications, User Flows, Personas, Information Architecture, and existing component architecture

## Executive Summary

All Critical and High-Priority Design System issues in scope have been implemented and validated across the shared `@maharaja/ui` package, production Factory screens, Storybook, and automated regression infrastructure.

The work established Storybook as the executable visual contract for all **73 production component modules**. Storybook imports those production modules directly and mounts the same theme, language, and direction providers used by the Factory application. An architecture guardrail now fails if a production component loses its direct story contract, introduces a raw palette class, uses `transition-all`, or adds local motion timing.

The implementation also:

- Adds semantic information, success, warning, danger, busy, disabled, brand-glow, and edge-shadow tokens.
- Adds a shared Motion System with reusable duration, easing, transition, panel, selection, and async-status presets.
- Adds configurable English and Arabic accessibility messages.
- Makes Button form defaults safe and `asChild` disabled/loading behavior predictable.
- Corrects responsive overflow, touch, long-label, table, dialog, navigation, card, and form behavior.
- Centralizes RTL typography and directional icon behavior at the Design System boundary.
- Expands Storybook to **247 executable stories**, **60 explicit interaction plays**, and **eight global environment modes**.
- Adds **219 immutable visual baselines**: one representative story for every production component in Chromium, Firefox, and WebKit.
- Validates authenticated Factory workflows for all three MVP personas at 360, 768, 1024, and 1440 px.

### Overall implementation status

| Objective | Status |
|---|---|
| Critical issues | Resolved |
| High-Priority issues | Resolved |
| Production component / Storybook parity | 73 / 73 |
| Storybook production-component imports | Enforced |
| Accessibility and interaction suite | 247 / 247 passed |
| Cross-browser component baselines | 219 / 219 passed |
| Authenticated responsive Factory suite | 5 / 5 passed |
| Raw palette dependencies | 0 |
| `transition-all` declarations | 0 |
| Local component motion timing | 0 |
| Overall production readiness | **96 / 100** |

No law-firm terminology, workflows, personas, or product assumptions were introduced. Storybook and production examples use Maharaja Factory entities such as Main Inventory, Kitchen Inventory, Goods Receiving, stock movements, batches, production orders, dispatch requests, WAC, and supplier operations.

The complete component-by-component evidence is in [COMPONENT_AUDIT_MATRIX.md](./COMPONENT_AUDIT_MATRIX.md).

## Changes Implemented

### UI Consistency

| What changed | Why it changed | Expected impact |
|---|---|---|
| Standardized information, success, warning, danger, busy, disabled, primary, muted, and default presentation across shared UI and Factory feature surfaces. | The same operational state previously used different palette ramps and contrast treatments. | Faster scanning, lower interpretation risk, and one visual language across workflows. |
| Migrated status presentation in Alert, Badge, KPI Card, Error State, unread indicators, metrics, summaries, validation rows, approval badges, notification surfaces, documents, inventory, dispatch, SKU, and supplier screens. | Feature-local styling allowed visual drift from the shared components. | Production states now match the Design System contract. |
| Standardized radius, borders, density, icon sizing, focus, loading, disabled, and hierarchy behavior in shared components. | Components felt assembled from different visual patterns. | A coherent operations-oriented system suitable for long-duration use. |
| Added semantic brand-glow and sticky-edge-shadow effects. | Login and sticky table actions contained direct authored color values. | Theme-aware effects without component-level raw color dependencies. |
| Moved shared Arabic typography rules out of Factory-only CSS and into `@maharaja/ui`. | Storybook could not exactly reproduce production RTL typography. | Factory and Storybook now share the same Cairo hierarchy, spacing, and mixed-content alignment. |
| Self-hosted Geist, Geist Mono, and Cairo in Storybook. | Remote Google Fonts produced non-deterministic screenshots and Storybook previously used a different Arabic font. | Stable visual baselines and production-matching typography without network dependence. |

### Storybook Synchronization

| What changed | Why it changed | Expected impact |
|---|---|---|
| Added direct production-backed stories for all 73 production modules. | Fourteen modules had no official visual contract and other stories lacked full operational coverage. | Every component is discoverable, reviewable, and testable in the official specification. |
| Added missing AppNavbar, Calendar, Carousel, Chart, Command, Direction, DirectionToggle, FieldControl, NavigationMenu, NotificationBell, NotificationDropdown, Sidebar, Sonner, and Toast story contracts. | Supported production modules were absent from Storybook. | No production-only component behavior remains undocumented. |
| Expanded stories to 247 scenarios using Factory terminology and all three MVP personas. | Generic examples did not expose real operational density, label length, or business-state combinations. | More representative review and earlier detection of Factory-specific layout failures. |
| Added global theme, direction, contrast, pointer, and motion toolbars. | Environment behavior was fragmented across individual stories. | Reusable, scalable environment switching without story duplication. |
| Added eight Chromatic modes: light/dark LTR/RTL, forced-colors LTR/RTL, coarse-pointer LTR, and reduced-motion RTL. | Theme, bidirectional, high-contrast, touch, and reduced-motion regressions needed a shared contract. | 1,976 configured hosted scenarios per complete 247-story run. |
| Added exact 360, 768, 1024, and 1440 viewports. | Previous viewport coverage did not exactly match documented breakpoints. | Storybook and Factory E2E now validate the same responsive strategy. |
| Added an isolated production-static Storybook test runner. | A fixed development port could accidentally test a stale Storybook process. | Repeatable testing of the exact static build used for release. |
| Added an architecture requirement that each story directly import its production module and participate in autodocs. | Storybook copies can silently diverge from production. | Storybook remains the single source of visual truth. |

### Accessibility

| What changed | Why it changed | Expected impact |
|---|---|---|
| Added reusable English and Arabic accessibility catalogs to `AppPreferencesProvider`. | Shared controls contained English-only accessible names and announcements. | Assistive-technology output follows the active application language. |
| Added provider-level language overrides and component-level message overrides. | Specialized Factory workflows need configurable wording without component forks. | Localized semantics remain reusable and scalable. |
| Localized loading, pagination, carousel, sheet, toast, navbar, notification, command, and sidebar semantics. | Visible language and screen-reader language must remain aligned. | More predictable Arabic and English navigation and status feedback. |
| Added or corrected `aria-busy`, `role="status"`, polite announcements, accessible names, current-page/current-slide, disabled, and expanded semantics. | Busy and interaction state was not consistently exposed non-visually. | Screen-reader users receive accurate operational state. |
| Made resizable-panel overflow regions focusable and visibly focused. | Keyboard users could not reliably reach overflowing panel content. | Overflow content is reachable without pointer input. |
| Added system-color forced-color behavior and persistent focus outlines. | Author colors and shadows can disappear in Windows High Contrast. | Focus and critical boundaries remain perceivable. |
| Added distinct accessible names for Slider range thumbs. | Multiple thumbs otherwise shared an ambiguous name. | Each range value is independently operable by assistive technology. |
| Required an accessible label for `ResponsiveTabsList`. | Adaptive navigation could expose an unnamed tablist/select. | The control remains named in both wide and narrow modes. |

### Responsive Design

| What changed | Why it changed | Expected impact |
|---|---|---|
| Added mobile-first AppNavbar spacing and touch-safe primary/icon actions. | Desktop density reduced usable space and target size on narrow/touch devices. | Faster, safer tablet and mobile operation. |
| Constrained Dialog, Sheet, Drawer, Command, menus, and NotificationDropdown to viewport-safe widths. | Fixed widths could clip long operational text and forms. | Overlays remain contained at 360 px and under long Arabic content. |
| Replaced rigid story widths with full-width/max-width contracts. | Story examples could conceal wrapping and overflow failures. | Storybook reflects actual responsive production behavior. |
| Added horizontal, vertical, and both-axis ScrollArea contracts with viewport props. | Horizontal overflow behavior was incomplete and difficult to document. | Predictable keyboard-accessible overflow in dense data workflows. |
| Added responsive table guidance and authenticated checks for internal scrolling. | Enterprise tables must scroll internally without causing page overflow. | Stable operational tables on tablet and narrow screens. |
| Added form stacking and orientation-change draft preservation checks. | Multi-column forms can break or lose data when the viewport changes. | Safer Goods Receiving workflows across device orientation. |
| Added long-label wrapping to `ItemRow` and adaptive long Arabic tab examples. | Legal-length-style assumptions were inappropriate; real Factory terms still require robust wrapping. | Factory terminology remains readable without clipping. |
| Added all-persona breakpoint validation. | Responsive confidence previously emphasized GM and Inventory more than Kitchen. | GM, Inventory Manager, and Kitchen Manager layouts are all protected. |

### RTL / LTR

| What changed | Why it changed | Expected impact |
|---|---|---|
| Centralized Cairo typography, Arabic weight hierarchy, tracking removal, paragraph rhythm, and mixed-direction numeric alignment in shared CSS. | Factory-only overrides created production/Storybook drift. | Identical RTL typography in all consumers. |
| Centralized directional Lucide mirroring in shared CSS. | Component-local rotations caused omissions and double mirroring. | One authoritative direction rule across navigation and actions. |
| Removed duplicated Factory and component-local icon rotations. | Multiple transform layers could cancel or invert direction incorrectly. | Predictable icons in both layout directions. |
| Updated Carousel ArrowLeft/ArrowRight behavior to use logical direction in RTL. | Physical arrow behavior did not match the visual slide direction. | Keyboard, pointer, and icon behavior remain coherent. |
| Replaced touched physical spacing/alignment assumptions with logical alignment. | `left`/`right` styling does not scale to bidirectional layouts. | Components follow document direction automatically. |
| Storybook now sets language/direction through production providers and includes long Arabic and mixed-content scenarios. | A bare `dir` attribute did not exercise the full application path. | Storybook matches real Factory preference behavior. |

### Testing

| What changed | Why it changed | Expected impact |
|---|---|---|
| Added or expanded 247 Storybook scenarios across 73 suites. | Visual documentation without executable checks allows semantic and interaction drift. | Every production module has smoke/Axe protection. |
| Added 60 explicit interaction plays in 47 story files. | Interactive controls require keyboard, focus, state, and form regression coverage. | High-risk user behavior is executable documentation. |
| Added Button activation, safe form default, explicit submit, loading, disabled, icon-only, `asChild`, and disabled-`asChild` tests. | Buttons are used throughout transactional workflows and are a common source of accidental submission. | Safer form and polymorphic behavior. |
| Added focus/keyboard/state tests for overlays, menus, calendar, carousel, tabs, toggle, slider, inputs, native select, OTP, ItemRow, resizable regions, and navigation. | Enterprise workflows must not depend on a mouse. | Keyboard regressions fail before release. |
| Added an Axe pass for every story with WCAG 2.0/2.1 A and AA tags. | Visual correctness does not prove semantic correctness. | Automated coverage of names, roles, relationships, contrast rules, and states. |
| Added one representative visual baseline per component in Chromium, Firefox, and WebKit. | Storybook needed browser-rendering regression protection beyond one engine. | 219 immutable cross-browser screenshots catch layout and rendering drift. |
| Added no-page-overflow and no-page-error assertions to visual contracts. | Screenshots alone can miss overflow outside the captured component root. | Responsive and runtime failures become explicit test failures. |
| Added architecture guardrails for story parity, raw palette classes, `transition-all`, numeric duration/easing, arbitrary animation, and inline timing. | Technical debt otherwise re-enters incrementally. | Design System constraints are continuously enforced. |
| Extended authenticated responsive E2E to exact breakpoints, Arabic RTL, empty data, touch actions, and all personas. | Backend state and persona layout can expose issues not visible in isolated components. | Production workflows remain protected end-to-end. |

### Semantic Tokens

Shared semantic color tokens:

- `--info` / `--info-foreground`
- `--success` / `--success-foreground`
- `--warning` / `--warning-foreground`
- `--danger` / `--danger-foreground`
- `--busy` / `--busy-foreground`
- `--disabled` / `--disabled-foreground`
- `--brand-glow`
- `--sticky-edge-shadow`

Shared Motion System:

- Durations: instant, fast, interactive, panel, emphasis, status, skeleton.
- Easings: linear, standard, enter, exit, emphasized.
- Presets: hover, press, focus, selection, enter, exit, panel, emphasis, progress, spinner, pulse, ping, blink.
- Reduced-motion behavior collapses decorative motion while preserving critical loading feedback.

Automated guardrails confirm:

- **0** raw Tailwind palette classes in `packages/ui/src` and `apps/factory`.
- **0** `transition-all` declarations.
- **0** component-local numeric duration/easing declarations.
- **0** arbitrary one-off animations.
- **0** inline transition/animation timing declarations.

### Enterprise Readiness

| What changed | Why it changed | Expected impact |
|---|---|---|
| Reframed stories around Main Inventory, Kitchen Inventory, Goods Receiving, stock movements, batches, WAC, production orders, dispatch, notifications, and suppliers. | Consumer restaurant or unrelated enterprise examples do not validate Maharaja’s operational context. | Components are evaluated under realistic density and terminology. |
| Limited role examples and authenticated validation to Inventory Manager, Kitchen Manager, and General Manager. | Adding unsupported roles creates inaccurate permissions and workflows. | MVP scope stays aligned with repository documentation. |
| Made Button’s default `type="button"` and required explicit `type="submit"`. | Shared buttons inside forms should not accidentally commit inventory transactions. | Reduced accidental submissions and safer transactional forms. |
| Defined disabled/loading `asChild` behavior for pointer, Enter, Space, focus order, and screen readers. | Slotted links and custom targets do not support native `disabled`. | Predictable polymorphic interaction across supported targets. |
| Added deterministic local fonts and static Storybook validation. | Network-dependent visual specs are unreliable in CI and during offline operations. | Repeatable review and release validation. |
| Standardized dense but legible cards, status indicators, data tables, forms, and navigation. | Maharaja is used continuously during a production day. | Improved speed, clarity, and reduced operator fatigue. |

## UI Consistency Report

### Previous Storybook / production differences

- Fourteen production modules lacked Storybook stories.
- Storybook did not use the complete production provider path for theme, language, and direction.
- Storybook used IBM Plex Sans Arabic while production used Cairo.
- Arabic typography hierarchy existed only in Factory CSS.
- Several Factory features used raw status palette ramps instead of shared semantic tones.
- Responsive overlay, carousel, notification, and rigid story widths differed from production constraints.
- Directional icons had both global and local rotations.

All of these differences were corrected. The guardrail now prevents the story/source and token/motion forms of drift from returning.

### Components requiring direct behavior or API alignment

- **Button:** safe form default; loading/busy semantics; localized label; disabled/loading `asChild`.
- **ItemRow:** real keyboard/button semantics; disabled suppression; wrapping option.
- **Slider:** distinct thumb labels and semantic track/focus treatment.
- **ResponsiveTabsList:** required accessible label and adaptive narrow contract.
- **ScrollArea:** viewport props and vertical/horizontal/both axes.
- **Carousel:** logical RTL keyboard navigation and reliable sizing/focus.
- **Resizable:** focusable overflow regions and keyboard-accessible separator.
- **AppNavbar / Notification components / Sidebar:** production provider control, localization, responsive widths, and touch behavior.
- **Dialog / Sheet / Drawer / Command / menus:** viewport-safe layout, focus, direction, and shared motion.

### Components visually standardized

- **Actions:** Button, ButtonGroup, Toggle, ToggleGroup, Item, ItemRow.
- **Forms:** Input, InputGroup, InputOTP, Textarea, Select, NativeSelect, Checkbox, RadioGroup, Switch, Slider, Field.
- **Navigation:** AppNavbar, Breadcrumb, Pagination, Tabs, ResponsiveTabsList, Menubar, NavigationMenu, Sidebar, DirectionToggle.
- **Feedback/status:** Alert, AlertCard, Badge, ErrorState, KPI Card, Progress, Spinner, loading/skeleton components, Toast/Sonner, unread indicators.
- **Overlays:** AlertDialog, Dialog, Drawer, Sheet, Popover, HoverCard, Tooltip, ContextMenu, DropdownMenu, Command.
- **Data/layout:** Card, DocCard, Table, ScrollArea, Resizable, Carousel, Chart, Separator, AspectRatio.

### Responsive issues resolved

- Page-level overflow at documented breakpoints.
- Fixed overlay/menu widths on narrow screens.
- Form stacking and draft preservation through orientation changes.
- Internal table scrolling and empty-data-safe touch checks.
- Mobile navigation spacing and primary touch targets.
- Long Arabic and mixed-content wrapping.
- Responsive operational cards and grids.

### RTL / LTR issues resolved

- Production/Storybook Arabic font mismatch.
- Factory-only RTL typography.
- Duplicate and component-local icon mirroring.
- Physical alignment in touched form/navigation surfaces.
- RTL carousel keyboard direction.
- Portal direction for menus, dialogs, sheets, selects, and popovers.

## Accessibility Report

### WCAG improvements

- Semantic contrast pairs for information, success, warning, danger, busy, and disabled states.
- Persistent focus-visible outlines in normal and forced-color environments.
- Semantic current-foreground loading indicators across every Button variant.
- System-color borders and focus in forced-colors mode.
- Improved destructive/link/status foreground consistency.

### Screen-reader improvements

- English and Arabic accessible message catalogs with overrides.
- Localized busy, close, dismiss, pagination, slide, notification, command, sidebar, theme, and language text.
- Correct live status, busy, disabled, expanded, current, and modal relationships.
- Distinct Slider thumb names and named adaptive tabs.

### Keyboard improvements

- Safe Button form behavior.
- Disabled/loading slotted targets leave the tab order and suppress click/Enter/Space.
- ItemRow Enter/Space activation and disabled suppression.
- Focusable resizable overflow regions.
- Overlay focus entry, trap, return, Escape, and menu arrow-key tests.
- RTL-aware Carousel arrow keys.

### Contrast improvements

All 247 stories passed the configured Axe WCAG A/AA checks. Semantic state tokens provide separate light/dark foregrounds, and deterministic forced-color stories plus native forced-color CSS preserve system focus and boundaries.

## Testing Report

### Validation results

| Validation | Result |
|---|---|
| Monorepo TypeScript | 11 / 11 applicable tasks passed |
| Monorepo lint | Passed with 0 errors |
| Shared UI lint | Passed with 0 errors and 0 warnings |
| Architecture guardrail | Passed |
| Package tests | 9 / 9 tasks passed |
| API unit tests | 19 / 19 passed |
| Storybook production build | Passed |
| Production modules / direct story contracts | 73 / 73 |
| Storybook Test Runner suites | 73 / 73 passed |
| Story interaction + Axe scenarios | 247 / 247 passed |
| Explicit interaction plays | 60 across 47 story files |
| Chromium visual contract | 74 / 74 passed |
| Firefox visual contract | 74 / 74 passed |
| WebKit visual contract | 74 / 74 passed across four stable shards |
| Immutable component baselines | 219 / 219 |
| Monorepo production build | 10 / 10 tasks passed |
| Factory production routes | 46 generated/validated |
| Authenticated responsive Factory E2E | 5 / 5 passed |
| Raw palette / `transition-all` / local motion scan | 0 / 0 / 0 |
| Authored diff whitespace validation | Passed |
| Out-of-context law-firm terminology scan | 0 matches in implementation scope |

Storybook build output contains non-failing upstream bundler notices for third-party `"use client"` directives and large Storybook chunks. They do not represent application errors.

### Edge cases covered

- Keyboard and pointer activation.
- Focus-visible and focus return.
- Safe default and explicit form submission.
- Loading/busy, disabled, success, warning, and error presentation.
- Enabled and disabled `asChild` links.
- Icon-only names and leading/trailing icons.
- Controlled and uncontrolled selection.
- Long Arabic operational labels and mixed Arabic/English identifiers.
- LTR, RTL, light, dark, forced colors, coarse pointer, and reduced motion.
- 360, 768, 1024, and 1440 px layouts.
- Dialog/menu/navigation/card/table/form overflow.
- Horizontal, vertical, and both-axis scroll areas.
- Empty backend datasets.
- GM, Inventory Manager, and Kitchen Manager authenticated layouts.

## Implementation File Groups

### Foundations and enforcement

- `packages/design-system/src/index.ts`
- `packages/ui/src/styles/globals.css`
- `packages/ui/src/lib/tone.ts`
- `packages/ui/src/providers/app-preferences-provider.tsx`
- `packages/ui/src/providers/theme-provider.tsx`
- `packages/ui/scripts/design-system-guardrails.mjs`
- `packages/ui/package.json`

### Production components

All 73 modules under `packages/ui/src/components` were audited. Components requiring code changes are recorded in the UI Consistency section; every component’s individual result is recorded in `COMPONENT_AUDIT_MATRIX.md`.

### Storybook

- All 73 `packages/ui/src/components/*.stories.tsx` contracts.
- `apps/storybook/.storybook/preview.tsx`
- `apps/storybook/docs/1-introduction.mdx`
- `apps/storybook/docs/2-theming-and-rtl.mdx`
- `apps/storybook/docs/3-accessibility.mdx`
- `apps/storybook/docs/4-testing.mdx`
- `apps/storybook/docs/5-responsive-operations.mdx`
- `apps/storybook/playwright.config.ts`
- `apps/storybook/e2e/visual-contract.spec.ts`
- `apps/storybook/e2e/__snapshots__/*`
- `apps/storybook/scripts/serve-static.mjs`
- `apps/storybook/scripts/test-static-storybook.mjs`
- `apps/storybook/package.json`

### Factory production alignment

Semantic tone/effect, logical alignment, responsive, and test updates were made in:

- Factory global CSS, shared Factory tones, metric/summary/validation/approval components, sticky table actions, and login presentation.
- Alerts Monitoring, Branch Distribution, Dashboard, Documents & Finance, Goods Receiving, Inventory sections, Kitchen Dispatch, Notifications, SKUs, and Suppliers.
- `apps/factory/e2e/milestone-15-responsive.spec.ts`.

These changes replace feature-level style decisions with shared semantic contracts; no new business terms or workflows were invented.

## Remaining Recommendations

Only Medium and Low-priority work remains.

### Medium

1. **Manual assistive-technology release pass**
   Run NVDA + Firefox/Chrome, JAWS + Chrome, and VoiceOver + Safari on the highest-risk Factory workflows. Automated Axe and keyboard tests are strong regression protection but cannot fully model screen-reader verbosity and announcement timing.

2. **Native Windows High Contrast and physical touch-device review**
   The CSS contract and deterministic previews are implemented. A release-candidate pass on actual Windows forced-colors hardware and representative tablets should confirm OS/browser rendering.

3. **Execute hosted Chromatic review in CI**
   Eight global modes are configured, but a hosted run requires the project token and external service. Add the token to CI and require approved visual changes for Design System pull requests.

4. **Reduce existing Factory React lint warnings**
   The monorepo has 0 lint errors, but Factory still reports 42 pre-existing React compiler/unused-code warnings and API reports two unused-import warnings. They did not originate in this Design System work and are outside the Critical/High visual-system scope.

### Low

1. **Storybook bundle optimization**
   Split very large documentation/preview chunks if Storybook load time becomes material. Current warnings do not affect correctness.

2. **Add more browser baselines for selected open-state overlays**
   Every component has a representative three-engine baseline and all overlay interactions run in Chromium. Extra open-state Firefox/WebKit baselines would add defense-in-depth.

3. **Add performance budgets for dense operational pages**
   Introduce page-level interaction and layout-shift budgets once representative production data volumes are finalized.

## Final Quality Assessment

| Dimension | Score | Assessment |
|---|---:|---|
| Visual Consistency | 96 / 100 | Shared tokens, typography, density, and cross-browser baselines are in place. |
| UI Consistency | 97 / 100 | Production/Storybook imports and providers are synchronized and guarded. |
| Accessibility | 95 / 100 | Strong semantics, localization, Axe, focus, and keyboard coverage; manual AT pass remains. |
| Responsive Design | 96 / 100 | Exact breakpoints, touch, overflow, forms, tables, cards, overlays, and persona E2E pass. |
| RTL / LTR Support | 96 / 100 | Shared Cairo typography, logical layout, icon policy, providers, stories, and Arabic E2E pass. |
| Enterprise Readiness | 96 / 100 | Dense operational context, safe actions, deterministic state, and all MVP personas are represented. |
| Storybook Coverage | 98 / 100 | 73/73 modules, 247 stories, eight modes, 60 plays, Axe, autodocs, and 219 baselines. |
| Design System Maturity | 96 / 100 | Semantic tokens, Motion System, architecture enforcement, documentation, and regression layers are established. |
| Overall Production Readiness | 96 / 100 | Critical/High scope is complete; remaining work is release-hardening and Medium/Low debt. |

### Overall readiness: **96 / 100**

The Design System is ready to support Maharaja’s MVP production workflows for Inventory Manager, Kitchen Manager, and General Manager. The remaining risks are manual assistive-technology/OS validation, hosted visual-approval integration, and unrelated existing lint debt—not unresolved Critical or High-Priority component defects.
