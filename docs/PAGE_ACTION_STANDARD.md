# Page Action Standard

Page headers contain only actions that advance the task represented by the current page. This is the default pattern for every application and persona in the monorepo.

## Required pattern

- Use the application shell, sidebar, and breadcrumbs for routine navigation.
- Do not add `Back to Dashboard`, `Return to Dashboard`, or `Go to Dashboard` buttons to page headers, cards, or workflow summaries.
- Do not add generic `Refresh` or `Reload` buttons. Load data on entry, revalidate it after mutations and filter changes, and use automatic synchronization when fresh data is operationally important.
- Keep error-state `Retry` actions. They recover a failed operation and are not generic refresh controls.
- Keep contextual navigation and business actions, such as `Back to Inventory`, `Create another adjustment`, `Retry export`, or `Reload pick list`, when they are necessary to complete or recover a workflow.
- A full-screen recovery surface with no application shell may provide one route back to a safe destination. The Factory 404 page is the current approved exception.

## PageHeader usage

Omit `actions` when a page has no task-specific action. When actions are present, use the shared `PageHeader` action slot and order them from supporting to primary action. Removing actions must not introduce empty wrappers, change focus order, or create direction-specific spacing.

## Enforcement

The shared Design System architecture test audits production application sources for prohibited dashboard-navigation labels and generic refresh/reload labels. Additions that genuinely require an exception must use a workflow-specific label and document the recovery or task requirement in the feature.
