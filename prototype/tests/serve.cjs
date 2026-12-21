/* Tiny static server for the prototype tests. Serves ../ (the prototype folder) on the given port,
 * gzip-compressed like a normal static host. The tests/ folder itself is not served. */
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
function serve(port = 8090) {
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const file = path.join(ROOT, p === "/" ? "index.html" : p);
    if (!file.startsWith(ROOT) || file.includes(`${path.sep}tests${path.sep}`)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, buf) => { if (err) { res.writeHead(404); res.end("not found"); return; } const type = TYPES[path.extname(file)] || "application/octet-stream", gz = /text|json|svg/.test(type) && /\bgzip\b/.test(req.headers["accept-encoding"] || "");
      res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store", ...(gz ? { "Content-Encoding": "gzip", Vary: "Accept-Encoding" } : {}) }); res.end(gz ? zlib.gzipSync(buf) : buf); });
  });
  return new Promise((ok) => srv.listen(port, "127.0.0.1", () => ok(srv)));
}
module.exports = { serve };
if (require.main === module) serve(+process.argv[2] || 8090).then(() => console.log("serving prototype on http://localhost:" + (+process.argv[2] || 8090)));
