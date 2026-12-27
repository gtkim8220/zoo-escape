// 계단 오르기와 유리 엘리베이터
// ---------- 계단: 발을 한 칸 한 칸 디뎌요 ----------
const STEP = {
  N: 40, // 계단 칸 수 (mkHall 의 계단과 같아요)
  // 계단 위나 바로 앞이면 [계단, 어디쯤(0 아래 ~ 1 위)]
  at(f, x, z) { for (const r of MAP.ramps) { if (r.f !== f && r.f + 1 !== f || x < r.x0 * T || x > r.x1 * T + T) continue; const j = (z / T - r.z0) / (r.z1 + 1 - r.z0), t = r.dir < 0 ? 1 - j : j; if (t >= 0 && t <= 1 || t < 0 && t > -.2 && f === r.f || t > 1 && t < 1.2 && f === r.f + 1) return [r, t]; } return null; },
  top(r, t) { return (r.f + (t <= 0 ? 0 : t >= 1 ? 1 : (Math.floor(t * this.N) + 1) / this.N)) * FH; },
  line(r, t) { t = clamp(t, 0, 1); return (r.f + t) * FH + .1 * Math.min(1, t * 20, (1 - t) * 20); },
  // a 뼈대, e {f,x,z,ry}, len 몸길이, up 몸을 기울이는 정도, dt → 몸 높이 (계단이 아니면 null)
  pose(a, e, len, up, dt) {
    const q = this.at(e.f, e.x, e.z), L = a.H && a.H.meta.legs, k = .0427 * (a.sc || 1), ln = L && L.length ? L[0].j[0][1] * k : 0; a.gd = null;
    if (!q) { a.sy = undefined; a.wy = null; a.pit = Math.abs(a.pit || 0) < .003 ? 0 : a.pit * Math.exp(-dt * 9); return null; }
    const [r, t] = q, m = -Math.sin(e.ry) / ((r.z1 + 1 - r.z0) * T) * r.dir, n = 1 / this.N; // m: 앞으로 1m 가면 t 가 얼마나 변하나
    if (len < .8 || !a.H) { // 작은 동물과 물방울: 한 칸씩 폴짝
      const y = this.top(r, t + m * len * .3), d = y - (a.sy ?? (a.sy = y)); a.sy += d * Math.min(1, dt * 13); a.pit = (a.pit || 0) + (clamp(d * 4, -.6, .6) * up - (a.pit || 0)) * Math.min(1, dt * 14); return a.sy + Math.min(.05, Math.abs(d) * .4); }
    const h = len * .36, hf = this.line(r, t + m * h), hb = this.line(r, t - m * h), th = Math.atan2(hf - hb, h * 2) * up; a.pit = (a.pit || 0) + (th - (a.pit || 0)) * Math.min(1, dt * 10);
    const y = ((hf + hb) / 2 + Math.max((hf + hb) / 2, this.line(r, t))) / 2 + (ln < .3 ? .07 : -.03), c = Math.cos(a.pit), s = Math.sin(a.pit), kk = Math.min(1, dt * 20); a.sy = a.sy === undefined ? y : a.sy + (y - a.sy) * Math.min(1, dt * 16); if (!ln) return a.sy; const wy = a.wy || (a.wy = {}), y1 = a.sy;
    // 다리마다: 지금 발 아래 칸의 높이에 발을 맞춰요
    a.gd = (id, fx) => { const xl = fx * k, H = this.top(r, t + m * xl * c); let w = wy[id]; if (w === undefined || Math.abs(w - H) > .8) w = H; wy[id] = w += (H - w) * kk; return ((w - y1) - xl * s) / c / k; }; return a.sy;
  },
};
// ---------- 엘리베이터 ----------
const LIFT = {
  on: 0, X: 74, X0: 71, X1: 77, Z0: 36, Z1: 42, f: 0, y: 0, cf: 0, st: 'idle', t: 0, o: 0, rd: null, ds: [], dc: [], acts: [],
  rect(x, z) { return x > this.X0 && x < this.X1 && z > this.Z0 + .1 && z < this.Z1; },
  has(f, x, z) { return this.on && f === this.cf && this.rect(x, z); },
  cells(f) { this.cf = f; for (let k = 0; k < NF; k++) for (let z = 18; z < 21; z++) for (let x = 35; x < 39; x++) MAP.S[k][x + z * W] = k === f ? 0 : 3; },
  build() {
    this.on = 1; this.gm = LIT(new THREE.MeshStandardMaterial({ color: '#cfe8e6', roughness: .05, transparent: true, opacity: .07, envMapIntensity: 1, depthWrite: false, side: THREE.DoubleSide })); const { X, X0, X1, Z0, Z1 } = this, fr = lin('#3d464d'), br = lin('#c9a45a'), H = 2 * FH + 6;
    for (let f = 0; f < NF; f++) {
      for (let z = 18; z < 21; z++) for (let x = 35; x < 39; x++) MAP.NB[f][x + z * W] = 1;
      for (const [x, z, w, d] of [[X0, 39, .1, 3], [X1, 39, .1, 3], [X, Z1, 3, .1], [71.25, 36.1, 1.25, .1], [76.75, 36.1, 1.25, .1]]) MAP.addC(f, x, z, 3, { nav: 0, b: [w, d] }); this.dc.push(MAP.addC(f, X, 36.1, 3, { nav: 0, b: [1.5, .1] }));
      // 층마다 문틀, 유리 벽, 문
      const y = f * FH, G = new GB(), g = new GB(), yt = f === 2 ? H : y + FH, q = (a, b, c, d, y0, y1) => g.quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b]); q(X0, Z0 + .1, X0, Z1, y, yt); q(X1, Z1, X1, Z0 + .1, y, yt); q(X1, Z1, X0, Z1, y, yt); q(X0, 36.1, 72.5, 36.1, y, y + 4.9); q(75.5, 36.1, X1, 36.1, y, y + 4.9); q(X0, 36.1, X1, 36.1, y + 5.6, y + WH);
      for (const x of [X0, X1]) for (const z of [36.1, Z1]) G.box(x, y, z, .24, yt - y, .24, fr); for (const yy of [y, y + 3.2, y + WH + .1]) { if (yy > H) continue; for (const x of [X0, X1]) G.box(x, yy, 39.05, .16, .16, 5.9, fr); G.box(X, yy, Z1, 6, .16, .16, fr); }
      for (const x of [72.5, 75.5]) G.box(x, y, 36.1, .2, 4.9, .3, br); G.box(X, y + 4.9, 36.1, 6.1, .72, .34, fr); G.box(X, y + .004, 36.1, 3, .014, .3, br); G.box(76.45, y + 1, 35.9, .26, .5, .1, lin('#20282e'));
      const L = new GB(); for (const a of [0, .2]) L.box(76.45, y + 1.1 + a, 35.84, .1, .1, .03, [1.6, .9, .25]); ZB.add(L.mesh(M.glow, { cast: false }), f); ZB.add(G.mesh(M.paint), f); const m = g.mesh(this.gm, { cast: false }); m.renderOrder = 2; m.receiveShadow = false; ZB.add(m, f);
      this.ds.push([-1, 1].map(s => this.panel(s, 36.1, y, ZB.fl[f]))); LM.lamps.push({ f, x: X, z: 35, r: 7, i: .4 });
      this.acts.push({ f, x: 75, z: 35.2, r: 3, l: '엘리베이터 부르기', hold: .15, ic: '🛗', if: () => this.st === 'idle' && this.f !== f, done: () => this.go(f) });
    }
    // 꼭대기 기계
    { const G = new GB(); G.box(X, H, 39.05, 6.3, .3, 6.2, fr); G.box(X, H + .3, 39, 2.2, .8, 1.6, lin('#8a969e')); G.cyl(X - .5, H + .55, 38.1, .3, .3, br, 18); ZB.add(G.mesh(M.paint), 2); }
    // 층 번호 화면
    const c = TX.cv(256, 128), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; this.scr = { x: c.getContext('2d'), t, v: '' }; const mt = new THREE.MeshBasicMaterial({ map: t }); for (let f = 0; f < NF; f++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .6), mt); p.position.set(X, f * FH + 5.26, 35.92); p.rotation.y = Math.PI; ZB.add(p, f); }
    // 타는 칸
    const u = this.u = new THREE.Group(), G = new GB(), g = new GB(), L = new GB(); G.box(X, -.22, 39.05, 5.7, .235, 5.7, lin('#8f8878')); G.box(X, -.02, 39.05, 5.3, .04, 5.3, lin('#b8a888')); G.box(X, 5.3, 39.05, 5.7, .2, 5.7, lin('#59636a')); for (const x of [71.2, 76.8]) { G.tube([[x + (x < X ? .1 : -.1), 1, 36.7, .045], [x + (x < X ? .1 : -.1), 1, 41.7, .045]], br, 8); for (const z of [36.3, 41.8]) G.box(x, 0, z, .12, 5.3, .12, fr); G.box(x, 0, 39.05, .1, .35, 5.5, lin('#6a7278')); } G.tube([[71.3, 1, 41.7, .045], [76.7, 1, 41.7, .045]], br, 8); G.box(X, 0, 41.8, 5.6, .35, .1, lin('#6a7278')); G.box(76.6, .95, 37.4, .1, .75, .4, lin('#20282e')); for (let i = 0; i < 3; i++) L.box(76.53, 1.05 + i * .2, 37.4, .04, .12, .12, [1.6, 1, .35]); for (const x of [72.7, 75.3]) L.box(x, 5.26, 39, .5, .05, 4.2, [1.5, 1.4, 1.15]); G.tube([[X, 5.5, 39, .04], [X, 5.6, 39, .04]], fr, 6);
    for (const [a, b, d, e] of [[71.2, 36.3, 71.2, 41.8], [76.8, 41.8, 76.8, 36.3], [76.8, 41.8, 71.2, 41.8]]) g.quad([a, .35, b], [d, .35, e], [d, 5.3, e], [a, 5.3, b]); for (const [q, m] of [[G, M.paint], [L, M.glow]]) u.add(q.mesh(m, { cast: false })); const m = g.mesh(this.gm, { cast: false }); m.renderOrder = 2; m.receiveShadow = false; u.add(m); { const p = new THREE.Mesh(new THREE.PlaneGeometry(.8, .4), mt); p.position.set(X, 4.95, 36.45); u.add(p); }
    this.cd = [-1, 1].map(s => this.panel(s, 36.34, 0, u)); { const G = new GB(); for (const x of [-.12, .12]) G.tube([[X + x, 0, 39, .025], [X + x, 1, 39, .025]], lin('#20262a'), 6); this.rope = G.mesh(M.metal, { cast: false, auto: 1 }); ZB.sc.add(this.rope); } ZB.sc.add(u); u.traverse(o => { if (o.isMesh && !o.matrixAutoUpdate) o.updateMatrix(); });
    this.acts.push({ get f() { return LIFT.f; }, x: X, z: 39, r: 2.4, l: '층 고르기', hold: .1, ic: '🛗', if: () => this.st === 'idle' && this.inside(G0()), done: () => this.menu() }); this.reset();
  },
  // 미닫이문 한 짝
  panel(s, z, y, par) { const G = new GB(), g = new GB(), k = lin('#58646c'); for (const x of [-.71, .71]) G.box(x, 0, 0, .09, 4.88, .07, k); for (const yy of [0, 2.3, 4.78]) G.box(0, yy, 0, 1.5, .1, .07, k); G.box(-s * .57, 1.3, 0, .05, .8, .13, lin('#c9a45a')); g.quad([-.7, .1, 0], [.7, .1, 0], [.7, 4.8, 0], [-.7, 4.8, 0]); const u = new THREE.Group(); u.add(G.mesh(M.paint)); const m = g.mesh(this.gm, { cast: false }); m.renderOrder = 2; m.receiveShadow = false; u.add(m); u.position.set(this.X + s * .75, y, z); u.traverse(o => o.isMesh && o.updateMatrix()); par.add(u); return { u, s }; },
  set(L, o) { for (const { u, s } of L) u.position.x = this.X + s * (.75 + o * 1.5); },
  reset() { if (!this.on) return; this.st = 'idle'; this.f = 0; this.y = 0; this.o = 0; this.rd = null; this.cells(0); for (const L of this.ds) this.set(L, 0); this.set(this.cd, 0); this.doors(); this.place(); $('elv').classList.add('hide'); },
  doors() { const op = this.st === 'idle' && this.o > .55; this.dc.forEach((c, f) => { c.x = op && f === this.f ? -999 : this.X; }); },
  place() { this.u.position.y = this.y; this.rope.position.y = this.y + 5.5; this.rope.scale.y = Math.max(.1, 2 * FH + 6 - this.y - 5.5); const v = (this.st === 'go' ? this.to * FH > this.y ? '▲' : '▼' : '') + (this.cf + 1); if (this.scr.v !== v) { this.scr.v = v; const x = this.scr.x; x.fillStyle = '#0c1216'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ffb03a'; x.font = '900 104px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(v, 128, 70); this.scr.t.needsUpdate = true; } },
  // 몸이 다 들어왔나요?
  inside(P) { if (!P || P.f !== this.f || !this.rect(P.x, P.z)) return false; const b = MAP.body(P); return Math.min(P.z, b[1], b[3]) > this.Z0 + .25 + P.B.r * .6; },
  menu() { const m = $('elv'), end = () => { m.classList.add('hide'); G.ui = 0; G.kp = null; }; G.ui = 1; release(); document.exitPointerLock && document.exitPointerLock(); $('elB').innerHTML = [2, 1, 0].map(f => `<button data-f="${f}" class="${f === this.f ? 'now' : 'p'}">${f + 1}층${f === this.f ? '<small>지금 여기</small>' : f ? '' : '<small>🚪 정문</small>'}</button>`).join(''); m.classList.remove('hide'); const pick = f => { if (f === this.f || f < 0 || f >= NF) return; end(); SFX.tick(); if (!TOUCH) try { const q = $('cv').requestPointerLock(); q && q.catch && q.catch(() => 0); } catch (e) { } this.go(f, G.P); }; $('elB').onclick = e => { const b = e.target.closest('[data-f]'); if (b) pick(+b.dataset.f); }; $('elX').onclick = end; G.kp = v => { if (v === '닫기') end(); else if (v >= 1 && v <= 3) pick(v - 1); }; },
  go(f, P) { if (this.st !== 'idle' || f === this.f) return; this.to = f; this.st = 'close'; this.t = 0; this.rd = P || null; if (P) { P.busy = 1; P.v = 0; P.lift = 1; P.jy = 0; P.vy = 0; } this.doors(); SFX.n(.8, 700, .07, .5, 'lowpass', 300); if (!P) G.tip('🛗 엘리베이터가 오고 있어요', 1.8); },
  tick(dt) {
    if (!this.on) return; const P = G.P, R = this.rd, zN = 35.6;
    if (this.st === 'idle') { let w = P.f === this.f && !P.hid && Math.abs(P.x - this.X) < 4 && P.z > 30.5 && P.z < this.Z1; if (!w) for (const e of PPL.L) if (e.f === this.f && Math.abs(e.x - this.X) < 2.4 && Math.abs(e.z - 36) < 2 || this.has(e.f, e.x, e.z)) { w = 1; break; } if (w && !this.o) SFX.n(.7, 500, .06, .5, 'lowpass', 900); this.o = clamp(this.o + (w ? dt : -dt) * 1.5, 0, 1); }
    else if (this.st === 'close') { this.t += dt; if (this.t > (R ? .35 : 0)) this.o = Math.max(0, this.o - dt * 1.5); if (!this.o && this.t > (R ? .9 : .3)) { this.st = 'go'; this.t = 0; this.y0 = this.y; this.T = 1.1 + Math.abs(this.to - this.f) * 2.1; this.L = PPL.L.filter(e => this.has(e.f, e.x, e.z)); SFX.n(this.T, 130, .16, .7, 'lowpass', 170); } }
    else { this.t += dt; const q = clamp(this.t / this.T, 0, 1), s = q * q * q * (q * (q * 6 - 15) + 10); const y9 = this.y; this.y = lerp(this.y0, this.to * FH, s); if (R) G.cam.ly += this.y - y9; const c = clamp(Math.round(this.y / FH), 0, NF - 1); if (c !== this.cf) { this.cells(c); if (R) R.f = c; for (const e of this.L) { e.f = c; e.need = 1; } }
      if (q >= 1) { this.y = this.to * FH; this.f = this.to; this.st = 'idle'; this.o = .001; this.rd = null; SFX.t(784, .7, 'sine', .13); SFX.t(988, .9, 'sine', .11, 0, .16); if (R) { R.busy = 0; R.lift = 0; R.y = this.y; G.navT = 0; G.tip(`🛗 ${this.f + 1}층이에요`, 1.8); } this.L = []; } }
    // 타는 동안 가운데로 가서 문 쪽으로 돌아서요
    if (R && this.rd) { const k = Math.min(1, dt * 2.6); R.x += (this.X - R.x) * k; R.z += (38.7 - R.z) * k; let a = Math.PI / 2 - R.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); R.ry += clamp(a, -dt * 1.9, dt * 1.9); a = Math.PI / 2 - G.cam.yaw; G.cam.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 1.8); }
    this.set(this.ds[this.f], this.o); this.set(this.cd, this.o); this.doors(); this.place();
  },
};
const G0 = () => G.P;
