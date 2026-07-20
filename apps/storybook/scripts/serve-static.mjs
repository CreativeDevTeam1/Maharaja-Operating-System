import { createReadStream, existsSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, normalize, resolve } from "node:path"

const root = resolve(process.argv[2] ?? "storybook-static")
const port = Number(process.argv[3] ?? process.env.PORT ?? 6006)

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
}

function resolveRequestPath(requestUrl = "/") {
  const pathname = decodeURIComponent(new URL(requestUrl, "http://localhost").pathname)
  const relativePath = normalize(pathname).replace(/^([/\\])+/, "")
  let filePath = join(root, relativePath)

  if (!filePath.startsWith(root)) return null
  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = join(filePath, "index.html")
  }
  if (!existsSync(filePath)) {
    filePath = join(root, "index.html")
  }
  return filePath
}

const server = createServer((request, response) => {
  const filePath = resolveRequestPath(request.url)
  if (!filePath || !existsSync(filePath)) {
    response.writeHead(404)
    response.end("Not found")
    return
  }

  response.writeHead(200, {
    "Cache-Control": "no-store",
    "Content-Type": contentTypes[extname(filePath)] ?? "application/octet-stream",
  })
  createReadStream(filePath).pipe(response)
})

server.listen(port, "127.0.0.1", () => {
  console.info(`Storybook static server listening on http://127.0.0.1:${port}`)
})

function shutdown() {
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 2_000).unref()
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)
