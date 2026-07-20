import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const workspaceRoot = path.resolve(packageRoot, "../..")
const componentRoot = path.join(packageRoot, "src/components")
const factoryRoot = path.join(workspaceRoot, "apps/factory")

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
]) {
  if (!tokenSource.includes(token)) {
    report(path.join(packageRoot, "src/styles/globals.css"), `missing required Motion System token ${token}`)
  }
}

if (errors.length > 0) {
  console.error(`Design System guardrails failed with ${errors.length} violation(s):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.info(
  `Design System guardrails passed: ${componentFiles.length} production components, ` +
    `${componentFiles.length} production-backed story contracts, semantic colors, and shared motion only.`,
)
