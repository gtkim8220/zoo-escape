// 온라인 경주: 방을 만들고 정한 사람 수가 모이면 같이 시작해요. 가장 먼저 탈출하는 사람이 1등!
const Q0 = new URLSearchParams(location.search), mapN = k => MAPS[k] ? MAPS[k].i + ' ' + MAPS[k].n : MAPS.in.n;
// 같은 날에는 모두 같은 동물원을 써요. 다른 동물원의 방에 들어갈 때는 그 동물원으로 다시 열어요
const WSEED = /^\d{1,7}$/.test(Q0.get('seed') || '') ? Math.min(1e6, +Q0.get('seed')) : Math.floor(Date.now() / 864e5) * 7919 % 1e6;
const NET = {
  ws: null, r: null, on: 0, gs: {}, tries: 0, max: 2, df: 'easy',
  me() { return this.r && this.r.ps.find(p => p.id === this.r.you); },
  tx(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  // ---------- 연결 ----------
  open() { if (this.ws && this.ws.readyState < 2) return this.op; return this.op = new Promise((ok, no) => { let w; try { w = this.ws = new WebSocket(new URL('ws', location.href).href.split('?')[0].replace(/^http/, 'ws')); } catch (e) { return no(e); } const t = setTimeout(() => w.close(), 8000); w.onopen = () => { clearTimeout(t); this.tries = 0; ok(); }; w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (this.ws === w) this.rx(m); }; w.onclose = () => { clearTimeout(t); no(new Error('close')); if (this.ws === w) { this.ws = null; this.lost(); } }; }); },
  lost() { if (!this.r) return; if (this.tries >= 12) { this.r = null; this.clear(); if (this.on) { this.on = 0; G.tip('📡 연결이 끊겼어요. 혼자 계속할 수 있어요', 5); this.board(); } else { this.msg('연결이 끊겼어요. 다시 들어와 주세요'); this.lobby(); } return; } if (this.tries++ === 1) this.on ? G.tip('📡 다시 연결하는 중…', 2) : this.msg('다시 연결하는 중…'); setTimeout(() => { if (!this.r || this.ws) return; const { code, tok } = this.r, n = this.tries; this.open().then(() => { this.tries = n; this.tx({ t: 'back', code, tok }); }, () => 0); }, 400 + this.tries * 300); },
  async go(o) { const n = $('nmI').value.trim().slice(0, 10); if (!n) { this.msg('이름을 먼저 적어 주세요'); $('nmI').focus(); return; } SV.name = n; save(); this.msg('연결하는 중…'); try { await this.open(); this.msg(''); this.tx({ name: n, key: G.key, seed: WSEED, map: MAPK, ...o }); } catch (e) { this.msg('서버에 연결할 수 없어요. 인터넷을 확인해 주세요'); } },
  // ---------- 받은 소식 ----------
  rx(m) {
    if (m.t === 'rooms') return this.list(m.l);
    if (m.t === 'err') return this.msg(m.m);
    if (m.t === 'gone') { this.r = null; this.clear(); this.on = 0; this.board(); G.mode === 'play' || G.mode === 'pause' ? G.tip('📡 방이 없어졌어요. 혼자 계속할 수 있어요', 5) : (this.msg('방이 없어졌어요'), this.lobby()); return; }
    if (m.t === 'seed') { this.msg('방 친구와 같은 동물원으로 바꾸는 중…'); save(); location.href = location.pathname + '?map=' + (MAPS[m.map] ? m.map : 'in') + '&seed=' + m.seed + '&join=' + m.code; return; }
    if (m.t === 'room') { const f = !this.r; this.r = m; this.tries = 0; if (f) this.msg(''); for (const id in this.gs) if (!m.ps.some(p => p.id == id)) this.kill(id); this.lobby(); this.board(); const me = this.me(); if (this.w && this.on && me && me.st === 'play') { this.w = 0; this.won(); } if (!$('win').classList.contains('hide')) this.result(); return; }
    if (m.t === 'go') { this.start(m.ms); return; }
    if (m.t === 'stop') { this.cd = 0; $('cd').classList.add('hide'); if (this.on) { this.on = 0; G.quit(); } this.show(); this.msg('한 명이 나가서 멈췄어요. 다시 모이면 시작해요'); return; }
    if (m.t === 'left') { this.kill(m.id); const t = `🚪 ${esc(m.name)}님이 나갔어요`; this.on && G.mode === 'play' ? G.tip(t, 3) : this.msg(t, 1); return; }
    if (m.t === 'p') { const g = this.gs[m.id]; if (g) { g.q = m.p; g.at = performance.now(); if (!g.x && !g.z) { [g.f, g.x, g.y, g.z, g.ry] = m.p; } const p = this.r && this.r.ps.find(p => p.id === m.id); if (p && p.on !== m.p[8]) { p.on = m.p[8]; this.board(); } } return; }
    if (m.t === 'fin') { if (this.r && m.id !== this.r.you && (G.mode === 'play' || G.mode === 'pause')) { SFX.ok(); G.tip(`🏁 <b>${esc(m.name)}</b>님이 ${m.rank}등으로 탈출했어요!<br>계속하면 ${m.rank + 1}등을 할 수 있어요`, 5); } }
  },
  // ---------- 경주 시작 ----------
  async start(ms) {
    const t0 = performance.now() + ms, id = this.cd = t0; this.hide(); $('pick').classList.add('hide'); $('cd').classList.remove('hide'); $('cdN').textContent = '준비'; const kill = () => this.cd !== id;
    if (G.mode !== 'menu') G.quit(); for (let i = 0; i < 60 && (G.mode !== 'menu' || !G.P || G.P.key !== this.me().key); i++) { if (G.key !== this.me().key) await choose(this.me().key); await new Promise(r => setTimeout(r, 50)); } if (kill()) return;
    this.w = 0; this.odf = G.df; G.df = this.r.diff; this.on = 1; this.clear(); for (const p of this.r.ps) if (p.id !== this.r.you) this.spawn(p);
    this.hold = new Promise(ok => { const f = () => { if (kill()) return ok(0); const q = t0 - performance.now(); if (q <= 0) { $('cdN').textContent = '출발!'; setTimeout(() => $('cd').classList.add('hide'), 500); return ok(1); } const n = Math.ceil(q / 1000); if ($('cdN').textContent !== '' + n) { $('cdN').textContent = n; SFX.tick(); } setTimeout(f, 60); }; f(); });
    await G.start(); G.df = this.odf; if (kill() && G.mode === 'play') G.quit(); if (G.mode === 'play') this.board();
  },
  // ---------- 다른 사람 동물 ----------
  async spawn(p) { const g = this.gs[p.id] = { id: p.id, key: p.key, f: 0, x: 0, z: 0, y: 0, ry: 0, jy: 0, v: 0, q: null, hid: null }; try { const m = await mkPet(p.key); if (this.gs[p.id] !== g || !m) return; g.m = m; const c = TX.cv(256, 64), x = c.getContext('2d'); x.font = '900 34px system-ui'; const w = Math.min(240, x.measureText(p.name).width + 28); x.fillStyle = '#0a1a24d0'; x.beginPath(); x.rect(128 - w / 2, 8, w, 48); x.fill(); x.fillStyle = PCOL[p.id % PCOL.length]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.name, 128, 33, 230); g.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); g.tag.scale.set(1.8, .45, 1); m.u.visible = g.tag.visible = false; sc.add(m.u, g.tag); } catch (e) { console.warn(e); } },
  kill(id) { const g = this.gs[id]; if (!g) return; delete this.gs[id]; if (g.m) sc.remove(g.m.u); if (g.tag) { sc.remove(g.tag); g.tag.material.map.dispose(); g.tag.material.dispose(); } },
  clear() { for (const id in this.gs) this.kill(id); },
  tick(dt) {
    if (!this.on) return; const P = G.P, now = performance.now();
    if (now - (this.st || 0) > 100 && P && (G.mode === 'play' || G.mode === 'pause')) { this.st = now; const r = v => Math.round(v * 100) / 100; this.tx({ t: 's', p: [P.f, r(P.x), r(P.y + P.jy), r(P.z), r(Math.atan2(Math.sin(P.ry), Math.cos(P.ry))), r(P.v), P.run ? 1 : 0, P.hid ? P.hid.k === 'box' ? 2 : 1 : 0, G.on] }); }
    const a = G.digA, b = G.lieA; G.digA = G.lieA = 0;
    for (const id in this.gs) { const g = this.gs[id]; if (!g.m) continue; const q = g.q, near = q && q[0] === P.f && Math.hypot(q[1] - P.x, q[3] - P.z) < 60; if (!near) { g.m.u.visible = g.tag.visible = false; if (q) { [g.f, g.x, g.y, g.z, g.ry] = q; } continue; }
      if (g.f !== q[0] || Math.hypot(q[1] - g.x, q[3] - g.z) > 6) { [g.f, g.x, g.y, g.z, g.ry] = q; } const k = Math.min(1, dt * 9), x = g.x, z = g.z; g.x += (q[1] - x) * k; g.z += (q[3] - z) * k; g.y += (q[2] - g.y) * k; const w = q[4] - g.ry; g.ry += Math.atan2(Math.sin(w), Math.cos(w)) * k; g.v = q[5]; g.run = q[6]; g.hid = q[7] ? { k: q[7] === 2 ? 'box' : 'bush' } : null; pet(g, dt, Math.min(1, Math.hypot(g.x - x, g.z - z))); g.tag.visible = !g.hid; g.tag.position.set(g.x, g.y + g.m.h + .45, g.z); const off = now - g.at > 4000; g.tag.material.opacity = off ? .4 : 1; }
    G.digA = a; G.lieA = b;
  },
  dots(x) { if (!this.on) return; for (const id in this.gs) { const g = this.gs[id]; if (!g.q || g.q[0] !== G.P.f) continue; x.fillStyle = PCOL[g.id % PCOL.length]; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(g.x * 4, g.z * 4, 6, 0, 7); x.fill(); x.stroke(); } },
  // ---------- 순위 ----------
  rows() { return this.r.ps.slice().sort((a, b) => (a.rank || 99) - (b.rank || 99) || b.on - a.on || a.id - b.id); },
  board() { const e = $('race'); e.classList.toggle('hide', !(this.on && this.r)); if (!this.on || !this.r) return; const me = this.me(); if (me && me.st === 'play') me.on = G.on; e.innerHTML = this.rows().map(p => `<div class="${p.id === this.r.you ? 'me' : ''}${p.off ? ' off' : ''}"><i style="background:${PCOL[p.id % PCOL.length]}"></i><span>${esc(p.name)}</span><b>${p.rank ? '🏁' + p.rank + '등' : '⚡' + p.on + '/5'}</b></div>`).join(''); },
  won() { this.w = 1; setTimeout(() => this.result(), 950); this.tx({ t: 's', p: [0, 75, 0, 102, 0, 0, 0, 0, 5] }); this.tx({ t: 'win', cg: G.cg }); this.result(); },
  result() { if (!this.on || !this.r) return; const me = this.me(), k = me && me.rank; $('winT').textContent = !k || k === 1 ? '승리하였습니다' : k + '등으로 탈출!'; $('winI').innerHTML = `<b style="font-size:20px">🌐 온라인 경주 · ${DIFF[this.r.diff].n}</b><div class="rk">${this.rows().map(p => `<div class="${p.id === this.r.you ? 'me' : ''}"><b>${p.rank ? ['🥇', '🥈', '🥉'][p.rank - 1] || p.rank + '등' : '…'}</b><span>${esc(p.name)}</span><small>${ZOO[p.key] ? ZOO[p.key][0] : ''}</small><em>${p.rank ? tf(p.time) : p.st === 'wait' ? '대기실' : '⚡' + p.on + '/5'}</em></div>`).join('')}</div>`; $('wr').textContent = '같은 방에서 또 하기'; $('wq').classList.remove('hide'); },
  again() { const r = this.r; this.on = 0; this.stay = 1; G.quit(); this.stay = 0; if (r) { this.tx({ t: 'again', key: G.key }); this.show(); } },
  // G.quit 할 때
  off() { this.board0(); if (this.stay || !this.on) return; if (this.r) { this.tx({ t: 'leave' }); this.r = null; } this.on = 0; this.cd = 0; },
  board0() { this.clear(); $('race').classList.add('hide'); $('winT').textContent = '승리하였습니다'; $('wr').textContent = '다시 하기'; $('wq').classList.add('hide'); },
  // ---------- 화면 ----------
  msg(t, raw) { $('netM').innerHTML = raw ? t : esc(t); },
  show() { $('net').classList.remove('hide'); this.lobby(); if (!this.r) this.open().then(() => this.tx({ t: 'list' }), () => this.msg('서버에 연결할 수 없어요. 인터넷을 확인해 주세요')); clearInterval(this.li); this.li = setInterval(() => { if ($('net').classList.contains('hide')) return clearInterval(this.li); if (!this.r) this.tx({ t: 'list' }); }, 2500); },
  hide() { $('net').classList.add('hide'); clearInterval(this.li); },
  list(l) { this.ls = l; if (this.r) return; $('rmL').innerHTML = l.length ? l.map(r => `<button data-j="${esc(r.code)}"><img src="thumb/${ZOO[r.key] ? r.key : 'lion'}.webp" alt=""><span><b>${esc(r.host)}님의 방</b><small>${mapN(r.map)} · ${DIFF[r.diff].n} · 번호 ${esc(r.code)}</small></span><em>${r.n}/${r.max}명</em></button>`).join('') : '<p>지금 열린 방이 없어요. 방을 만들어 보세요!</p>'; },
  lobby() {
    const r = this.r; $('netA').classList.toggle('hide', !!r); $('netB').classList.toggle('hide', !r); $('maxB').innerHTML = [2, 3, 4, 5, 6, 7, 8].map(n => `<button data-n="${n}" class="${n === this.max ? 'p' : ''}">${n}명</button>`).join(''); if (this.df === 'hell' && !SV.hard) this.df = 'easy'; $('dfB').innerHTML = Object.keys(DIFF).map(d => { const k = d === 'hell' && !SV.hard; return `<button data-d="${d}" class="${d === this.df ? 'p' : ''}" ${k ? 'disabled' : ''}>${k ? '🔒' : ''}${DIFF[d].n}</button>`; }).join(''); if (!r) return;
    const w = r.ps.filter(p => p.st === 'wait').length; $('rmT').innerHTML = `방 번호 <b>${esc(r.code)}</b>`; $('rmS').textContent = `${mapN(r.map)} · ${DIFF[r.diff].n} · ${DIFF[r.diff].d}`; $('rmP').innerHTML = r.ps.map(p => `<div class="${p.id === r.you ? 'me' : ''}${p.off ? ' off' : ''}"><img src="thumb/${ZOO[p.key] ? p.key : 'lion'}.webp" alt=""><b>${p.id === r.host ? '👑 ' : ''}${esc(p.name)}</b><small>${p.st === 'wait' ? ZOO[p.key] ? ZOO[p.key][0] : '' : p.st === 'play' ? '달리는 중' : '결과 보는 중'}</small></div>`).join('') + '<div class="em"><span>❔</span><b>기다리는 중</b></div>'.repeat(Math.max(0, r.max - r.ps.length)); $('rmN').textContent = w < r.max ? `${r.max}명이 모이면 자동으로 시작해요 (지금 ${w}명)` : '곧 시작해요!';
  },
  link() { const u = location.origin + location.pathname + '?map=' + MAPK + '&seed=' + this.r.seed + '&join=' + this.r.code, d = () => this.msg('📋 주소를 복사했어요. 친구에게 보내 주세요!'); if (navigator.share && TOUCH) return navigator.share({ title: '한밤의 동물원 탈출', text: '방 번호 ' + this.r.code, url: u }).catch(() => 0); if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(u).then(d, () => this.copy(u, d)); this.copy(u, d); },
  copy(u, d) { const t = document.createElement('textarea'); t.value = u; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, 999); let k = 0; try { k = document.execCommand('copy'); } catch (e) { } t.remove(); k ? d() : this.msg(u); },
  ui() {
    $('nmI').value = SV.name || ''; $('netO').onclick = () => { if (G.mode !== 'menu' || TUT.bz) return; SFX.init(); this.msg(''); this.show(); }; $('netX').onclick = () => { if (this.r) { this.tx({ t: 'leave' }); this.r = null; } this.hide(); }; $('mkB').onclick = () => this.go({ t: 'create', max: this.max, diff: this.df }); $('jnB').onclick = () => { const c = $('cdI').value.replace(/\D/g, ''); c.length === 4 ? this.go({ t: 'join', code: c }) : this.msg('방 번호 4자리를 적어 주세요'); };
    $('maxB').onclick = e => { if (e.target.dataset.n) { this.max = +e.target.dataset.n; SFX.tick(); this.lobby(); } }; $('dfB').onclick = e => { const d = e.target.dataset.d; if (d && !e.target.disabled) { this.df = d; SFX.tick(); this.lobby(); } }; $('rmL').onclick = e => { const b = e.target.closest('[data-j]'); if (b) this.go({ t: 'join', code: b.dataset.j }); }; $('rmX').onclick = () => { this.tx({ t: 'leave' }); this.r = null; this.msg(''); this.show(); }; $('rmC').onclick = () => this.link(); $('rmK').onclick = () => { this.hide(); $('pick').classList.remove('hide'); };
    $('pick').onclick = () => { $('pick').classList.add('hide'); this.tx({ t: 'key', key: G.key }); this.show(); }; $('wq').onclick = () => G.quit(); $('net').addEventListener('keydown', e => e.stopPropagation()); for (const i of ['nmI', 'cdI']) $(i).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) $(i === 'cdI' ? 'jnB' : 'mkB').click(); });
    $('mpB').innerHTML = Object.keys(MAPS).map(k => `<button data-m="${k}" class="${k === MAPK ? 'p' : ''}">${MAPS[k].i} ${MAPS[k].n}</button>`).join(''); $('mpB').onclick = e => { const k = e.target.dataset.m; if (k && k !== MAPK && !this.r) { if ($('nmI').value.trim()) SV.name = $('nmI').value.trim().slice(0, 10); G.goMap(k, '&net=1'); } }; if (Q0.get('net')) { history.replaceState(null, '', location.pathname + '?map=' + MAPK + (Q0.get('seed') ? '&seed=' + WSEED : '')); this.show(); }
    const j = Q0.get('join'); if (j && /^\d{4}$/.test(j)) { history.replaceState(null, '', location.pathname + '?map=' + MAPK + '&seed=' + WSEED); $('cdI').value = j; this.show(); if (SV.name) this.go({ t: 'join', code: j }); else this.msg('이름을 적고 "들어가기"를 누르세요'); }
  },
};
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), PCOL = ['#ff7a9a', '#5ac8ff', '#ffd23a', '#7ae582', '#c79bff', '#ff9f5a', '#6af0e0', '#f0f0f0'];
