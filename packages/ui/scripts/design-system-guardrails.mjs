import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const workspaceRoot = path.resolve(packageRoot, "../..")
const componentRoot = path.join(packageRoot, "src/components")
const factoryRoot = path.join(workspaceRoot, "apps/factory")
const applicationsRoot = path.join(workspaceRoot, "apps")

const componentFiles = fs
  .readdirSync(componentRoot)
  .filter((file) => file.endsWith(".tsx") && !file.endsWith(".stories.tsx"))
  .sort()

const errors = []

function report(file, message, match) {
  errors.push(`${path.relative(workspaceRoot, file)}: ${message}${match ? ` (${match})` : ""}`)
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      // manual-uat-results holds saved Playwright traces: third-party CSS we never wrote,
      // which the motion rules flagged as if it were product code.
      if ([".next", "node_modules", "test-results", "playwright-report", "manual-uat-results"].includes(entry.name)) return []
      return walk(target)
    }
    return /\.(?:css|ts|tsx)$/.test(entry.name) ? [target] : []
  })
}

/**
 * A record View action must be handed to a record-View Dialog as its `trigger`.
 * The owner is either the shared `ViewDetailsDialog` or a feature wrapper built
 * on it (any `<SomethingDetailsDialog>`), so modules may compose a richer detail
 * view without re-implementing the modal.
 */
function lastIndexOfPattern(source, pattern, matchIndex) {
  let found = -1
  for (const match of source.slice(0, matchIndex).matchAll(pattern)) {
    found = match.index ?? found
  }
  return found
}

function isViewDetailsTrigger(source, matchIndex) {
  const prefix = source.slice(Math.max(0, matchIndex - 160), matchIndex)
  const viewDetailsStart = lastIndexOfPattern(source, /<\w*DetailsDialog\b/g, matchIndex)
  const viewDetailsEnd = lastIndexOfPattern(source, /<\/\w*DetailsDialog>/g, matchIndex)
  return (
    viewDetailsStart > viewDetailsEnd &&
    /trigger=\{\s*(?:\(\s*)?$/.test(prefix)
  )
}

const rawPalette =
  /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950)\b/
const rawMotionDuration = /\bduration-(?:\d+|\[[^\]]+\])\b/
const rawMotionEasing = /\bease-(?:linear|in|out|in-out|\[[^\]]+\])\b/
const oneOffAnimation = /\banimate-\[[^\]]+\]\b/
const inlineTiming =
  /\b(?:transitionDuration|animationDuration|transitionTimingFunction|animationTimingFunction)\s*:/

