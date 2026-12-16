import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";

const mimeType = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};
export const securityHeaders = Object.freeze({
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
});
function setHeaders(response, status, extraHeaders = {}) {
  response.writeHead(status, { ...securityHeaders, ...extraHeaders });
}
function inside(root, candidate) {
  const relative = path.relative(root, candidate);
  return (
    relative !== ".." &&
    !relative.startsWith(".." + path.sep) &&
    !path.isAbsolute(relative)
  );
}
export function resolveFilePath(rootDir, requestUrl = "/") {
  if (typeof requestUrl !== "string" || requestUrl.includes("\0")) return null;
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(requestUrl.split("?")[0].split("#")[0]);
  } catch {
    return null;
  }
  if (decodedPath.includes("\0") || decodedPath.includes("\\")) return null;
  const normalizedPath =
    decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
  const safePath = path.normalize(normalizedPath);
  const absoluteRoot = path.resolve(rootDir);
  const absolutePath = path.resolve(absoluteRoot, safePath);
  if (
    safePath.startsWith("..") ||
    /^[a-zA-Z]:/.test(safePath) ||
    path.isAbsolute(safePath) ||
    !inside(absoluteRoot, absolutePath)
  )
    return null;
  return absolutePath;
}
function respond(response, status, message, headers = {}) {
  setHeaders(response, status, {
    "Content-Type": "text/plain; charset=utf-8",
    ...headers,
  });
  response.end(message);
}
export function createStaticServer(rootDir) {
  const root = path.resolve(rootDir);
  return http.createServer(async (request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      respond(response, 405, "Method Not Allowed", { Allow: "GET, HEAD" });
      return;
    }
    const filePath = resolveFilePath(root, request.url || "/");
    if (!filePath) {
      respond(response, 403, "Forbidden");
      return;
    }
    let handle;
    try {
      const [realRoot, realFile] = await Promise.all([
        fs.promises.realpath(root),
        fs.promises.realpath(filePath),
      ]);
      if (!inside(realRoot, realFile)) {
        respond(response, 403, "Forbidden");
        return;
      }
      // The preview directory is an owner-controlled build output. Refuse non-files
      // before opening; realpath containment also rejects symlinks escaping the root.
      if (!(await fs.promises.stat(realFile)).isFile()) {
        respond(response, 404, "Not Found");
        return;
      }
      handle = await fs.promises.open(
        realFile,
        fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0),
      );
      if (!(await handle.stat()).isFile()) {
        await handle.close();
        respond(response, 404, "Not Found");
        return;
      }
      const ext = path.extname(realFile).toLowerCase();
      setHeaders(response, 200, {
        "Content-Type": mimeType[ext] || "application/octet-stream",
        "Cache-Control": "no-cache",
      });
      if (request.method === "HEAD") {
        await handle.close();
        response.end();
        return;
      }
      const stream = handle.createReadStream();
      handle = undefined;
      stream.on("error", () => response.destroy());
      response.on("close", () => stream.destroy());
      stream.pipe(response);
    } catch {
      if (handle) await handle.close().catch(() => {});
      if (!response.headersSent) respond(response, 404, "Not Found");
      else response.destroy();
    }
  });
}
export function startServerFromCli(
  argv = process.argv,
  env = process.env,
  logger = console.log,
) {
  const rootDir = path.resolve(process.cwd(), argv[2] || "dist");
  const port = Number(env.PORT || 8080);
  const server = createStaticServer(rootDir);
  server.listen(port, "127.0.0.1", () =>
    logger(`Serving ${rootDir} at http://127.0.0.1:${server.address().port}`),
  );
  return server;
}
/* node:coverage ignore next 3 */
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  startServerFromCli();
}
