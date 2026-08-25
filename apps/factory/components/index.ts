/**
 * Factory UI Framework — public surface.
 *
 * Always import Factory composite components from this barrel.
 * Atomic primitives still come from `@maharaja/ui`.
 *
 * Architecture: page UIs are composed by stacking these components inside a
 * `PageContainer`. See `FACTORY_UI_GUIDELINES.md` for the full guidance.
 */

export * from "./layout";
export * from "./page-header";
export * from "./print-document-header";
export * from "./feedback";
export * from "./cards";
export * from "./data-display";
export * from "./data-table";
export * from "./filters";
export * from "./forms";
export * from "./workflow";
export * from "./dialogs";
