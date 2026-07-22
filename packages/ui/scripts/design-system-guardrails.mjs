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
      if ([".next", "node_modules", "test-results", "playwright-report"].includes(entry.name)) return []
      return walk(target)
    }
    return /\.(?:css|ts|tsx)$/.test(entry.name) ? [target] : []
  })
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

  if (file.startsWith(factoryRoot) && /<Table\b[^>]*\blayout=["']content["']/.test(source)) {
    report(file, "Factory card tables must keep the shared fixed-height Table layout")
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

  source.split(/\r?\n/).forEach((line, index) => {
    const isRecordViewAction = line.includes("TableActionButton") && (
      /label=\{t\(\s*["'][^"']*\.view(?:[A-Z_]|["'])/.test(line) ||
      /label=\{t\(\s*`View \$\{/.test(line)
    )
    if (isRecordViewAction && !line.includes("trigger={<TableActionButton")) {
      report(file, `record-level View action on line ${index + 1} must be the trigger of ViewDetailsPopover`, line.trim())
    }
  })
}

const detailsPopoverFile = path.join(componentRoot, "details-popover.tsx")
const detailsPopoverSource = fs.readFileSync(detailsPopoverFile, "utf8")
for (const contract of [
  "function ViewDetailsPopover",
  "<PopoverTrigger asChild>",
  "<DetailsPopoverContent data-view-details-popover",
  "function DetailsPopoverState",
  'state: "loading" | "empty" | "error"',
]) {
  if (!detailsPopoverSource.includes(contract)) {
    report(detailsPopoverFile, `shared record View abstraction is missing required contract: ${contract}`)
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
