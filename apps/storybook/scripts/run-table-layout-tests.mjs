import { spawn } from "node:child_process"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const storybookRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const repositoryRoot = resolve(storybookRoot, "../..")
const storybookCli = resolve(repositoryRoot, "node_modules/storybook/bin/index.cjs")
const playwrightCli = resolve(repositoryRoot, "node_modules/@playwright/test/cli.js")
const storybookUrl = "http://127.0.0.1:6015/index.json"

function waitForExit(child) {
  return new Promise((resolveExit, reject) => {
    child.once("error", reject)
    child.once("exit", (code) => resolveExit(code ?? 1))
  })
}

async function waitForStorybook(childExit) {
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    const completed = await Promise.race([
      childExit.then((code) => ({ code })),
      fetch(storybookUrl)
        .then((response) => ({ ready: response.ok }))
        .catch(() => ({ ready: false })),
    ])
    if ("code" in completed) {
      throw new Error(`Storybook exited before it became ready (code ${completed.code}).`)
    }
    if (completed.ready) return
    await new Promise((resolveWait) => setTimeout(resolveWait, 500))
  }
  throw new Error("Timed out waiting for the table-layout Storybook fixture.")
}

const storybook = spawn(
  process.execPath,
  [storybookCli, "dev", "-p", "6015", "--ci", "--host", "127.0.0.1"],
  {
    cwd: storybookRoot,
    stdio: "inherit",
    windowsHide: true,
  },
)
const storybookExit = waitForExit(storybook)
let result = 1

try {
  await waitForStorybook(storybookExit)
  const playwright = spawn(
    process.execPath,
    [playwrightCli, "test", "--config=playwright.table.config.ts", ...process.argv.slice(2)],
    {
      cwd: storybookRoot,
      stdio: "inherit",
      windowsHide: true,
    },
  )
  result = await waitForExit(playwright)
} finally {
  if (storybook.exitCode === null) storybook.kill()
  await Promise.race([
    storybookExit.catch(() => 1),
    new Promise((resolveWait) => setTimeout(resolveWait, 5_000)),
  ])
}

process.exitCode = result
