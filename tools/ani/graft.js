// 접붙이기: 다른 동물의 머리·목·꼬리·다리를 떼어 옮기고, 돌리고, 키워서 붙여요
const { Ani, mix, ss, vn } = require('./core');
const HEAD = new Set(['n1', 'n2', 'head', 'jaw', 'eL', 'eR']), bonesOf = p => Array.isArray(p.b) ? p.b.map(q => q[1]) : p.b ? [p.b] : [];
// o: from 기준점, to 옮길 곳, s 크기, yaw 옆으로, pit 위아래로 돌리기
function xf(o = {}) {
  const s = o.s || 1, a = o.yaw || 0, b = o.pit || 0, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), f = o.from || [0, 0, 0], t = o.to || f, fz = f[2] || 0, tz = t[2] || 0;
  const dir = v => { const x = v[0] * cb - v[1] * sb, y = v[0] * sb + v[1] * cb; return [x * ca + v[2] * sa, y, -x * sa + v[2] * ca]; }, idir = v => { const x = v[0] * ca - v[2] * sa, z = v[0] * sa + v[2] * ca; return [x * cb + v[1] * sb, -x * sb + v[1] * cb, z]; };
  return { s, a, b, dir, idir, pos: p => { const d = dir([(p[0] - f[0]) * s, (p[1] - f[1]) * s, ((p[2] || 0) - fz) * s]); return [d[0] + t[0], d[1] + t[1], d[2] + tz]; }, inv: p => { const d = idir([p[0] - t[0], p[1] - t[1], p[2] - tz]); return [d[0] / s + f[0], d[1] / s + f[1], d[2] / s + fz]; } };
}
// 색은 원래 동물의 자리에서 읽어 와요. tint 로 다시 칠할 수 있어요
function moveP(p, X, B, nm, o) {
  const q = { ...p, k: p.k * X.s, bs: [...X.pos(p.bs), p.bs[3] * X.s] }, c0 = p.c, hx = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c; if (p.sw) q.sw = p.sw * X.s;
  if (p.ty === 1) { q.c0 = X.pos(p.c0); q.r = p.r.map(v => v * X.s); q.M = p.M.slice(); for (let j = 0; j < 3; j++) { const d = X.dir([p.M[j], p.M[3 + j], p.M[6 + j]]); q.M[j] = d[0]; q.M[3 + j] = d[1]; q.M[6 + j] = d[2]; } }
  else { const pt = a => { const r = [...X.pos(a), a[3] * X.s, a[4] * X.s]; r.t = a.t; return r; }; q.S = p.S.map(s => ({ a: pt(s.a), b: pt(s.b), l: s.l * X.s, L: s.L * X.s, mr: s.mr * X.s, T: X.dir(s.T), N: X.dir(s.N), B: X.dir(s.B) })); q.L = p.L * X.s; }
  if (!p.sub_) { q.m = o.m ?? p.m ?? (c0 === undefined ? 1 : 0); q.f = o.f !== undefined ? o.f : (p.f ?? B.fur ?? 1) * (o.fk || 1); q.c = (x, y, z, N, t) => { const e = X.inv([x, y, z]), n = X.idir(N); let c = c0 === undefined ? B.base(e[0], e[1], e[2], n, p, t) : typeof c0 === 'function' ? c0(e[0], e[1], e[2], n, t) : hx(c0); if (B.paint) { const r = B.paint(e[0], e[1], e[2], n, c, 1, 1); if (r && r.c) c = r.c; } return o.tint ? o.tint(c, x, y, z, N, e) : c; }; }
  q.b = !nm ? undefined : Array.isArray(p.b) ? p.b.map(([t, b]) => [t, nm(b)]) : p.b ? nm(p.b) : undefined; return q;
}
const drop = (A, test) => { A.P = A.P.filter(p => !test(p, bonesOf(p))); return A; };
const isHead = (p, b) => b.some(q => HEAD.has(q));
// 머리와 목을 통째로 떼기
function behead(A) { drop(A, isHead); A.P = A.P.filter(p => !p.sub_ || !A.eyes.some(e => { const c = p.bs; return Math.hypot(c[0] - e.x, c[1] - e.y, Math.abs(c[2]) - e.z) < e.r * 5; })); A.eyes = []; for (const k of ['ein', 'whisk', 'mane', 'trunk']) delete A.meta[k]; return A; }
// B 의 부분을 A 에 붙이기. suf 가 있으면 새 뼈(여러 머리·여러 꼬리), 없으면 원래 머리를 갈아 끼워요
function graft(A, B, o) {
  const X = xf(o), S = o.bones || HEAD, suf = o.suf || '', map = o.map || {}, sea = !!o.sea, nm = b => map[b] ?? (S.has(b) ? b + suf : b), hb = B.bones.find(b => b.n === 'head');
  // 빼기 모양(콧구멍·눈구멍)은 뼈가 없을 수도 있어서 자리로 골라요
  const L = B.P.filter(p => { const b = bonesOf(p); if (o.pick) return o.pick(p, b); if (b.length) return b.some(q => S.has(q)) && !(S.has('head') && b.includes('root')); if (!p.sub_) return false; const c = p.bs; return S.has('head') && hb && Math.hypot(c[0] - hb.x, c[1] - hb.y) < (o.near || 14); });
  for (const p of L) A.P.push(moveP(p, X, B, sea ? null : nm, o));
  if (!sea) for (const b of B.bones) if (S.has(b.n)) { const q = X.pos([b.x, b.y, b.z || 0]), n = nm(b.n), e = A.bones.find(v => v.n === n); if (e) { e.x = q[0]; e.y = q[1]; e.z = q[2]; } else { const pn = o.parent && !S.has(B.bones[b.p] && B.bones[b.p].n) ? o.parent : nm(B.bones[b.p].n); A.bone(n, pn, ...q); } }
  if (S.has('head') && !o.noeye) for (const e of B.eyes) { if (!X.a && !(o.to && o.to[2])) { const q = X.pos([e.x, e.y, e.z]); A.eyes.push({ ...e, x: q[0], y: q[1], z: q[2], r: e.r * X.s, b: 'head' + suf }); } else for (const s of [1, -1]) { const q = X.pos([e.x, e.y, s * (e.z + e.r * .22)]); A.eyes.push({ ...e, x: q[0], y: q[1], z: q[2], r: e.r * X.s, b: 'head' + suf, one: 1, yaw: s * e.yaw - X.a }); } }
  if (suf && S.has('head')) (A.meta.xh = A.meta.xh || []).push(suf); if (suf && S.has('t0')) (A.meta.xt = A.meta.xt || []).push(suf);
  return A;
}
module.exports = { graft, behead, drop, bonesOf, isHead, HEAD, xf };
