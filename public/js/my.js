// 내 맵: 저장 형식, 놓는 규칙, 검사, 그림 (게임과 맵 만들기 화면이 같이 써요)
const MYL = {
  SZ: [[58, 42, '작게'], [74, 52, '보통'], [94, 66, '크게']], RW: 14, RH: 11, MAXR: 20, MAXO: 150, LONG: 1400,
  RK: ['savanna', 'jungle', 'forest', 'polar', 'desert', 'mountain', 'wetland', 'farm', 'sea', 'aviary', 'mach', 'pub', 'bugf', 'bugd', 'bugw', 'bugn'], RI: ['🦁', '🐯', '🐻', '🐧', '🐫', '🐐', '🐊', '🐷', '🐬', '🦜', '⚡', '🍔', '🦋', '🦂', '🦀', '🕷️'], RC: ['#b89a4a', '#3f8a45', '#4d7a3c', '#9cc6dc', '#d0a860', '#8c8678', '#4f8272', '#93b050', '#3478ac', '#6a9c8c', '#7a6426', '#a05a44', '#8aa83a', '#c08a4a', '#4a8a9a', '#5a4a7a'],
  TK: [['잔디', '#3c5f3c'], ['길', '#a3987e'], ['돌담', '#8a5a48'], ['연못', '#2f74a8'], ['꽃밭', '#4f7a3f'], ['울타리', '#c79a5a']], // 땅 종류
  OK: [['참나무', '🌳', 1, 1], ['소나무', '🌲', 1, 1], ['자작나무', '🌿', 1, 1], ['야자나무', '🌴', 1, 1], ['큰 화단', '🪴', 3, 3, 1], ['긴 화단', '🌱', 2, 1, 1], ['상자', '📦', 1, 1, 1], ['의자', '🪑', 1, 1], ['자판기', '🥤', 1, 1], ['쓰레기통', '🗑️', 1, 1], ['가로등', '💡', 1, 1]], // 이름, 그림, 가로, 세로, 숨을 수 있나
  blank(sz = 1) { const [W, D] = this.SZ[sz]; return { sz, W, D, out: 1, rand: 0, name: '내 맵', rooms: [], obs: [], t: new Uint8Array(W * D) }; },
  solid: v => v === 2 || v === 3 || v === 5,
  // ---------- 글자로 바꾸기 ----------
  enc(M) {
    const o = [1, M.sz | M.out << 2 | M.rand << 3], n = new TextEncoder().encode(M.name); o.push(n.length, ...n, M.rooms.length); for (const r of M.rooms) o.push(r.k | r.r << 4, r.x, r.z); o.push(M.obs.length); for (const b of M.obs) o.push(b.k | b.r << 4, b.x, b.z);
    const { W, D, t } = M; let s = -1, n0 = 0; const put = () => { while (n0 > 0) { if (n0 < 32) { o.push(s << 5 | n0 - 1); n0 = 0; } else { const q = Math.min(287, n0); o.push(s << 5 | 31, q - 32); n0 -= q; } } }; for (let i = 0; i < W * D; i++) { const up = i < W ? 0 : t[i - W], v = t[i] === up ? 0 : t[i] + 1; if (v !== s) { put(); s = v; } n0++; } put();
    let b = ''; for (const v of o) b += String.fromCharCode(v); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  // 남이 만든 글자일 수도 있으니 규칙에 맞는지 모두 확인하고, 틀리면 null
  dec(c) {
    try {
      if (typeof c !== 'string' || !/^[\w-]{8,9000}$/.test(c)) return null; const b = atob(c.replace(/-/g, '+').replace(/_/g, '/')); let p = 0; const g = () => { if (p >= b.length) throw 0; return b.charCodeAt(p++); }; if (g() !== 1) return null; const fl = g(); if (fl > 15 || (fl & 3) > 2) return null; const M = this.blank(fl & 3); M.out = fl >> 2 & 1; M.rand = fl >> 3 & 1;
      const nl = g(), nb = new Uint8Array(nl); for (let i = 0; i < nl; i++) nb[i] = g(); M.name = this.nm(new TextDecoder().decode(nb)); const R = g(), rs = []; if (R > this.MAXR) return null; for (let i = 0; i < R; i++) { const v = g(); rs.push({ k: v & 15, r: v >> 4, x: g(), z: g() }); } const O = g(), os = []; if (O > this.MAXO) return null; for (let i = 0; i < O; i++) { const v = g(); os.push({ k: v & 15, r: v >> 4, x: g(), z: g() }); }
      const { W, D, t } = M; let i = 0; while (i < W * D) { const v = g(), s = v >> 5; let n = (v & 31) + 1; if (n === 32) n += g(); if (s > 6 || i + n > W * D) return null; while (n--) { t[i] = s ? s - 1 : i < W ? 0 : t[i - W]; i++; } }
      for (const r of rs) { if (r.k > 15 || r.r > 1 || this.noRoom(M, r)) return null; M.rooms.push(r); } for (const q of os) { if (q.k > 10 || q.r > 3 || this.noOb(M, q)) return null; M.obs.push(q); } this.tidy(M); return M;
    } catch (e) { return null; }
  },
  nm: s => String(s).replace(/[\u0000-\u001f\u007f<>&"'`\\\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufffd]/g, '').trim().slice(0, 12) || '내 맵',
  // ---------- 놓는 규칙 ----------
  body(r) { return [r.x, r.z, r.x + 13, r.z + 10]; }, front(r) { return r.r ? [r.x, r.z - 3, r.x + 13, r.z - 1] : [r.x, r.z + 11, r.x + 13, r.z + 13]; }, gate(M) { return [M.W / 2 - 3, M.D - 9, M.W / 2 + 3, M.D - 2]; }, core(M) { return [M.W / 2 - 3, M.D / 2 - 3, M.W / 2 + 2, M.D / 2 + 2]; },
  size(b) { const [, , w, h] = this.OK[b.k]; return b.r & 1 ? [h, w] : [w, h]; }, obox(b) { const [w, h] = this.size(b); return [b.x, b.z, b.x + w - 1, b.z + h - 1]; },
  hit: (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3], ins(M, a) { return a[0] >= 1 && a[1] >= 1 && a[2] <= M.W - 2 && a[3] <= M.D - 2; },
  // 못 놓는 까닭 (놓을 수 있으면 '')
  noRoom(M, r, me) {
    const b = this.body(r), f = this.front(r), w = [b[0] - 1, b[1], b[2] + 1, b[3]]; if (!this.ins(M, b)) return '맵 밖으로 나가요'; if (!this.ins(M, f)) return '방 앞에 빈자리 3칸이 필요해요. 돌리기를 해 보세요'; if (this.hit(b, this.gate(M))) return '정문 앞은 비워 두어야 해요'; if (this.hit(b, this.core(M)) || this.hit(f, this.core(M))) return '가운데 큰 나무와 겹쳐요';
    for (const q of M.rooms) if (q !== me) { const B = this.body(q); if (this.hit(w, B)) return this.hit(b, B) ? '다른 방과 겹쳐요' : '옆방과 1칸 떨어뜨려 주세요'; if (this.hit(b, this.front(q))) return '다른 방의 앞을 막아요'; if (this.hit(f, B)) return '방 앞이 막혀요. 돌리기를 해 보세요'; }
    for (const o of M.obs) { const B = this.obox(o); if (this.hit(b, B) || this.hit(f, B)) return '물건을 먼저 치워 주세요'; } if (r.k === 10 && M.rooms.filter(q => q !== me && q.k === 10).length >= 5) return '발전기 방은 5개까지예요'; if (!me && M.rooms.length >= this.MAXR) return `방은 ${this.MAXR}개까지예요`; return '';
  },
  noOb(M, o, me) {
    const b = this.obox(o); if (!this.ins(M, b)) return '맵 밖으로 나가요'; if (this.hit(b, this.gate(M))) return '정문 앞은 비워 두어야 해요'; if (this.hit(b, this.core(M))) return '가운데 큰 나무와 겹쳐요'; for (const q of M.rooms) { if (this.hit(b, this.body(q))) return '방과 겹쳐요'; if (this.hit(b, this.front(q))) return '방 앞은 비워 두어야 해요'; } for (const q of M.obs) if (q !== me && this.hit(b, this.obox(q))) return '다른 물건과 겹쳐요';
    for (let z = b[1]; z <= b[3]; z++) for (let x = b[0]; x <= b[2]; x++) if (this.solid(M.t[x + z * M.W])) return '담·연못·울타리 위에는 못 놓아요'; if (!me && M.obs.length >= this.MAXO) return `물건은 ${this.MAXO}개까지예요`; return '';
  },
  // 막는 땅(담·연못·울타리)을 칠할 수 없는 칸: 1 방, 2 비워 둘 곳, 3 물건
  keep(M) { const { W, D } = M, K = new Uint8Array(W * D), f = (b, v) => { for (let z = Math.max(0, b[1]); z <= Math.min(D - 1, b[3]); z++) for (let x = Math.max(0, b[0]); x <= Math.min(W - 1, b[2]); x++) K[x + z * W] = v; }; f(this.gate(M), 2); f(this.core(M), 2); for (const r of M.rooms) f(this.front(r), 2); for (const o of M.obs) f(this.obox(o), 3); for (const r of M.rooms) f(this.body(r), 1); return K; },
  tidy(M) { const K = this.keep(M), { W, D, t } = M; for (let i = 0; i < W * D; i++) { const x = i % W, z = i / W | 0; if (K[i] === 1 || K[i] && this.solid(t[i]) || !x || !z || x === W - 1 || z === D - 1) t[i] = 0; } return M; },
  // 방 앞 가로등 자리 (저절로 생겨요)
  lamps(M) { const L = [], S = new Set(), g = this.gate(M); for (const r of M.rooms) [r.x, r.x + 13].forEach((x, i) => { const z = r.r ? r.z - 1 : r.z + 11, k = x + z * M.W; if (S.has(k) || this.hit([x, z, x, z], g)) return; S.add(k); L.push([x, z, i]); }); return L; },
  // 정문에서 걸어서 갈 수 있는 칸
  reach(M) {
    const { W, D, t } = M, B = new Uint8Array(W * D), f = b => { for (let z = b[1]; z <= b[3]; z++) for (let x = b[0]; x <= b[2]; x++) B[x + z * W] = 1; }; for (let i = 0; i < W * D; i++) { const x = i % W, z = i / W | 0; if (this.solid(t[i]) || !x || !z || x === W - 1 || z === D - 1) B[i] = 1; } for (const r of M.rooms) f(this.body(r)); for (const o of M.obs) f(this.obox(o)); for (const [x, z] of this.lamps(M)) B[x + z * W] = 1; f([W / 2 - 2, D / 2 - 2, W / 2 + 1, D / 2 + 1]);
    const V = new Uint8Array(W * D), q = [W / 2 + (D - 2) * W]; V[q[0]] = 1; while (q.length) { const c = q.pop(); for (const n of [c + 1, c - 1, c + W, c - W]) if (n >= 0 && n < W * D && !B[n] && !V[n]) { V[n] = 1; q.push(n); } } return V;
  },
  // 놀 수 있는 맵인가요?
  check(M) {
    const V = this.reach(M), g = M.rooms.filter(r => r.k === 10).length, e = M.rooms.filter(r => r.k < 10 || r.k > 11).length, cut = M.rooms.filter(r => !V[r.x + 6 + (r.r ? r.z - 2 : r.z + 12) * M.W]), h = M.obs.filter(o => this.OK[o.k][4]).length;
    const L = [{ ok: g === 5, t: `⚡ 발전기 방 ${g}/5` }, { ok: e > 0, t: `🐾 사육장 ${e ? e + '개' : '1개 이상 필요'}` }, { ok: !cut.length, t: cut.length ? `🚧 정문에서 못 가는 방 ${cut.length}개` : '🚪 길이 모두 이어짐' }]; return { ok: L.every(q => q.ok), L, cut, V, tip: h < 4 ? '화단이나 상자를 놓으면 숨을 수 있어요' : '' };
  },
  // 곤충관: 벌레 방 14개와 발전기 방 5개 (언제나 같은 모양)
  // ---------- 저절로 만들기 ----------
  auto(sz, R = Math.random) {
    const mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
    for (let n = 0; n < 30; n++) {
      const M = this.blank(sz), { W, D, t } = M, X = [[1, 43], [1, 18, 42, 59], [1, 17, 63, 79]][sz], Z = [[1, 0], [15, 1], [26, 0], [40, 1], [51, 0]].filter(q => q[0] + 10 + (q[1] ? 0 : 3) <= D - 2), S = []; for (const x of X) for (const [z, r] of Z) S.push({ x, z, r }); if (sz !== 1) S.push({ x: W / 2 - 7, z: 1, r: 0 }); mix(S); const N = Math.min(S.length, [7, 13, 17][sz] + Math.floor(R() * 3)), bio = mix([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), K = [10, 10, 10, 10, 10, ...(N > 8 ? [11] : [])]; for (let i = 0; K.length < N; i++) K.push(bio[i % 10]);
      K.forEach((k, i) => { const r = { k, ...S[i] }; if (!this.noRoom(M, r)) M.rooms.push(r); }); const p = (x0, z0, x1, z1) => { for (let z = Math.max(1, z0); z <= Math.min(D - 2, z1); z++) for (let x = Math.max(1, x0); x <= Math.min(W - 2, x1); x++) t[x + z * W] = 1; }; p(W / 2 - 4, 1, W / 2 + 3, D - 2); for (const r of M.rooms) { const f = this.front(r); p(1, f[1], W - 2, f[3]); } this.tidy(M);
      // 빈 땅에 연못과 꽃밭, 그다음 물건
      for (let i = 0; i < 5 + sz * 3; i++) { const cx = 2 + R() * (W - 4), cz = 2 + R() * (D - 4), a = 1.6 + R() * 2.6, v = R() < .5 ? 3 : 4, Q = this.keep(M); for (let z = 1; z < D - 1; z++) for (let x = 1; x < W - 1; x++) if (Math.hypot(x - cx, (z - cz) * 1.2) < a && !Q[x + z * W] && !t[x + z * W]) t[x + z * W] = v; }
      const w = [5, 5, 5, 6, 6, 4, 0, 1, 2, 3, 7, 8, 9, 10, 0, 1]; for (let i = 0, c = 0; i < 900 && c < 34 + sz * 26; i++) { const o = { k: w[Math.floor(R() * w.length)], r: Math.floor(R() * 4), x: 1 + Math.floor(R() * (W - 2)), z: 1 + Math.floor(R() * (D - 2)) }; if (t[o.x + o.z * W] === 1 && R() < .6 || this.noOb(M, o)) continue; M.obs.push(o); c++; }
      M.name = '깜짝 동물원'; if (this.check(M).ok) return M;
    } return this.blank(sz);
  },
  // ---------- 위에서 본 그림 ----------
  draw(M, x, s, o = {}) {
    const { W, D, t } = M; x.fillStyle = '#5a4a40'; x.fillRect(0, 0, W * s, D * s); for (let z = 1; z < D - 1; z++) for (let i = 1; i < W - 1;) { const v = t[i + z * W]; let e = i + 1; while (e < W - 1 && t[e + z * W] === v) e++; x.fillStyle = v || M.out ? this.TK[v][1] : '#56656d'; x.fillRect(i * s, z * s, (e - i) * s + .6, s + .6); i = e; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; if (s > 5) for (let z = 1; z < D - 1; z++) for (let i = 1; i < W - 1; i++) { const v = t[i + z * W]; if (v === 4) { x.fillStyle = ['#ff8ab0', '#ffe06a', '#ffffff'][(i * 7 + z * 3) % 3]; x.beginPath(); x.arc((i + .35) * s, (z + .4) * s, s * .13, 0, 7); x.arc((i + .7) * s, (z + .7) * s, s * .11, 0, 7); x.fill(); } else if (v === 5) { x.strokeStyle = '#6a4a20'; x.lineWidth = Math.max(1, s * .12); x.strokeRect((i + .25) * s, (z + .25) * s, s * .5, s * .5); } }
    const gx = W / 2 - 1; x.fillStyle = '#4aa0ff'; x.fillRect(gx * s, (D - 1) * s, 3 * s, s); x.fillStyle = '#2f6a34'; x.beginPath(); x.arc(W / 2 * s, D / 2 * s, 1.9 * s, 0, 7); x.fill(); x.font = 2.6 * s + 'px system-ui'; x.fillText('🌳', W / 2 * s, D / 2 * s);
    for (const r of M.rooms) { const [a, b] = this.body(r), w = 14 * s, h = 11 * s; if (o.hide === r) continue; this.room(x, r, a * s, b * s, s, o); }
    for (const b of M.obs) if (o.hide !== b) this.ob(x, b, s); if (o.lamp !== 0) for (const [a, b] of this.lamps(M)) { x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc((a + .5) * s, (b + .5) * s, s * .26, 0, 7); x.fill(); }
    if (s > 5) { x.font = 'bold ' + s * 1.1 + 'px system-ui'; x.fillStyle = '#fff'; x.fillText('🚪 정문', (W / 2 + .5) * s, (D - 1.9) * s); }
  },
  room(x, r, X, Y, s, o = {}) { const w = 14 * s, h = 11 * s; x.fillStyle = '#2a2622'; x.fillRect(X, Y, w, h); x.fillStyle = this.RC[r.k]; x.fillRect(X + s * .7, Y + s * .7, w - s * 1.4, h - s * 1.4); const fy = r.r ? Y : Y + h - s * .8; x.fillStyle = r.k < 10 ? '#8fe0e0' : '#ffe08a'; r.k < 10 ? x.fillRect(X + s, fy, s * 9.8, s * .8) : x.fillRect(X + s * 5, fy, s * 4, s * .8); if (r.k < 10) { x.fillStyle = '#e8b42a'; x.fillRect(X + s * 11, fy, s * 2, s * .8); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = s * 4 + 'px system-ui'; x.fillText(this.RI[r.k], X + w / 2, Y + h * (s > 5 ? .43 : .52)); if (s > 5) { x.font = 'bold ' + s * 1.5 + 'px system-ui'; x.fillText(this.rn(r.k), X + w / 2, Y + h * .76); } },
  rn: k => k === 10 ? '발전기 방' : k === 11 ? '쉼터' : BIO[MYL.RK[k]], ob(x, b, s) { const [w, h] = this.size(b), k = Math.min(w, h), hi = this.OK[b.k][4]; if (hi) { x.fillStyle = '#00000038'; x.fillRect((b.x + .08) * s, (b.z + .08) * s, (w - .16) * s, (h - .16) * s); } x.fillStyle = '#fff'; x.font = s * k * .86 + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; if (b.k === 5) for (const q of [-.5, .5]) x.fillText('🌱', (b.x + w / 2 + (w > h ? q : 0)) * s, (b.z + h / 2 + (w > h ? 0 : q)) * s); else x.fillText(this.OK[b.k][1], (b.x + w / 2) * s, (b.z + h / 2 + .04) * s); },
};
