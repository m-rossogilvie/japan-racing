import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, "public");

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const PAGES = {
  "/": "home",
  "/races": "races",
  "/season": "season",
  "/drivers": "drivers",
  "/drivers/profile": "drivers",
  "/about": "about",
  "/media": "media",
  "/races/weekend": "races",
};

const RACES = new Set([
  "2026-mec120-rd1-suzuka",
  "2026-mec120-rd2-motegi",
  "2026-mec120-rd3-okayama",
  "2026-mec120-rd4-fuji",
]);

export function createServer() {
  return http.createServer((req, res) => {
    try {
      handle(req, res);
    } catch (error) {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      res.end("The sheet failed to render.");
      console.error(error);
    }
  });
}

function handle(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  const pathname = decodeURIComponent(url.pathname).replace(/\/+$/, "") || "/";
  if (pathname === "/health") return send(req, res, 200, "text/plain; charset=utf-8", "ok");

  const { lang, path: bare } = stripLang(pathname);
  if (serveStatic(bare, req, res) || serveStatic(pathname, req, res)) return;

  const dashboard = bare.match(/^\/races\/([^/]+)\/dashboard$/);
  if (dashboard && RACES.has(dashboard[1])) {
    const html = renderPage({
      page: "dash",
      lang,
      race: dashboard[1],
      class: url.searchParams.get("class") || "",
      group: url.searchParams.get("group") || "ama",
      car: url.searchParams.get("car") || "",
    });
    return sendHtml(req, res, html, 200, lang);
  }
  if (bare === "/races/weekend/dashboard") {
    res.writeHead(302, { location: "/races/2026-mec120-rd4-fuji/dashboard" });
    return res.end();
  }

  const name = PAGES[bare];
  const status = name ? 200 : 404;
  const html = renderPage({ page: name || "missing", lang, path: bare });
  return sendHtml(req, res, html, status, lang);
}

function renderPage(payload) {
  const result = spawnSync("python3", [path.join(root, "lib/design/render.py"), JSON.stringify(payload)], {
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.status !== 0) {
    console.error(result.stderr);
    throw new Error(result.stderr || "render failed");
  }
  return result.stdout;
}

function stripLang(pathname) {
  if (pathname === "/ja" || pathname.startsWith("/ja/")) {
    const bare = pathname === "/ja" ? "/" : pathname.slice(3) || "/";
    return { lang: "ja", path: bare };
  }
  return { lang: "en", path: pathname };
}

function header(req, name) {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value || "";
}

function sendHtml(req, res, html, status, lang) {
  write(req, res, status, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-cache",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "content-language": lang,
    "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; script-src 'self'; base-uri 'none'; form-action 'none'",
  }, html);
}

function send(req, res, status, type, body, cacheControl = "no-cache") {
  write(req, res, status, {
    "content-type": type,
    "cache-control": cacheControl,
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  }, body);
}

function write(req, res, status, headers, body) {
  const payload = gzipBody(req, headers, body);
  res.writeHead(status, payload.headers);
  res.end(payload.body);
}

function gzipBody(req, headers, body) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  const type = String(headers["content-type"] || "");
  const accept = String(header(req, "accept-encoding") || "");
  const compressible = /text\/|javascript|json|svg|\+xml/.test(type);
  if (buf.length < 256 || !compressible || !/\bgzip\b/.test(accept)) return { headers, body: buf };
  return {
    headers: { ...headers, "content-encoding": "gzip", vary: "Accept-Encoding" },
    body: zlib.gzipSync(buf, { level: 6 }),
  };
}

function serveStatic(pathname, req, res) {
  if (pathname.includes("\0")) return false;
  const rel = pathname.replace(/^\/+/, "");
  const file = path.resolve(publicDir, rel);
  if (!file.startsWith(publicDir + path.sep) && file !== publicDir) return false;
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return false;
  const ext = path.extname(file).toLowerCase();
  const type = TYPES[ext] || "application/octet-stream";
  const body = fs.readFileSync(file);
  const cache = ext === ".woff2" ? "public, max-age=31536000, immutable" : "public, max-age=86400";
  write(req, res, 200, {
    "content-type": type,
    "cache-control": cache,
    "x-content-type-options": "nosniff",
  }, body);
  return true;
}

export function start(port = Number(process.env.PORT) || 8080) {
  const server = createServer();
  return new Promise((resolve) => {
    server.listen(port, "0.0.0.0", () => resolve(server));
  });
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const port = Number(process.env.PORT) || 8080;
  start(port).then((server) => {
    const address = server.address();
    console.log(`Shinkō1 shell listening on ${address.port}`);
  });
}
