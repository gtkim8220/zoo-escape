// 튜토리얼: 여우로 진짜 동물원에서 조작을 하나씩 따라 해 봐요
const TUT = {
  on: 0, i: 0, s: {}, bz: 0,
  K: (pc, m) => `<kbd>${TOUCH ? m : pc}</kbd> ${TOUCH ? '버튼을' : '키를'}`, J: () => TOUCH ? '<kbd>왼쪽 동그라미</kbd>를 움직여서' : '<kbd>W A S D</kbd> 키를 눌러서',
  // t 할 일, b 반짝일 버튼, a 시작할 때, d 다 했나요?, to 화살표가 가리킬 곳, k 건너뛸 때
  S: [
    { t: () => `${TOUCH ? '화면을 손가락으로 <b>문질러서</b>' : '화면을 한 번 누르고 <b>마우스</b>를 움직여서'} 주위를 둘러보세요`, a: s => { s.y = G.cam.yaw; s.n = 0; }, d: s => { s.n += Math.abs(G.cam.yaw - s.y); s.y = G.cam.yaw; return s.n > 1.2; } },
    { t: () => `${TUT.J()} 걸어 보세요`, b: ['joy'], a: s => { s.x = G.P.x; s.z = G.P.z; s.n = 0; }, d: s => { const P = G.P; s.n += Math.hypot(P.x - s.x, P.z - s.z); s.x = P.x; s.z = P.z; return s.n > 4; } },
    { t: () => `움직이면서 ${TUT.K('Shift', '달리기')} ${TOUCH ? '누르면' : '누르고 있으면'} 달려요. 아래 <b>초록 줄</b>이 체력이에요`, b: ['tR'], a: s => { s.n = 0; }, d: (s, dt) => { if (G.P.run && G.P.v > 2) s.n += dt; return s.n > .8; } },
    { t: () => `${TUT.K('C', '살금')} 누르면 살금살금 걸어요. 사육사 눈에 <b>덜 띄어요</b>`, b: ['tC'], a: () => { G.P.sneak = false; G.tR = 0; $('tR').classList.remove('on'); }, d: () => G.P.sneak },
    { t: () => `모르겠으면 ${TUT.K('H', '💡 힌트')} 누르세요. 다음에 할 일을 알려 줘요`, b: ['bH'], a: s => { G.P.sneak = false; s.h = 0; G.hc = 0; }, d: s => s.h },
    { t: () => `이제 사육장에서 나가요! 화살표를 따라 <b>흙더미</b>로 가서 ${TUT.K('E', '행동')} <b>꾹</b> 눌러 파세요. 굴이 생기면 <b>한 번 더</b> 누르세요`, b: ['tE'], d: () => G.P.out && !G.P.busy, to: () => { const p = WAY.st.dig && WAY.st.dig.p; return p && [G.P.f, p[0], p[2]]; }, k: () => { if (!G.P.out) { const q = G.far(G.P.f, 10); q && G.tele(q.f, q.x, q.z); } } },
    { t: () => `나왔어요! ${TUT.K('M', '🗺️ 지도')} 눌러 지도를 보고, 다 봤으면 닫으세요`, b: ['bM'], a: s => { s.o = 0; }, d: s => { const h = $('map').classList.contains('hide'); if (!h) s.o = 1; return s.o && h; } },
    { t: () => `사육사가 오면 숨어야 해요. 화살표를 따라 <b>덤불이나 상자</b>로 가서 ${TUT.K('E', '행동')} 누르세요`, b: ['tE'], a: s => { s.p = TUT.spot(); }, d: () => G.P.hid, to: s => s.p },
    { t: () => `숨으면 사육사가 못 봐요! 이제 ${TUT.J()} 나오세요`, b: ['joy'], d: () => !G.P.hid, k: () => G.P.hid && unhide() },
    { t: () => `앞에 연습용 사육사가 있어요. 가까이 가서 ${TUT.K('F', $('skN').textContent)} 눌러 스킬을 쓰면 <b>5초 동안 기절</b>해요!`, b: ['bS'], a: s => { G.sc = 0; TUT.keeper(s); }, d: s => { if (G.sc > 0 && s.e && s.e.st !== 'stun') G.sc = Math.min(G.sc, 1); return s.e && s.e.st === 'stun'; }, to: s => s.e && [s.e.f, s.e.x, s.e.z] },
    { t: () => `사육사가 깨어나면 쫓아와요! <b>달려서</b> 멀어지거나, 안 보일 때 <b>숨으세요</b>. 몸에 닿으면 잡혀요`, b: ['tR'], a: s => { s.t = 0; s.c = 0; s.w = 0; G.sc = 0; G.D = { ...DIFF.easy, r: 8, fov: 1.2, run: 3.5, call: 0, lose: 1.6 }; }, d: (s, dt) => { const e = PPL.L[0]; if (!e || s.c) return true; if (e.st === 'stun') { G.sc = Math.max(G.sc, e.tm); return false; } s.t += dt; if (!s.w) { s.w = 1; PPL.spot(e, G.P, G.D); SFX.spot(); } return s.t > 25 || s.t > 1 && e.st !== 'chase'; } },
    { t: () => `마지막이에요! 화살표를 따라 <b>발전기</b>로 가서 ${TUT.K('E', '행동')} <b>꾹</b> 눌러 켜세요`, b: ['tE'], a: s => { PPL.clear(); PPL.ch = 0; PPL.warn = 0; PPL.near = 99; if (PPL.cone) PPL.cone.visible = false; const P = G.P, L = GENS.filter(g => !g.on).sort((a, b) => Math.abs(a.f - P.f) * 200 + Math.hypot(a.x - P.x, a.z - P.z) - Math.abs(b.f - P.f) * 200 - Math.hypot(b.x - P.x, b.z - P.z)); s.g = L[0]; s.g.sn = 1; }, d: s => s.g.on, to: s => [s.g.f, s.g.ax, s.g.az] },
  ],
  // 숨을 곳 옆의 설 수 있는 자리
  spot() { const P = G.P, L = HID.filter(h => h.f === P.f).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); for (const h of L) for (let r = 2; r < 4.5; r += .5) for (let a = 0; a < 6.28; a += .4) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (!MAP.at(h.f, x, z) && !MAP.NB[h.f][Math.floor(x / T) + Math.floor(z / T) * W]) return [h.f, x, z]; } return null; },
  // 가만히 서 있는 연습용 사육사
  async keeper(s) { const P = G.P; let q = null, bs = 1e9; for (let i = 0; i < 300; i++) { const p = PPL.pt(P.f), d = Math.hypot(p[0] - P.x, p[1] - P.z), k = Math.abs(d - 7) + (MAP.clear(P.f, P.x, P.z, p[0], p[1]) ? 0 : 20); if (d > 5 && k < bs) { bs = k; q = p; } } PPL.clear(); G.D = { ...DIFF.easy, r: 0, fov: 0 }; const e = await PPL.add('k', P.f, q[0], q[1]); if (!this.on || this.s !== s) { PPL.clear(); return; } e.hf = P.f; e.st = 'idle'; e.tm = 1e9; e.ry = Math.atan2(-(P.z - e.z), P.x - e.x); s.e = e; },
  async start() {
    if (this.bz || this.on || NET.r || G.mode !== 'menu') return; if (MAPK !== 'in') { G.goMap('in', '&tut=1'); return; } this.bz = 1; SFX.init(); this.pk = G.key; this.pd = G.df; $('tutB').textContent = '준비하는 중…';
    try { await choose('fox'); if (G.key !== 'fox' || !G.P || G.P.key !== 'fox') return; G.df = 'easy'; this.on = 1; await G.start(); if (G.mode !== 'play') { this.off(); return; } PPL.clear(); G.D = { ...DIFF.easy, r: 0, fov: 0 }; WAY.L = ['dig']; WAY.used.clear(); WAY.setup(G); G.P.fo = 1; $('toast').style.opacity = 0; document.body.classList.add('tut'); $('tut').classList.remove('hide'); this.go(0); }
    finally { this.bz = 0; $('tutB').textContent = '📘 튜토리얼'; }
  },
  go(i) { this.i = i; this.dn = 0; this.glow(0); if (i >= this.S.length) return this.end(); const q = this.S[i]; this.s = {}; G.ar = null; q.a && q.a(this.s); $('tutN').textContent = `${i + 1} / ${this.S.length}`; $('tutT').innerHTML = q.t(); $('tut').classList.remove('ok'); this.glow(1); },
  glow(v) { for (const e of document.querySelectorAll('.glow')) e.classList.remove('glow'); if (v) for (const b of this.S[this.i].b || []) $(b).classList.add('glow'); },
  tick(dt) {
    if (!this.on || G.mode !== 'play' || $('tut').classList.contains('hide')) return; if (this.dn) { this.dn -= dt; if (this.dn <= 0) this.go(this.i + 1); return; }
    const q = this.S[this.i], to = q.to && q.to(this.s); if (to) { this.tg = to; if (!G.ar || !G.ar.tu) { G.tgt = () => [...this.tg, () => 0]; G.navT = 0; G.ar = { nav: 1, tu: 1 }; } G.ar.t = 9; }
    if (q.d(this.s, dt)) { this.dn = .9; G.ar = null; this.glow(0); $('tut').classList.add('ok'); $('tutT').innerHTML = this.s.c ? '잡혔어요! 진짜 게임에서는 <b>사육장으로 돌아가요</b>' : '✅ 잘했어요!'; if (this.s.c) this.dn = 2.6; SFX.ok(); }
  },
  skip() { if (!this.on || G.ui || this.dn || G.P.busy) return; const q = this.S[this.i]; q.k && q.k(); SFX.tick(); this.go(this.i + 1); },
  // 힌트를 눌렀을 때: 진짜 힌트를 보여 줄까요?
  hint() { const s = this.S[this.i]; if (s && s.b && s.b[0] === 'bH') { this.s.h = 1; return true; } const e = $('tut'); e.classList.remove('ping'); void e.offsetWidth; e.classList.add('ping'); return false; },
  caught() { this.s.c = 1; const e = PPL.L[0]; if (e) { e.st = 'idle'; e.tm = 1e9; e.mk.set(''); } G.D = { ...DIFF.easy, r: 0, fov: 0 }; SFX.caught(); G.shake(.4); },
  end() { SV.tut = 1; save(); G.ui = 1; release(); $('act').classList.add('hide'); document.exitPointerLock && document.exitPointerLock(); $('tut').classList.add('hide'); SFX.win(); $('tutE').classList.remove('hide'); },
  off() { if (!this.on) return; this.on = 0; this.s = {}; this.glow(0); document.body.classList.remove('tut'); $('tut').classList.add('hide'); $('tutE').classList.add('hide'); G.ar = null; G.tR = 0; $('tR').classList.remove('on'); G.key = this.pk; G.df = this.pd; SV.key = this.pk; save(); $('tutB').classList.toggle('new', !SV.tut); },
  ui() { if (Q0.get('tut') && MAPK === 'in') { history.replaceState(null, '', location.pathname); setTimeout(() => this.start(), 900); } $('tutB').onclick = () => this.start(); $('tutB').classList.toggle('new', !SV.tut); $('tutS').onclick = () => this.skip(); $('tutX').onclick = () => G.quit(); $('tutK').textContent = TOUCH ? '' : 'N'; if (TOUCH) $('tutK').classList.add('hide'); addEventListener('keydown', e => { if (e.code === 'KeyN' && !e.repeat && !G.kp) this.skip(); }); },
};