for (const file of [...walk(componentRoot), ...walk(factoryRoot)]) {
  const source = fs.readFileSync(file, "utf8")
  for (const [pattern, message] of [
    [rawPalette, "raw palette class is forbidden; use a semantic Design System token"],
    [/\btransition-all\b/, "transition-all is forbidden"],
    [rawMotionDuration, "numeric/local motion duration is forbidden; use a shared motion token or preset"],
    [rawMotionEasing, "local easing is forbidden; use a shared motion token or preset"],
    [oneOffAnimation, "one-off arbitrary animation is forbidden; add a reusable motion preset"],
    [inlineTiming, "inline motion timing is forbidden; use the shared Motion System"],
  ]) {
    const match = source.match(pattern)
    if (match) report(file, message, match[0])
  }

  if (file.startsWith(componentRoot) && file.endsWith(".tsx")) {
    source.split(/\r?\n/).forEach((line, index) => {
      if (
        /\banimate-(?!none\b)[\w-]+/.test(line) &&
        !/\bmotion-(?:enter|exit|panel|emphasized|status-)/.test(line)
      ) {
        report(file, `animation on line ${index + 1} does not consume a semantic motion preset`)
      }
    })
  }

  /**
   * `content` drops the reserved viewport height, so a card table using it lets
   * pagination and the card boundary move as rows load. It stays available for
   * the inline, non-card tables the layout is documented for — dialog detail
   * sections — but each one must declare itself with an `inline-table:` comment
   * so a card table can never pick it up by accident.
   */
  if (file.startsWith(factoryRoot)) {
    for (const match of source.matchAll(/<Table\b[^>]*\blayout=["']content["']/g)) {
      const prefix = source.slice(Math.max(0, (match.index ?? 0) - 200), match.index)
      if (!prefix.includes("inline-table:")) {
        report(file, "Factory card tables must keep the shared fixed-height Table layout")
      }
    }
  }

  if (file.startsWith(factoryRoot)) {
    for (const match of source.matchAll(/<TablePagination\b[\s\S]*?\/>/g)) {
      if (!match[0].includes("onPageSizeChange=")) {
        report(file, "TablePagination must expose the shared page-size control", "<TablePagination>")
      }
    }
  }

  if (source.includes("<ChartContainer")) {
    if (!source.includes("chartColorPreset")) {
      report(file, "chart consumer must use the shared chartColorPreset")
    }
    const legacyColor = source.match(/var\(--chart-\d+\)/)
    if (legacyColor) {
      report(file, "legacy numbered chart color is forbidden; use a named chartColorPreset mapping", legacyColor[0])
    }
    const rawChartColor = source.match(/\b(?:fill|stroke)=["'](?:#|rgb\(|hsl\(|oklch\()/)
    if (rawChartColor) {
      report(file, "raw Recharts color is forbidden; use chartColorPreset", rawChartColor[0])
    }
  }
}

const productionApplicationViews = walk(applicationsRoot).filter((file) => {
  const relative = path.relative(applicationsRoot, file).replaceAll("\\", "/")
  return (
    file.endsWith(".tsx") &&
    !relative.includes("/e2e/") &&
    !/\.(?:stories|spec|test)\.tsx$/.test(relative)
  )
})

for (const file of productionApplicationViews) {
  const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/")
  const source = fs.readFileSync(file, "utf8")
  const approvedRecoverySurface = relative === "apps/factory/app/not-found.tsx"

  // Popovers are for lightweight contextual content only. Forms, record detail
  // views, and multi-step workflows are modal Dialogs.
  for (const match of source.matchAll(/<PopoverContent\b[\s\S]*?<\/PopoverContent>/g)) {
    const block = match[0]
    const openingTag = block.slice(0, block.indexOf(">") + 1)
    const modalIntent =
      (/\brole=["']dialog["']/.test(openingTag) && "role=\"dialog\"") ||
      (/\baria-modal=/.test(openingTag) && "aria-modal") ||
      (/\bsize=["'](?:lg|xl)["']/.test(openingTag) && "size=lg|xl") ||
      (/<form\b/.test(block) && "<form>") ||
      (/<FormGrid\b|<FieldBlock\b/.test(block) && "form fields")
    if (modalIntent) {
      report(
        file,
        "Popover must not host a form, record detail view, or workflow; use the shared Dialog (ViewDetailsDialog / WorkflowDialogContent)",
        modalIntent,
      )
    }
  }

  if (/StickyActions(?:Head|Cell)/.test(source)) {
    report(file, "legacy sticky action wrappers are forbidden; use the shared fixed-slot table action column")
  }

  if (relative.startsWith("apps/factory/") && /<CardHeader\b/.test(source)) {
    report(file, "Factory cards must use the shared CardHeaderLayout instead of composing CardHeader directly")
  }

  if (
    source.includes("<ViewDetailsDialog") &&
    !/\bfrom\s+["']@maharaja\/ui["']/.test(source)
  ) {
    report(
      file,
      "record View interactions must import the single Design System ViewDetailsDialog implementation",
      "<ViewDetailsDialog",
    )
  }

  if (/\bfunction\s+ViewDetailsDialog\b|\bconst\s+ViewDetailsDialog\b/.test(source)) {
    report(
      file,
      "applications must not define a local ViewDetailsDialog; use the Design System implementation",
    )
  }

  if (relative.startsWith("apps/factory/")) {
    for (const match of source.matchAll(/<Card(?:\s[^>]*)?>[\s\S]*?<\/Card>/g)) {
      if (!/<CardHeaderLayout\b/.test(match[0])) {
        report(
          file,
          "Factory Card is missing the shared responsive CardHeaderLayout",
          match[0].split(/\r?\n/)[0],
        )
      }
    }
  }

  for (const match of source.matchAll(/<TableAction(?:Head|Cell)\b[\s\S]*?>/g)) {
    if (!/\bactionCount=\{\d+\}/.test(match[0])) {
      report(file, "table action headers and cells must declare a literal fixed actionCount", match[0].split(/\r?\n/)[0])
    }
  }

  for (const match of source.matchAll(/<TableActionButton\b[\s\S]*?<\/TableActionButton>/g)) {
    if (!/\blabel=/.test(match[0])) {
      report(file, "every table action button needs a localized accessible label", match[0].split(/\r?\n/)[0])
    }
    if (/\bsize=/.test(match[0])) {
      report(file, "table action buttons must inherit the shared Design System size", match[0].split(/\r?\n/)[0])
    }

    const recordViewAction =
      /<(?:Eye|EyeIcon)\b/.test(match[0]) ||
      /\blabel=\{t\(\s*["'][^"']*\.view(?:[A-Z_][^"']*)?["']/.test(match[0]) ||
      /\blabel=\{t\(\s*`View \$\{/.test(match[0])
    if (recordViewAction) {
      const matchIndex = match.index ?? 0
      if (!isViewDetailsTrigger(source, matchIndex)) {
        report(
          file,
          "record-level View icon actions must be the trigger of ViewDetailsDialog",
          match[0].split(/\r?\n/)[0],
        )
      }
    }
  }

  for (const match of source.matchAll(/<Button\b[\s\S]*?<\/Button>/g)) {
    const recordViewAction =
      /t\(\s*["'][^"']*\.view(?!All)(?:[A-Z_][^"']*)?["']/.test(match[0]) ||
      />\s*View(?:\s+details)?\s*</i.test(match[0])

    if (recordViewAction && !isViewDetailsTrigger(source, match.index ?? 0)) {
      report(
        file,
        "record-level View buttons must be the trigger of ViewDetailsDialog",
        match[0].split(/\r?\n/)[0],
      )
    }
  }

  for (const match of source.matchAll(/<TableRow\b[\s\S]*?>/g)) {
    if (/\bon(?:Click|KeyDown)=/.test(match[0])) {
      report(file, "row-level commands must use TableActionButton instead of an implicit clickable TableRow", match[0].split(/\r?\n/)[0])
    }
  }

  if (/\bfrom\s+["']sonner["']/.test(source)) {
    report(
      file,
      "applications must publish through the shared @maharaja/ui notification manager",
      'from "sonner"',
    )
  }

  if (
    source.includes("<AppToaster") &&
    !/^apps\/(?:factory|finance|pos)\/app\/layout\.tsx$/.test(relative)
  ) {
    report(
      file,
      "AppToaster must be mounted only by an application root layout",
      "<AppToaster>",
    )
  }

  if (relative.startsWith("apps/factory/") && /<Alert\b/.test(source)) {
    report(
      file,
      "Factory page alerts must use NotificationEffect/notify and reserve no layout space",
      "<Alert>",
    )
  }

  // Switches express entity state or settings, never a filter. Anything that
  // narrows a data set must use Select, SearchInput, or FilterMultiSelect.
  for (const match of source.matchAll(/<Switch\b[\s\S]*?\/>/g)) {
    const filterIntent = match[0].match(
      /\b(?:filter|Filter)\b|\b(?:unread|partial|discrepancy|overdue|pending|expiring|critical)Only\b|showInactive|includeInactive|\bonly\b/i,
    )
    if (filterIntent) {
      report(
        file,
        "Switch must not be used as a filter; use Select, SearchInput, or the shared FilterMultiSelect",
        filterIntent[0],
      )
    }
  }

  // Structural backstop: no Switch may live inside a filter surface, whatever
  // its props are named.
  for (const match of source.matchAll(
    /<FilterField\b[\s\S]*?<\/FilterField>|<CardHeaderFilters\b[\s\S]*?<\/CardHeaderFilters>/g,
  )) {
    if (/<Switch\b/.test(match[0])) {
      report(file, "filter surfaces must not contain a Switch", match[0].split(/\r?\n/)[0])
    }
  }

  for (const match of source.matchAll(/<(?:SelectTrigger|NativeSelect)\b[\s\S]*?>/g)) {
    const localWidth = match[0].match(/\b(?:w|min-w|max-w|basis)-(?:full|fit|min|max|auto|\d+|\[[^\]]+\])/)
    if (localWidth) {
      report(
        file,
        "dropdown width utilities are forbidden on the control; use the shared width API and size its parent layout",
        localWidth[0],
      )
    }
  }

  if (!approvedRecoverySurface) {
    for (const [pattern, message] of [
      [/(?:back|return|go)ToDashboard|notifications\.notificationSettings/i, "redundant dashboard/settings navigation CTA is forbidden"],
      [/\b(?:Back|Return|Go) to Dashboard\b/i, "redundant dashboard navigation CTA is forbidden"],
      [/t\(\s*["'][^"']+\.(?:refresh|reload)["']\s*\)/i, "generic Refresh/Reload CTA is forbidden; revalidate automatically or use a contextual recovery action"],
    ]) {
      const match = source.match(pattern)
      if (match) report(file, message, match[0])
    }
  }

  if (relative.includes("/features/") && /<(?:a|Link)\b[^>]*\bhref=["']\/dashboard["']/.test(source)) {
    report(file, "feature views must use shell navigation instead of a dashboard CTA", 'href="/dashboard"')
  }

  for (const match of source.matchAll(/<Button\b[\s\S]*?<\/Button>/g)) {
    const genericLabel = match[0].match(/(?:>\s*(?:Refresh|Reload)\s*<|["'](?:Refresh|Reload)["'])/i)
    if (genericLabel) {
      report(file, "generic Refresh/Reload button is forbidden; use automatic synchronization or an error-state Retry", genericLabel[0])
    }
  }

}

const notificationManagerFile = path.join(componentRoot, "toast.tsx")
const notificationManagerSource = fs.readFileSync(notificationManagerFile, "utf8")
for (const contract of [
  'const ALERT_TOASTER_ID = "maharaja-global-alerts"',
  'const SUCCESS_TOASTER_ID = "maharaja-global-success"',
  "resolveNotificationPositions(direction)",
  'variant === "success" ? SUCCESS_TOASTER_ID : ALERT_TOASTER_ID',
  'variant === "success" ? notificationPolicy.successDurationMs : Infinity',
  "let pendingNotifications",
  "function registerNotificationHost",
  "publishWhenHostReady(id",
  "maharaja-notification-alert-toaster",
  "function NotificationEffect",
  'dismissOnUnmount ?? variant !== "success"',
  "queueMicrotask(",
  "lifecycleGenerationRef",
  "const locationAtMount = readNavigationLocation()",
  "readNavigationLocation() === locationAtMount",
  "function PendingChangesToast",
  "preserveOnNavigation={false}",
  "dismissible={false}",
  "closeButton={false}",
]) {
  if (!notificationManagerSource.includes(contract)) {
    report(
      notificationManagerFile,
      `shared notification manager is missing required contract: ${contract}`,
    )
  }
}

const roleManagementFile = path.join(
  factoryRoot,
  "features/admin-control/ui/role-management-page.tsx",
)
const roleManagementSource = fs.readFileSync(roleManagementFile, "utf8")
for (const contract of [
  "<PendingChangesToast",
  'id="role-permission-pending-changes"',
  "count={pendingPermissionChangeCount}",
  "countPermissionChanges(access.roles, rolePermissionValue)",
]) {
  if (!roleManagementSource.includes(contract)) {
    report(
      roleManagementFile,
      `Role Management permission drafts must use the aggregated pending-changes notification contract: ${contract}`,
    )
  }
}
if (roleManagementSource.includes("unsavedRoleChanges")) {
  report(
    roleManagementFile,
    "Role Management permission drafts must not render an inline unsaved-changes status",
    "unsavedRoleChanges",
  )
}

for (const adapterRelative of [
  "apps/factory/components/feedback/status-banner.tsx",
  "apps/factory/components/feedback/page-error.tsx",
]) {
  const adapterFile = path.join(workspaceRoot, adapterRelative)
  const adapterSource = fs.readFileSync(adapterFile, "utf8")
  if (!adapterSource.includes("<NotificationEffect") || adapterSource.includes("<Alert")) {
    report(
      adapterFile,
      "Factory feedback adapters must publish globally without rendering page alerts",
    )
  }
}

for (const appName of ["factory", "finance", "pos"]) {
  const layoutFile = path.join(applicationsRoot, appName, "app/layout.tsx")
  const layoutSource = fs.readFileSync(layoutFile, "utf8")
  const mounts = layoutSource.match(/<AppToaster\b/g) ?? []
  if (mounts.length !== 1) {
    report(
      layoutFile,
      `application root must mount exactly one shared AppToaster; found ${mounts.length}`,
    )
  }

  const bodySource = layoutSource.slice(layoutSource.indexOf("<body"))
  if (bodySource.indexOf("<AppToaster") > bodySource.indexOf("{children}")) {
    report(
      layoutFile,
      "application root must mount AppToaster before route content so the host subscribes first",
    )
  }
}

const notificationStylesFile = path.join(packageRoot, "src/styles/globals.css")
const notificationStylesSource = fs.readFileSync(notificationStylesFile, "utf8")
for (const contract of [
  "--table-row-background: var(--card)",
  "--table-row-hover-background: color-mix(in oklab, var(--muted) 50%, var(--card))",
  "--table-row-selected-background: var(--muted)",
]) {
  if (!notificationStylesSource.includes(contract)) {
    report(
      notificationStylesFile,
      `global table surface tokens are missing required contract: ${contract}`,
    )
  }
}

for (const contract of [
  "grid-template-columns: auto minmax(0, 1fr)",
  ".maharaja-notification-alert-toaster [data-sonner-toast]",
  '[data-slot="notification-actions"]',
  '[data-x-position="right"] [data-sonner-toast][data-mounted="false"]',
  '[data-x-position="left"] [data-sonner-toast][data-mounted="false"]',
]) {
  if (!notificationStylesSource.includes(contract)) {
    report(
      notificationStylesFile,
      `global notification layout is missing required contract: ${contract}`,
    )
  }
}

const approvalQueueFile = path.join(
  factoryRoot,
  "features/general-manager/ui/general-manager-pages.tsx",
)
const approvalQueueSource = fs.readFileSync(approvalQueueFile, "utf8")
if (!approvalQueueSource.includes('notificationId="general-manager-approval-queue-status"')) {
  report(
    approvalQueueFile,
    "Approval Queue must use a stable shared notification identity",
  )
}

const detailsDialogFile = path.join(componentRoot, "details-dialog.tsx")
const detailsDialogSource = fs.readFileSync(detailsDialogFile, "utf8")
for (const contract of [
  "function ViewDetailsDialog",
  '<DialogTrigger asChild data-view-details-trigger="">',
  'data-view-details-dialog=""',
  '| "onEscapeKeyDown"',
  '| "onInteractOutside"',
  '| "onCloseAutoFocus"',
  '| "role"',
  "function DetailsDialogState",
  'state: "loading" | "empty" | "error"',
]) {
  if (!detailsDialogSource.includes(contract)) {
    report(detailsDialogFile, `shared record View abstraction is missing required contract: ${contract}`)
  }
}
if (/export\s*\{[\s\S]*?\bDetailsDialogContent\b/.test(detailsDialogSource)) {
  report(
    detailsDialogFile,
    "the low-level details shell must remain private; applications use ViewDetailsDialog",
  )
}
// Record views and multi-field workflows are modal Dialogs, never Popovers.
for (const [modalFile, label] of [
  [detailsDialogFile, "record View"],
  [path.join(componentRoot, "workflow-dialog.tsx"), "workflow"],
]) {
  const modalSource = fs.readFileSync(modalFile, "utf8")
  if (/from "#components\/popover"/.test(modalSource) || /<Popover\b/.test(modalSource)) {
    report(modalFile, `the shared ${label} modal must be built on the Design System Dialog, not a Popover`)
  }
}

const workflowDialogFile = path.join(componentRoot, "workflow-dialog.tsx")
const workflowDialogSource = fs.readFileSync(workflowDialogFile, "utf8")
for (const contract of [
  "function WorkflowDialogContent",
  "<DialogContent",
  'data-slot="workflow-dialog-body"',
  "closeDisabled",
  "onInteractOutside",
  "onEscapeKeyDown",
]) {
  if (!workflowDialogSource.includes(contract)) {
    report(workflowDialogFile, `shared workflow modal is missing required contract: ${contract}`)
  }
}

const dialogFile = path.join(componentRoot, "dialog.tsx")
const dialogSource = fs.readFileSync(dialogFile, "utf8")
for (const contract of [
  'size?: "default" | "sm" | "lg" | "xl"',
  "data-[size=lg]:sm:max-w-2xl",
  "data-[size=xl]:sm:max-w-5xl",
  // Centered, focus-trapped, and correct under RTL.
  "fixed top-1/2 start-1/2",
  "rtl:translate-x-1/2",
]) {
  if (!dialogSource.includes(contract)) {
    report(dialogFile, `shared Dialog is missing required modal contract: ${contract}`)
  }
}

const tableFile = path.join(componentRoot, "table.tsx")
const tableSource = fs.readFileSync(tableFile, "utf8")
for (const contract of [
  "function TableActionButton",
  "function TableActionHead",
  "function TableActionCell",
  "type TableActionDefinition",
  'data-slot="table-action-button"',
  'data-slot="table-action-head"',
  'data-slot="table-action-cell"',
  "hover:[--table-row-surface:var(--table-row-hover-surface)]",
  "sticky start-0 z-10 isolate border-e border-border !bg-[var(--table-row-surface)]",
  "sticky end-0 z-10 isolate border-s border-border !bg-[var(--table-row-surface)]",
]) {
  if (!tableSource.includes(contract)) {
    report(tableFile, `shared table action-column abstraction is missing required contract: ${contract}`)
  }
}

const cardFile = path.join(componentRoot, "card.tsx")
const cardSource = fs.readFileSync(cardFile, "utf8")
for (const contract of [
  "function CardHeaderLayout",
  "function CardHeaderControls",
  "function CardHeaderFilters",
  'data-layout="interactive"',
  'data-slot="card-header-heading"',
  'data-slot="card-header-controls"',
  "items-start gap-3 sm:min-w-48",
  'className="shrink-0 self-start"',
  "sm:flex-row",
  "sm:flex-nowrap",
]) {
  if (!cardSource.includes(contract)) {
    report(cardFile, `shared interactive card-header abstraction is missing required contract: ${contract}`)
  }
}

const cardStoryFile = path.join(componentRoot, "card.stories.tsx")
const cardStorySource = fs.readFileSync(cardStoryFile, "utf8")
if (!cardStorySource.includes("<CardHeaderLayout")) {
  report(cardStoryFile, "Card stories must exercise the shared responsive CardHeaderLayout")
}

const buttonFile = path.join(componentRoot, "button.tsx")
const buttonSource = fs.readFileSync(buttonFile, "utf8")
for (const contract of [
  "function IconButton",
  "if (isInteractionDisabled)",
  "aria-disabled={unavailable || undefined}",
  "<TooltipContent",
]) {
  if (!buttonSource.includes(contract)) {
    report(buttonFile, `shared icon-button abstraction is missing required contract: ${contract}`)
  }
}

const selectFile = path.join(componentRoot, "select.tsx")
const selectSource = fs.readFileSync(selectFile, "utf8")
for (const contract of [
  'type SelectTriggerWidth = "full" | "content"',
  'width = "full"',
  'width === "full" ? "w-full" : "w-fit"',
]) {
  if (!selectSource.includes(contract)) {
    report(selectFile, `shared Select width contract is missing: ${contract}`)
  }
}

const filterMultiSelectFile = path.join(componentRoot, "filter-multi-select.tsx")
const filterMultiSelectSource = fs.readFileSync(filterMultiSelectFile, "utf8")
for (const contract of [
  "function FilterMultiSelect",
  'data-slot="filter-multi-select-trigger"',
  'data-slot="filter-multi-select-content"',
  'role="group"',
  'width === "full" ? "w-full" : "w-fit"',
]) {
  if (!filterMultiSelectSource.includes(contract)) {
    report(
      filterMultiSelectFile,
      `shared multi-select filter abstraction is missing required contract: ${contract}`,
    )
  }
}
if (/<Switch\b/.test(filterMultiSelectSource)) {
  report(filterMultiSelectFile, "the shared filter control must not be built on a Switch")
}

const megaFilterFile = path.join(componentRoot, "mega-filter.tsx")
const megaFilterSource = fs.readFileSync(megaFilterFile, "utf8")
for (const contract of [
  "function MegaFilter",
  "function MegaFilterSection",
  'data-slot="mega-filter-trigger"',
  'data-slot="mega-filter-content"',
  'data-slot="mega-filter-actions"',
  'role="group"',
  // Mirrors the shared Select width API so filter rows stay aligned.
  'width === "full" ? "w-full" : "w-fit"',
  // Values are staged and committed, never applied per keystroke.
  "onApply()",
  "onReset",
  // The panel always opens downward from its trigger.
  'side="bottom"',
]) {
  if (!megaFilterSource.includes(contract)) {
    report(megaFilterFile, `shared mega-filter abstraction is missing required contract: ${contract}`)
  }
}
// A mega filter is a contextual filter surface, so it stays a Popover.
if (!megaFilterSource.includes('from "#components/popover"')) {
  report(megaFilterFile, "the shared mega filter must be built on the Design System Popover")
}
if (/\b(?:pl|pr|ml|mr)-\d/.test(megaFilterSource)) {
  report(megaFilterFile, "mega filter must use logical properties so RTL needs no overrides")
}

const nativeSelectFile = path.join(componentRoot, "native-select.tsx")
const nativeSelectSource = fs.readFileSync(nativeSelectFile, "utf8")
for (const contract of ['width = "full"', 'width === "full" ? "w-full" : "w-fit"']) {
  if (!nativeSelectSource.includes(contract)) {
    report(nativeSelectFile, `shared NativeSelect width contract is missing: ${contract}`)
  }
}

for (const file of componentFiles) {
  const componentName = file.replace(/\.tsx$/, "")
  const storyFile = path.join(componentRoot, `${componentName}.stories.tsx`)
  if (!fs.existsSync(storyFile)) {
    report(storyFile, "production component is missing its Storybook contract")
    continue
  }

  const storySource = fs.readFileSync(storyFile, "utf8")
  if (!storySource.includes(`from "./${componentName}"`)) {
    report(storyFile, "story must import the production component module directly")
  }
  if (!storySource.includes("autodocs")) {
    report(storyFile, "story must participate in generated usage documentation")
  }
  if (!/^export const /m.test(storySource)) {
    report(storyFile, "story file has no executable scenarios")
  }
}

const tokenSource = fs.readFileSync(path.join(packageRoot, "src/styles/globals.css"), "utf8")
const chartPrimitiveFile = path.join(componentRoot, "chart.tsx")
const chartPrimitiveSource = fs.readFileSync(chartPrimitiveFile, "utf8")
const chartPackageManifests = [
  path.join(packageRoot, "package.json"),
  path.join(workspaceRoot, "apps/factory/package.json"),
  path.join(workspaceRoot, "apps/finance/package.json"),
  path.join(workspaceRoot, "apps/pos/package.json"),
]
const rechartsVersions = new Map(
  chartPackageManifests.map((file) => {
    const manifest = JSON.parse(fs.readFileSync(file, "utf8"))
    return [file, manifest.dependencies?.recharts]
  }),
)
const uniqueRechartsVersions = new Set(rechartsVersions.values())

if (uniqueRechartsVersions.size !== 1 || uniqueRechartsVersions.has(undefined)) {
  for (const [file, version] of rechartsVersions) {
    report(file, `all chart consumers must use one Recharts runtime; found ${version ?? "no dependency"}`)
  }
}

for (const contract of [
  "RechartsPrimitive.ResponsiveContainer",
  "const ChartTooltip = RechartsPrimitive.Tooltip",
  "const ChartLegend = RechartsPrimitive.Legend",
  "function ChartTooltipContent",
  "function ChartLegendContent",
]) {
  if (!chartPrimitiveSource.includes(contract)) {
    report(chartPrimitiveFile, `shared chart primitive must preserve the shadcn/Recharts composition contract: ${contract}`)
  }
}

for (const forbiddenReplacement of ["ResizeObserver", "React.cloneElement"]) {
  if (chartPrimitiveSource.includes(forbiddenReplacement)) {
    report(chartPrimitiveFile, `shared chart primitive must use the official Recharts responsive implementation, not ${forbiddenReplacement}`)
  }
}

for (const token of [
  "--motion-duration-fast",
  "--motion-duration-interactive",
  "--motion-duration-panel",
  "--motion-duration-emphasis",
  "--motion-duration-status",
  "--motion-ease-standard",
  "--motion-ease-enter",
  "--motion-ease-exit",
  "--motion-ease-emphasized",
  "--brand-glow",
  "--sticky-edge-shadow",
  "--table-card-viewport-height",
  "--table-header-height",
  "--table-pagination-height",
  "--chart-primary",
  "--chart-secondary",
  "--chart-success",
  "--chart-warning",
  "--chart-destructive",
  "--chart-info",
  "--chart-neutral",
  "--chart-categorical-1",
  "--chart-sequential-1",
  "--chart-grid",
  "--chart-axis",
  "--chart-label",
  "--chart-legend",
  "--chart-tooltip-background",
  "--chart-tooltip-border",
  "--chart-categorical-1-hover",
  "--chart-categorical-1-active",
]) {
  if (!tokenSource.includes(token)) {
    report(path.join(packageRoot, "src/styles/globals.css"), `missing required Design System token ${token}`)
  }
}

if (errors.length > 0) {
  console.error(`Design System guardrails failed with ${errors.length} violation(s):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.info(
  `Design System guardrails passed: ${componentFiles.length} production components, ` +
    `${componentFiles.length} production-backed story contracts, contextual page actions, semantic colors, and shared motion only.`,
)
