import { spawn } from "node:child_process"
import { resolve } from "node:path"

const port = Number(process.env.STORYBOOK_TEST_PORT ?? 6015)
const origin = `http://127.0.0.1:${port}`
const server = spawn(
  process.execPath,
  ["scripts/serve-static.mjs", "storybook-static", String(port)],
  { cwd: process.cwd(), stdio: "inherit" },
)

async function waitForStorybook() {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${origin}/index.json`)
      if (response.ok) return
    } catch {
      // The static server is still starting.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 250))
  }
  throw new Error(`Storybook did not become ready at ${origin}`)
}

function stopServer() {
  if (!server.killed) server.kill("SIGTERM")
}

process.on("SIGINT", () => {
  stopServer()
  process.exit(130)
})
process.on("SIGTERM", () => {
  stopServer()
  process.exit(143)
})

try {
  await waitForStorybook()
  const runner = spawn(
    process.execPath,
    [
      resolve("../../node_modules/@storybook/test-runner/dist/test-storybook.js"),
      "--url",
      origin,
    ],
    { cwd: process.cwd(), stdio: "inherit" },
  )
  const exitCode = await new Promise((resolveExit) => {
    runner.on("exit", (code) => resolveExit(code ?? 1))
  })
  process.exitCode = exitCode
} finally {
  stopServer()
}
