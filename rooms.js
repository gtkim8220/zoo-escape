// 온라인 경주 방: 다른 꾸러미 없이 웹소켓을 직접 처리해요 (방은 메모리에만 있고 저장하지 않아요)
const crypto = require("crypto");
const DIFFS = ["easy", "normal", "hard", "hell"], MAPS = ["in", "out", "rin", "rout"], codeOk = c => typeof c === "string" && /^[\w-]{8,1400}$/.test(c), mapOf = m => (MAPS.includes(m.map) || m.map === "my" && codeOk(m.mc) ? m.map : "in"), // my: 직접 만든 맵 (mc 는 맵을 글자로 적은 것, 화면에서 다시 검사해요)
   MAXROOM = 300, MAXCONN = 1500, GRACE = 30000;
const rooms = new Map(), conns = new Set();
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>&"'`\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, n);
const keyOf = k => (/^([a-z0-9]{1,20}|~[\w-]{8,400})$/.test(k) ? k : "lion"), num = (v, a, b, d) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d);

function frame(op, buf) { const n = buf.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : Buffer.from([0x80 | op, 126, n >> 8, n & 255]); return Buffer.concat([h, buf]); }
class Conn {
  constructor(s) { this.s = s; this.b = Buffer.alloc(0); this.p = null; this.seen = Date.now(); this.n = 0; this.nt = Date.now(); conns.add(this); s.setNoDelay(true); s.on("data", d => this.data(d)); s.on("error", () => 0); s.on("end", () => s.destroy()); s.on("close", () => this.gone()); }
  send(o) { if (!this.dead && this.s.writable && this.s.writableLength < 262144) this.s.write(frame(1, Buffer.from(JSON.stringify(o)))); }
  close() { if (!this.s.destroyed) { try { this.s.end(frame(8, Buffer.alloc(0))); } catch { } setTimeout(() => this.s.destroy(), 500).unref(); } }
  gone() { if (this.dead) return; this.dead = 1; conns.delete(this); const p = this.p; if (p && p.c === this) { p.c = null; p.t = setTimeout(() => drop(p), p.st === "wait" ? 4000 : GRACE); p.t.unref(); sync(p.r); } }
  data(d) {
    this.b = this.b.length ? Buffer.concat([this.b, d]) : d; if (this.b.length > 8192) return this.s.destroy();
    while (this.b.length >= 2) {
      const b = this.b, op = b[0] & 15; let n = b[1] & 127, o = 2; if (!(b[1] & 128) || !(b[0] & 128) || n === 127) return this.s.destroy(); if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); o = 4; } if (n > 2048) return this.s.destroy(); if (b.length < o + 4 + n) return;
      const m = b.subarray(o, o + 4), q = Buffer.from(b.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) q[i] ^= m[i & 3]; this.b = b.subarray(o + 4 + n); this.seen = Date.now();
      if (op === 8) return this.close(); if (op === 9) { this.s.write(frame(10, q)); continue; } if (op !== 1) continue;
      if (Date.now() - this.nt > 1000) { this.nt = Date.now(); this.n = 0; } if (++this.n > 60) continue; let j; try { j = JSON.parse(q.toString()); } catch { continue; } if (j && typeof j === "object") { try { handle(this, j); } catch (e) { console.error(e); } }
    }
  }
}
const out = (r, o, not) => { for (const p of r.ps) if (p !== not && p.c) p.c.send(o); };
const busy = r => r.ps.some(p => p.st === "play");
const pub = r => ({ code: r.code, n: r.ps.length, max: r.max, diff: r.diff, map: r.map, mn: r.mn, host: r.ps[0] ? r.ps[0].name : "", key: r.ps[0] ? r.ps[0].key : "lion" });
const view = r => r.ps.map(p => ({ id: p.id, name: p.name, key: p.key, st: p.st, on: p.on, rank: p.rank, time: p.time, cg: p.cg, off: p.c ? 0 : 1 }));
function sync(r) { for (const p of r.ps) if (p.c) p.c.send({ t: "room", code: r.code, max: r.max, diff: r.diff, map: r.map, mn: r.mn, seed: r.seed, you: p.id, tok: p.tok, host: r.ps[0].id, busy: busy(r), ps: view(r) }); }
function drop(p) { const r = p.r; clearTimeout(p.t); const i = r.ps.indexOf(p); if (i < 0) return; r.ps.splice(i, 1); if (p.c) p.c.p = null; if (!r.ps.length) { clearTimeout(r.go); rooms.delete(r.code); return; } if (r.go) { clearTimeout(r.go); r.go = null; for (const q of r.ps) if (q.st === "play") q.st = "wait"; out(r, { t: "stop" }); } out(r, { t: "left", id: p.id, name: p.name }); sync(r); }
function start(r) { // 정한 사람 수만큼 모이면 5초 세고 모두 같이 출발해요
  if (r.go || r.ps.length !== r.max || r.ps.some(p => p.st !== "wait" || !p.c)) return; r.done = 0; for (const p of r.ps) { p.st = "play"; p.on = p.rank = p.time = p.cg = 0; } sync(r); r.t0 = Date.now() + 5000; out(r, { t: "go", ms: 5000, g: crypto.randomInt(1, 4294967296) }); r.go = setTimeout(() => { r.go = null; }, 5000); r.go.unref();
}
function add(c, r, m) { const p = { id: ++r.ids, name: clean(m.name, 10) || "손님" + r.ids, key: keyOf(m.key), st: "wait", on: 0, rank: 0, time: 0, cg: 0, c, r, tok: crypto.randomBytes(12).toString("hex") }; c.p = p; r.ps.push(p); sync(r); start(r); }
function handle(c, m) {
  let p = c.p; const r = p && p.r;
  if (m.t === "list") return c.send({ t: "rooms", l: [...rooms.values()].filter(r => r.ps.length < r.max && !busy(r) && r.open).slice(-30).reverse().map(pub) });
  if (m.t === "create" || m.t === "join") {
    if (p) { c.p = null; p.c = null; drop(p); }
    if (m.t === "create") { if (rooms.size >= MAXROOM) return c.send({ t: "err", m: "지금은 방이 너무 많아요. 조금 있다가 해 주세요" }); let code; do code = String(crypto.randomInt(1000, 10000)); while (rooms.has(code)); const q = { code, max: Math.round(num(m.max, 2, 8, 2)), diff: DIFFS.includes(m.diff) ? m.diff : "easy", map: mapOf(m), seed: Math.round(num(m.seed, 0, 1e6, 1)), open: m.open !== 0, ps: [], ids: 0, go: null, done: 0 }; if (q.map === "my") { q.mc = m.mc; q.mn = clean(m.mn, 12) || "내 맵"; } rooms.set(code, q); return add(c, q, m); }
    const q = rooms.get(String(m.code)); if (!q) return c.send({ t: "err", m: "그런 방이 없어요. 번호를 다시 확인해 주세요" }); if (busy(q)) return c.send({ t: "err", m: "벌써 시작한 방이에요" }); if (q.ps.length >= q.max) return c.send({ t: "err", m: "방이 꽉 찼어요" });
    if (Math.round(+m.seed) !== q.seed || mapOf(m) !== q.map || q.mc && q.mc !== m.mc) return c.send({ t: "seed", code: q.code, seed: q.seed, map: q.map, mc: q.mc }); return add(c, q, m);
  }
  if (m.t === "back") { const q = rooms.get(String(m.code)), o = q && q.ps.find(p => p.tok === m.tok); if (!o) return c.send({ t: "gone" }); clearTimeout(o.t); if (o.c && o.c !== c) { o.c.p = null; o.c.close(); } o.c = c; c.p = o; sync(q); start(q); return; }
  if (!p) return;
  if (m.t === "leave") { c.p = null; p.c = null; drop(p); return; }
  if (m.t === "key" && p.st === "wait") { p.key = keyOf(m.key); return sync(r); }
  if (m.t === "s" && p.st === "play" && Array.isArray(m.p) && m.p.length === 9 && m.p.every(Number.isFinite)) { const on = Math.round(num(m.p[8], 0, 5, 0)); p.on = Math.max(p.on, on); return out(r, { t: "p", id: p.id, p: m.p }, p); }
  if (m.t === "win" && p.st === "play" && !r.go && p.on >= 5 && Date.now() - r.t0 > 20000) { p.st = "fin"; p.rank = ++r.done; p.time = Math.round((Date.now() - r.t0) / 100) / 10; p.cg = Math.round(num(m.cg, 0, 999, 0)); out(r, { t: "fin", id: p.id, name: p.name, rank: p.rank, time: p.time }); return sync(r); }
  if (m.t === "again" && !r.go) { p.st = "wait"; p.on = 0; p.key = keyOf(m.key || p.key); sync(r); return start(r); }
}
setInterval(() => { const n = Date.now(); for (const c of conns) { if (n - c.seen > 50000) c.s.destroy(); else if (c.s.writable) c.s.write(frame(9, Buffer.alloc(0))); } }, 20000).unref();
// http 서버에 붙여요
exports.attach = server => server.on("upgrade", (q, s) => {
  const k = q.headers["sec-websocket-key"]; if (!k || (q.headers.upgrade || "").toLowerCase() !== "websocket" || !/\/ws(\?|$)/.test(q.url) || conns.size >= MAXCONN) return s.destroy();
  try { if (q.headers.origin && new URL(q.headers.origin).hostname !== new URL("http://" + (q.headers["x-forwarded-host"] || q.headers.host)).hostname) return s.destroy(); } catch { return s.destroy(); }
  s.setTimeout(0); s.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + crypto.createHash("sha1").update(k + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64") + "\r\n\r\n"); new Conn(s);
});
exports.stat = () => ({ rooms: rooms.size, conns: conns.size });
