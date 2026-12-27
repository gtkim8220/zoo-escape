// 한밤의 동물원 탈출 서버: 게임 페이지(public/)를 내보내고 /healthz 로 상태를 알려 줍니다.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 8080;
const PUBLIC = path.join(__dirname, "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".webp": "image/webp", ".webmanifest": "application/manifest+json" };

const server = http.createServer((req, res) => {
  let url; // 이상한 주소(예: "//")가 와도 서버가 꺼지지 않게 해요
  try { url = new URL(req.url, "http://x"); } catch { res.writeHead(400); return res.end(); }
  if (url.pathname === "/healthz") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("ok"); }
  let file;
  try { file = path.normalize(path.join(PUBLIC, decodeURIComponent(url.pathname))); } catch { res.writeHead(400); return res.end(); }
  if (file.includes("\0")) { res.writeHead(400); return res.end(); }
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  if (url.pathname.endsWith("/")) file = path.join(file, "index.html");
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { "content-type": "text/plain" }); return res.end("not found"); }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    res.end(buf);
  });
});

require("./rooms").attach(server);
server.listen(PORT, () => console.log(`한밤의 동물원 탈출 서버: http://localhost:${PORT}`));
