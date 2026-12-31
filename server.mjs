// Server produksi mandiri: `node server.mjs` setelah `npm run build`.
// Menyajikan dist/client (statis) dan meneruskan sisanya ke handler SSR.
import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

const akar = path.dirname(fileURLToPath(import.meta.url));
const klien = path.join(akar, "dist", "client");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

const entri = ["server.js", "index.js"]
  .map((nama) => path.join(akar, "dist", "server", nama))
  .find((berkas) => existsSync(berkas));
if (!entri) {
  console.error("Entry SSR tidak ditemukan di dist/server/. Jalankan `npm run build` lalu cek `ls dist/server`.");
  process.exit(1);
}
const app = (await import(pathToFileURL(entri).href)).default;

const TIPE = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

// Samakan dengan src/lib/http-produksi.ts (file statis tidak lewat handler SSR).
const HEADER_KEAMANAN = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

async function sajikanStatis(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  let berkas;
  try {
    berkas = path.join(klien, decodeURIComponent(pathname));
  } catch {
    return false;
  }
  if (!berkas.startsWith(klien + path.sep) || berkas.includes("\0")) return false;
  const info = await stat(berkas).catch(() => null);
  if (!info?.isFile()) return false;
  res.writeHead(200, {
    ...HEADER_KEAMANAN,
    "content-type": TIPE[path.extname(berkas).toLowerCase()] ?? "application/octet-stream",
    "content-length": info.size,
    // Nama file di /assets mengandung hash. Lainnya (termasuk sw.js) selalu divalidasi ulang.
    "cache-control": pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
  });
  if (req.method === "HEAD") res.end();
  else await pipeline(createReadStream(berkas), res);
  return true;
}

async function sajikanSSR(req, res) {
  // Di belakang proxy, skema asli ada di X-Forwarded-Proto (dipakai pemeriksaan CSRF).
  const skema = String(req.headers["x-forwarded-proto"] ?? "http").split(",")[0].trim();
  const url = new URL(`${skema}://${req.headers.host ?? "localhost"}`);
  const [pathname, ...query] = (req.url ?? "/").split("?");
  url.pathname = pathname;
  url.search = query.join("?");

  const headers = new Headers();
  for (const [nama, nilai] of Object.entries(req.headers)) {
    if (nilai === undefined || nama.startsWith(":")) continue;
    for (const v of [nilai].flat()) headers.append(nama, v);
  }
  const batal = new AbortController();
  res.on("close", () => batal.abort());
  const adaBody = req.method !== "GET" && req.method !== "HEAD";
  const request = new Request(url, {
    method: req.method,
    headers,
    signal: batal.signal,
    ...(adaBody ? { body: Readable.toWeb(req), duplex: "half" } : {}),
  });

  const response = await app.fetch(request, process.env, {});
  res.statusCode = response.status;
  response.headers.forEach((nilai, nama) => {
    if (nama !== "set-cookie") res.setHeader(nama, nilai);
  });
  const cookie = response.headers.getSetCookie();
  if (cookie.length) res.setHeader("set-cookie", cookie);
  if (!response.body || req.method === "HEAD") return res.end();
  await pipeline(Readable.fromWeb(response.body), res);
}

const server = createServer(async (req, res) => {
  try {
    const pathname = (req.url ?? "/").split("?")[0];
    if (!(await sajikanStatis(req, res, pathname))) await sajikanSSR(req, res);
  } catch (error) {
    if (res.destroyed) return;
    console.error(error);
    if (!res.headersSent) res.writeHead(500, HEADER_KEAMANAN);
    res.end();
  }
});

server.listen(PORT, HOST, () => console.log(`GAKKO jalan di http://${HOST}:${PORT}`));

for (const sinyal of ["SIGINT", "SIGTERM"]) {
  process.on(sinyal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}
