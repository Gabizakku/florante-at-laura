/* Florante at Laura E-Book Game (Kabanata 26-30). Static, no build step.
 * Layered scenes drawn on a stage 810 units high whose width follows the screen. Story data: scenes.js */
(() => {
  'use strict';
  const KEY = 'fl_alaura_v1', TOTAL = 140, FIRST = 3, LAST = 35;
  const $ = (s, r = document) => r.querySelector(s);
  const stage = $('#stage'), scene = $('#scene'), hud = $('#hud'), toastEl = $('#toast'), modal = $('#modal'), card = $('#card'), backdrop = $('#backdrop');
  const S = FL.scenes, C = FL.chapters, MAX = {};
  Object.values(S).forEach(s => { if (s.game) MAX[s.id] = s.max; });
  const art = n => `assets/art/${n}.webp`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  /* ---------- small builders ---------- */
  function el(tag, cls, html, on) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (tag === 'button') e.type = 'button';
    if (on) e.addEventListener('click', on);
    return e;
  }
  const pill = (label, on, cls = '') => el('button', 'pill ' + cls, label, on);
  function head(text, size) {
    const h = FL_HEADS[text];
    if (!h) return `<span style="font-size:${size}px;font-weight:900">${esc(text)}</span>`;
    return `<svg class="hd" role="img" aria-label="${text}" width="${(h[0] * size / 1000).toFixed(1)}" height="${(size * .76).toFixed(1)}" viewBox="0 60 ${h[0]} 760" fill="currentColor"><path d="${h[1]}"/></svg>`;
  }
  const ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5 5L20 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="#0d0d0d" stroke-width="4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    on: '<svg viewBox="0 0 24 24" fill="#0d0d0d" stroke="#0d0d0d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.500-4H4z"/><path fill="none" d="M15.500 9a4.200 4.200 0 010 6M18.200 6.500a8 8 0 010 11"/></svg>',
    off: '<svg viewBox="0 0 24 24" fill="#0d0d0d" stroke="#0d0d0d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path fill="none" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>',
    star: f => `<svg viewBox="0 0 24 24" fill="${f ? '#F15E62' : 'rgba(75,34,6,.18)'}" stroke="#0d0d0d" stroke-width="1.500" stroke-linejoin="round"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.600 1.300 6.700L12 17.500l-6 3.300 1.300-6.700-5-4.600 6.800-.8z"/></svg>`
  };

  /* ---------- one record per student, same storage key and shape as the first build ---------- */
  const pkey = (u, n) => `${String(u || '').trim().toLowerCase()}|${String(n || '').trim().toLowerCase()}`;
  const blank = (u, n) => ({ user: u || '', student: n || '', score: 0, res: {}, done: {}, hist: [], time: 0, pos: 0, seen: {} });
  const store = { profiles: {}, last: '', muted: false };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && o.profiles && typeof o.profiles === 'object') Object.assign(store, { profiles: o.profiles, last: o.last || '', muted: !!o.muted });
    else if (o && (o.user || o.student)) { store.last = pkey(o.user, o.student); store.profiles[store.last] = { ...blank(o.user, o.student), res: o.res || {}, hist: o.hist || [] }; }
  } catch (e) { /* private mode or damaged save: start clean */ }
  for (const k in store.profiles) {
    const p = store.profiles[k] = { ...blank(), ...store.profiles[k] };
    const legacy = !Object.keys(p.done || {}).length;
    p.done = p.done || {}; p.seen = p.seen || {}; p.hist = p.hist || [];
    for (const id in p.res) {
      if (!(id in MAX)) { delete p.res[id]; continue; }
      p.res[id] = Math.min(MAX[id], Number(p.res[id]) || 0);
      if (legacy && p.res[id] >= MAX[id]) p.done[id] = 1;
    }
    total(p);
  }
  let st = store.profiles[store.last] || blank();
  function total(p) { return (p.score = Object.values(p.res).reduce((a, b) => a + b, 0)); }
  function save() {
    if (st.user) store.last = pkey(st.user, st.student);
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* storage full or blocked */ }
  }
  /* best result wins, so leaving a game halfway and coming back can never add points twice */
  function score(id, pts, finished) {
    const before = st.score;
    st.res[id] = Math.min(MAX[id], Math.max(st.res[id] || 0, pts));
    if (finished) st.done[id] = 1;
    total(st); save();
    const chip = $('.score', hud);
    if (chip && st.score !== before) { $('b', chip).textContent = `${st.score} / ${TOTAL}`; chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop'); }
    return st.score - before;
  }

  /* ---------- play time: only counts while a page is open and visible ---------- */
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now(), d = now - lastTick; lastTick = now;
    if (typeof cur === 'number' && !document.hidden && st.user && d < 5000) { st.time += d; if (now % 5000 < 1100) save(); }
  }, 1000);
  addEventListener('pagehide', save);
  const clock = ms => { const s = Math.floor((ms || 0) / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

  /* ---------- sound effects ---------- */
  let ac;
  function tone(f, at, dur, type = 'triangle', v = .07) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .03);
  }
  const SFX = { tap: [[620, 0, .06]], flip: [[480, 0, .07], [720, .05, .07]], place: [[392, 0, .08]], good: [[659, 0, .14], [880, .1, .22]], bad: [[196, 0, .2, 'sine'], [156, .12, .24, 'sine']], page: [[523, 0, .05, 'sine', .04]], win: [[523, 0, .2], [659, .12, .2], [784, .24, .2], [1047, .36, .45]] };
  function sfx(k) {
    if (store.muted) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); SFX[k].forEach(n => tone(...n)); } catch (e) { /* no audio device */ }
  }

  /* ---------- background music: "Medieval — Harp and Flute Ambient" (Orchestralis, @orchestralis_music) — the track from
     Zel's reference TikTok. Full track via yt-dlp (youtube CCeqiPezfYw), trimmed to 160 s, 6 s seam crossfade -> 154 s loop. ---------- */
  const MUSIC = 'assets/audio/music_medieval.mp3', MUSIC_VOL = .12;
  let musicBuf = null, musicAsk = null, musicSrc = null, musicAmp = null;
  function musicPlay() {
    if (!musicBuf || musicSrc || store.muted || document.hidden) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      musicAmp = ac.createGain(); musicAmp.gain.setValueAtTime(.0001, ac.currentTime);
      musicAmp.gain.linearRampToValueAtTime(MUSIC_VOL, ac.currentTime + 2);
      musicSrc = ac.createBufferSource(); musicSrc.buffer = musicBuf; musicSrc.loop = true;
      musicSrc.connect(musicAmp).connect(ac.destination); musicSrc.start();
    } catch (e) { musicSrc = null; musicAmp = null; }
  }
  function musicStop() {
    if (!musicSrc) return;
    const s = musicSrc, g = musicAmp; musicSrc = null; musicAmp = null;
    try { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(.0001, t + .35); s.stop(t + .4); } catch (e) {}
  }
  function musicKick() { /* any tap or key press may start the music; phones need a gesture first */
    if (store.muted) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return; }
    if (musicBuf) return musicPlay();
    if (musicAsk) return;
    musicAsk = fetch(MUSIC).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)))
      .then(buf => { musicBuf = buf; musicPlay(); })
      .catch(() => {})
      .then(() => { musicAsk = null; });
  }
  addEventListener('pointerdown', musicKick, true);
  addEventListener('keydown', musicKick, true);
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) { try { ac.suspend(); } catch (e) {} } else if (!store.muted) { ac.resume(); musicPlay(); }
  });

  /* ---------- stage: fills phones edge to edge; turns itself on a phone held upright ---------- */
  let scale = 1, turned = false, W = 1440, H = 810, cur = 'cover';
  function fit() {
    const f = document.activeElement;
    if (f && f.tagName === 'INPUT' && matchMedia('(pointer:coarse)').matches) return; // on-screen keyboard, not a rotation
    const vw = innerWidth, vh = innerHeight, upright = vw < vh && vw < 700;
    const tall = upright && cur === 'cover';
    turned = upright && !tall;
    const aw = turned ? vh : vw, ah = turned ? vw : vh, r = aw / ah;
    if (tall) { W = 720; H = Math.min(1600, 720 / r); }
    else if (r >= 16 / 9) { H = 810; W = Math.min(1800, 810 * r); }
    else { W = 1440; H = Math.min(1080, 1440 / r); }
    scale = Math.min(aw / W, ah / H);
    const sw = W * scale, sh = H * scale;
    stage.classList.toggle('tall', tall);
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
    stage.style.transform = turned
      ? `translate(${(vw + sh) / 2}px,${(vh - sw) / 2}px) rotate(90deg) scale(${scale})`
      : `translate(${(vw - sw) / 2}px,${(vh - sh) / 2}px) scale(${scale})`;
    backdrop.hidden = vw - (turned ? sh : sw) < 2 && vh - (turned ? sw : sh) < 2;
    if (!turned) $('.turn')?.remove();
  }
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 200));
  document.addEventListener('focusout', () => setTimeout(fit, 250));
  const local = (dx, dy) => turned ? [dy / scale, -dx / scale] : [dx / scale, dy / scale];
  let turnSeen = false;
  function turnHint() {
    if (!turned || turnSeen) return;
    const t = el('button', 'turn', '<svg viewBox="0 0 24 24" fill="none" stroke="#FBCB6B" stroke-width="1.600" stroke-linecap="round"><rect x="7" y="2.500" width="10" height="19" rx="2.200"/><path d="M10.800 18.800h2.400"/></svg><span>Ihiga ang iyong telepono para mas malaki ang kuwento.</span><span class="pill y">Sige</span>', () => { turnSeen = true; t.remove(); });
    t.style.zIndex = 90; stage.append(t);
  }

  /* ---------- toast, modal ---------- */
  let tt;
  function toast(m, cls = '') { toastEl.textContent = m; toastEl.className = 'show ' + cls; clearTimeout(tt); tt = setTimeout(() => (toastEl.className = cls), 1700); }
  let opener;
  function openModal(title, body) {
    toastEl.className = ''; opener = document.activeElement;
    card.innerHTML = `<header>${head(title, 50)}<button class="x" type="button" aria-label="Isara">${ICON.x}</button></header><div class="body" tabindex="0"></div>`;
    card.setAttribute('aria-label', title);
    const b = $('.body', card); typeof body === 'string' ? (b.innerHTML = body) : b.append(body);
    $('.x', card).onclick = closeModal;
    modal.hidden = false; card.focus();
  }
  function closeModal() { if (modal.hidden) return; modal.hidden = true; card.innerHTML = ''; opener?.focus?.({ preventScroll: true }); }
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  /* ---------- pointer drag with tap fallback (mouse, touch, pen, keyboard) ---------- */
  function draggable(n, { targets, tap, drop, locked }) {
    let d = null;
    const hit = e => targets().find(t => { const r = t.getBoundingClientRect(); return e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8; });
    const clear = () => targets().forEach(t => t.classList.remove('hot'));
    n.addEventListener('pointerdown', e => {
      if (locked() || e.button > 0) return;
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
    });
    const move = e => {
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.on && Math.hypot(dx, dy) > 8) { d.on = true; n.classList.add('drag'); }
      if (d.on) { const [x, y] = local(dx, dy); n.style.transform = `translate(${x}px,${y}px) scale(1.05)`; clear(); hit(e)?.classList.add('hot'); }
    };
    const end = (e, stopped) => {
      if (!d || d.id !== e.pointerId) return;
      const was = d.on; d = null;
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); n.style.transform = ''; n.classList.remove('drag'); clear();
      if (stopped) return;
      if (was) drop(hit(e) || null); else if (!locked()) tap(); // tap here, not on click: a quick tap after a drag gets no click event
    };
    const up = e => end(e), cancel = e => end(e, true);
    n.addEventListener('click', e => { if (e.detail === 0 && !locked()) tap(); }); // keyboard
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- routing ---------- */
  let token = 0;
  function go(to, beat = 0) {
    token++; cur = to; closeModal(); toastEl.className = '';
    scene.innerHTML = ''; hud.innerHTML = ''; $('.turn')?.remove(); bgName = '';
    if (typeof to === 'number') { st.pos = to; st.seen[S[to].ch] = Math.max(st.seen[S[to].ch] || 0, to); save(); }
    fit();
    if (typeof to === 'number') page(to, beat); else ({ cover, home, chapters, end })[to]();
    drawHud();
    if (to !== 'cover') turnHint();
  }
  function next() {
    sfx('page');
    if (cur >= LAST) return finish();
    const ch = S[cur].ch, to = cur + 1;
    go(to); if (S[to].ch !== ch) intro(S[to].ch);
  }
  function back() {
    sfx('page');
    if (cur <= FIRST) return go('chapters');
    const p = S[cur - 1]; go(cur - 1, p.beats ? p.beats.length - 1 : 0);
  }
  function startChapter(ch) { go(C[ch].start); intro(ch); }
  function intro(ch) {
    const c = C[ch], my = token;
    const i = el('button', 'intro', `<span class="big">${head(c.title || 'KABANATA ' + ch, 88)}${c.sub.map(s => head(s, 50)).join('')}</span>`, () => bye());
    i.setAttribute('aria-label', 'Simulan');
    const bye = () => { i.classList.add('bye'); setTimeout(() => i.remove(), 360); };
    scene.append(i); setTimeout(() => { if (my === token && i.isConnected) bye(); }, 1900);
  }

  /* ---------- HUD ---------- */
  function drawHud() {
    const story = typeof cur === 'number';
    if (story) {
      const b = el('button', 'burger', '', menu); b.setAttribute('aria-label', 'Mga Pagpipilian'); hud.append(b);
      if (S[cur].game) hud.append(el('div', 'score', `${ICON.star(1).replace('<svg', '<svg width="34" height="34"').replace('#F15E62', '#FFC52E')}<b>${st.score} / ${TOTAL}</b>`));
    }
    const s = el('button', 'snd' + (story ? '' : ' solo'), '', () => { store.muted = !store.muted; save(); set(); if (store.muted) musicStop(); else { sfx('tap'); musicKick(); } });
    const set = () => { s.innerHTML = store.muted ? ICON.off : ICON.on; s.setAttribute('aria-label', store.muted ? 'Buksan ang tunog' : 'Patayin ang tunog'); };
    set(); hud.append(s);
  }
  function menu() {
    sfx('tap');
    const l = el('div', 'menu-list');
    [['Ituloy ang kuwento', closeModal], ['Bagong Laro', newGame], ['Mga Kabanata', () => go('chapters')], ['Paano Maglaro', howTo], ['Talaan', record], ['Mga Sagot', answers], ['Unang Pahina', () => go('home')]]
      .forEach(([t, f], i) => l.append(pill(t, f, 'big' + (i ? ' y' : ''))));
    openModal('MGA PAGPIPILIAN', l);
  }

  /* ---------- scene pieces ---------- */
  let bgName = '';
  function setBg(name) {
    if (bgName === name) return;
    bgName = name;
    const old = $('.bg', scene), full = name === 'castle' || name === 'church' ? 'bg_hills' : 'bg_' + name;
    const b = el('div', 'bg' + (full === 'bg_hills' ? '' : ' drift'), `<img class="full" alt="" draggable="false" src="${art(full)}">` + (name === 'castle' ? `<img class="castle" alt="" draggable="false" src="${art('castle_far')}">` : '') + (name === 'church' ? `<img class="church" alt="" draggable="false" src="${art('church')}">` : ''));
    old ? old.after(b) : scene.prepend(b);
    if (old) setTimeout(() => old.remove(), 550);
    backdrop.style.backgroundImage = `url(${art(full)})`;
  }
  function actor(name, left, h, cls = '') {
    const a = el('div', 'ch in ' + cls, `<img alt="" draggable="false" src="${art(name)}">`);
    a.dataset.c = name; a.style.left = left; a.style.height = h + 'px'; return a;
  }
  function scroll(ch, mid, title) {
    const c = C[ch], s = el('div', 'scroll' + (mid ? ' mid' : ''));
    s.innerHTML = mid ? head(c.title || 'KABANATA ' + ch, c.title ? 42 : 52) + head(title, 44) : head('KABANATA ' + ch, 54) + c.sub.map(t => head(t, 35)).join('');
    return s;
  }
  const navs = (skip) => [pill('Bumalik', back, 'y'), pill(skip ? 'Laktawan' : 'Susunod', next)];
  function preload(p) {
    const s = S[p]; if (!s) return;
    const list = new Set(s.beats ? s.beats.flatMap(b => b.cast.map(c => c[0])) : [s.who, s.by, s.pair].filter(Boolean));
    [s.bg, ...(s.beats || []).map(b => b.bg)].filter(b => b && b !== 'castle' && b !== 'church').forEach(b => list.add('bg_' + b));
    list.forEach(n => { new Image().src = art(n); });
  }
  function page(p, beat) {
    const s = S[p]; setBg(s.bg); preload(p + 1);
    if (s.beats) narration(p, s, beat); else if (s.who) dialogue(p, s); else GAMES[s.game](p, s);
  }

  function narration(p, s, i) {
    scene.append(scroll(s.ch));
    const box = el('section', 'panel narr', '<p aria-live="polite"></p>');
    const row = el('div', 'navrow'), dots = el('div', 'dots', s.beats.length > 1 ? s.beats.map(() => '<i></i>').join('') : ''), g = el('div', 'go');
    g.append(pill('Bumalik', () => { if (i > 0) { i--; sfx('page'); show(); } else back(); }, 'y'), pill('Susunod', () => { if (i < s.beats.length - 1) { i++; sfx('page'); show(); } else next(); }));
    row.append(dots, g); box.append(row); scene.append(box);
    function show() {
      const b = s.beats[i];
      setBg(b.bg || s.bg);
      $('p', box).innerHTML = `<span class="txt">${esc(b.t)}</span>`;
      [...dots.children].forEach((d, n) => d.classList.toggle('on', n === i));
      const want = b.cast.map(c => c[0]);
      scene.querySelectorAll('.ch').forEach(a => { if (!want.includes(a.dataset.c)) { a.classList.add('out'); a.dataset.c = ''; setTimeout(() => a.remove(), 420); } });
      b.cast.forEach(([n, x, h, f]) => {
        const left = `calc(690px + (100% - 720px) * ${x})`;
        let a = scene.querySelector(`.ch[data-c="${n}"]`);
        if (!a) { a = actor(n, left, h, f ? 'flip' : ''); scene.insertBefore(a, box); } else { a.style.left = left; a.style.height = h + 'px'; }
      });
    }
    show();
  }

  function dialogue(p, s) {
    const right = s.side === 'r';
    scene.append(scroll(s.ch));
    if (s.by) scene.append(actor(s.by, right ? '190px' : 'calc(100% - 250px)', 560, 'dim'));
    const t = el('section', 'panel talk' + (right ? ' r' : ''), `<p class="${s.t.length < 34 ? 's' : ''}"><span class="txt">“${esc(s.t)}”</span></p>`);
    const g = el('div', 'go'); g.append(...navs()); t.append(g, pill('Kabanata', () => FL.kabanata && FL.kabanata[s.ch] ? kabanata(s.ch) : go('chapters'), 'y sm kab'));
    scene.append(t);
    if (s.pair) scene.append(actor(s.pair, '160px', 600, 'speaker'));
    scene.append(actor(s.who, right ? 'calc(100% - 200px)' : s.pair ? '330px' : '200px', 640, 'speaker'));
    const tag = el('div', 'tag', esc(s.name || FL.names[s.who])); t.append(tag);
    if (s.pair) { tag.style.left = '260px'; $('p', t).style.left = '270px'; }
    t.style.zIndex = 7;
  }

  /* ---------- games ---------- */
  function sheet(title, text, pts) {
    sfx(pts > 0 ? 'good' : 'tap');
    const s = el('div', 'sheet', `${head(title, 74)}<div class="grow">${pts > 0 ? `<span class="plus">+${pts} puntos</span>` : ''}<p>${esc(text)}</p></div>`);
    s.setAttribute('role', 'status');
    const n = pill('Magpatuloy', next, 'big'); s.append(n); scene.append(s); n.focus({ preventScroll: true });
  }
  const GAMES = { memory, sequence, choice, who, word };

  function memory(p, s) {
    const guard = actor('guard', 'calc(100% - 170px)', 640); guard.style.zIndex = 6;
    const b = el('section', 'panel board mem', '<p class="ask">Hanapin ang magkakaparehong tauhan.</p><div class="cards"></div>');
    const foot = el('div', 'foot'), [bk, nx] = navs(!st.done[s.id]), mid = el('div', 'mid'); foot.append(bk, mid, nx); b.append(foot);
    scene.append(b, scroll(s.ch, 1, 'HANAPIN ANG KAPARES'), guard);
    let open = [], found = 0, busy = false; const my = token;
    const say = () => (mid.textContent = `Pares: ${found} / 4`); say();
    shuffle([...FL.memory, ...FL.memory]).forEach(([img, name]) => {
      const c = el('button', 'mc', `<span><b>?</b><i><img alt="" draggable="false" src="${art(img)}"></i></span>`);
      c.dataset.k = img; c.setAttribute('aria-label', 'Nakataob na baraha');
      if (st.done[s.id]) { c.classList.add('up', 'ok'); c.setAttribute('aria-label', name); found = 4; say(); }
      c.onclick = () => {
        if (busy || c.classList.contains('up')) return;
        c.classList.add('up'); c.setAttribute('aria-label', name); sfx('flip'); open.push(c);
        if (open.length < 2) return;
        const [x, y] = open; open = []; busy = true;
        if (x.dataset.k === y.dataset.k) setTimeout(() => {
          if (my !== token) return;
          x.classList.add('ok'); y.classList.add('ok'); found++; say(); busy = false;
          score(s.id, found * 5, found === 4);
          if (found === 4) setTimeout(() => my === token && sheet('MAGALING', 'Nahanap mo ang lahat ng pares.', 20), 450);
          else { sfx('good'); toast(`Tama! Si ${name}. +5 puntos`, 'ok'); }
        }, 420);
        else setTimeout(() => {
          if (my !== token) return;
          sfx('bad');
          [x, y].forEach(q => { q.classList.add('no'); setTimeout(() => q.classList.remove('up', 'no'), 360); q.setAttribute('aria-label', 'Nakataob na baraha'); });
          setTimeout(() => (busy = false), 420);
        }, 900);
      };
      $('.cards', b).append(c);
    });
  }

  function sequence(p, s) {
    const ans = FL.sequence, done = !!st.done[s.id];
    const b = el('section', 'panel board', '<p class="ask">Hilahin o pindutin ang mga larawan ayon sa daloy ng kuwento.</p>');
    const bank = el('div', 'row'), slots = el('div', 'row'), foot = el('div', 'foot');
    const [bk, nx] = navs(!done), chk = pill('Suriin', check, 'big'); chk.disabled = true; chk.hidden = done;
    foot.append(bk, chk, nx); b.append(slots, bank, foot);
    scene.append(b, scroll(s.ch, 1, 'AYUSIN ANG KUWENTO'));
    const slotEls = ans.map((_, i) => { const d = el('div', 'slot', `<em>${i + 1}</em>`); slots.append(d); return d; });
    const bays = ans.map(() => { const d = el('div', 'bay'); bank.append(d); return d; });
    let pts = 0, tries = 0;
    const inside = d => $('.tl', d);
    function refresh() { slotEls.forEach(d => d.classList.toggle('full', !!inside(d))); chk.disabled = !slotEls.every(inside); }
    function home(t) { bays.find(d => !inside(d)).append(t); }
    function put(t, slot) {
      const from = t.parentElement, o = inside(slot);
      if (o === t || o?.classList.contains('ok')) return;
      slot.append(t); if (o) from.append(o);
      sfx('place'); refresh();
    }
    const order = done ? ans.map((_, i) => i) : shuffle(ans.map((_, i) => i));
    if (!done && order.every((v, i) => v === i)) order.reverse();
    order.forEach((k, i) => {
      const t = el('button', 'tl', `<img alt="" draggable="false" src="${art(ans[k][0])}"><span>${ans[k][1]}</span>`); t.dataset.k = k;
      draggable(t, {
        locked: () => t.classList.contains('ok'), targets: () => slotEls.filter(d => !inside(d)?.classList.contains('ok')),
        tap: () => { if (t.parentElement.classList.contains('slot')) { home(t); sfx('place'); refresh(); } else { const e = slotEls.find(d => !inside(d)); if (e) put(t, e); } },
        drop: d => { if (d) put(t, d); else if (t.parentElement.classList.contains('slot')) { home(t); refresh(); } }
      });
      if (done) { t.classList.add('ok'); slotEls[i].append(t); } else bays[i].append(t);
    });
    refresh();
    function check() {
      tries++; let got = 0, right = 0;
      slotEls.forEach((d, i) => { const t = inside(d); if (+t.dataset.k === i) { right++; if (!t.classList.contains('ok')) { t.classList.add('ok'); got++; } } else home(t); });
      pts += got * (tries === 1 ? 2 : 1); refresh();
      score(s.id, pts, right === 5);
      if (right === 5) { chk.hidden = true; setTimeout(() => sheet('MAGALING', 'Iyan ang tamang daloy ng kuwento.', pts), 350); }
      else { sfx(got ? 'good' : 'bad'); toast(got ? `${right} sa 5 ang tama. Ayusin ang natitira.` : 'Wala pang tama. Subukan muli.', got ? 'ok' : 'bad'); }
    }
  }

  function options(s, root, onRight) {
    const n = s.o.length, w = el('div', 'opts n' + n), done = !!st.done[s.id]; let wrong = 0;
    s.o.forEach((o, i) => {
      const b = el('button', 'opt' + (o.length > 22 ? ' long' : o.length > 12 ? ' mid' : ''), `<u aria-hidden="true">${'ABC'[i]}</u>${esc(o)}`, () => {
        if (i !== s.a) { wrong++; b.classList.add('no'); b.disabled = true; sfx('bad'); return toast('Mali. Subukan muli.', 'bad'); }
        [...w.children].forEach(x => x.classList.add('lock')); b.classList.add('ok');
        const pts = wrong ? 5 : 10; score(s.id, pts, true); onRight?.();
        setTimeout(() => sheet('TAMA', s.why, pts), onRight ? 650 : 250);
      });
      if (done) { b.classList.add('lock'); if (i === s.a) b.classList.add('ok'); }
      w.append(b);
    });
    root.append(w); const nav = el('div', 'bnav'); nav.append(...navs(!done)); root.append(nav);
  }
  function choice(p, s) {
    const box = el('section', 'panel qbox', `<p>${esc(s.q)}</p>`);
    scene.append(box, scroll(s.ch, 1, 'TANONG')); options(s, scene);
  }
  function who(p, s) {
    const w = el('div', 'who'), f = el('section', 'panel fig', `<img class="blk" alt="Tauhan na gawa sa mga hugis at kulay" src="${art('fig_' + s.fig)}"><img class="real" alt="" src="${art(s.fig)}">`);
    if (st.done[s.id]) f.classList.add('shown');
    w.append(f, scroll(s.ch, 1, 'SINO ITO')); scene.append(w);
    options(s, w, () => f.classList.add('shown'));
  }
  function word(p, s) {
    const done = !!st.done[s.id];
    scene.append(el('div', 'pics', [1, 2, 3, 4].map(i => `<img alt="Larawan ${i}" draggable="false" src="${art(`pic_${p}_${i}`)}">`).join('')));
    const b = el('section', 'panel spell', '<p class="ask">Anong salita ang nasa mga larawan?</p><div class="slots"></div><div class="bank"></div>');
    const foot = el('div', 'foot'); foot.append(...navs(!done)); b.append(foot);
    scene.append(b, scroll(s.ch, 1, 'BUUIN ANG SALITA'));
    let wrong = 0, busy = false;
    const slots = [...s.word].map((c, i) => {
      const gap = s.show[i] === '_', d = el('button', 'sl' + (done ? ' ok' : gap ? ' e' : ''), done || !gap ? c : '');
      if (!gap || done) d.tabIndex = -1; else { d.setAttribute('aria-label', 'Bakanteng letra'); d.onclick = () => { if (d.lt && !busy) { take(d); sfx('place'); } }; }
      $('.slots', b).append(d); return d;
    });
    const gaps = slots.filter((_, i) => s.show[i] === '_');
    if (done) { $('.bank', b).remove(); return; }
    function take(d) { d.lt.classList.remove('used'); d.lt = null; d.textContent = ''; d.classList.remove('f'); }
    function put(t, d) {
      if (busy || !d) return;
      if (d.lt) take(d);
      d.lt = t; d.textContent = t.textContent; d.classList.add('f'); t.classList.add('used'); sfx('place');
      if (gaps.every(g => g.lt)) check();
    }
    function check() {
      busy = true;
      if (slots.every((d, i) => d.textContent === s.word[i])) {
        slots.forEach(d => { d.className = 'sl ok'; }); const pts = wrong ? 5 : 10; score(s.id, pts, true);
        setTimeout(() => sheet('TAMA', `Ang sagot ay ${s.word}.`, pts), 300);
      } else {
        wrong++; sfx('bad'); toast('Mali. Subukan muli.', 'bad');
        setTimeout(() => { gaps.forEach(take); busy = false; }, 650);
      }
    }
    shuffle([...gaps.map(g => s.word[slots.indexOf(g)]), ...s.extra]).forEach(c => {
      const t = el('button', 'lt', c);
      draggable(t, { locked: () => busy, targets: () => gaps, tap: () => put(t, gaps.find(g => !g.lt)), drop: d => put(t, d) });
      $('.bank', b).append(t);
    });
  }

  /* ---------- cover, home, chapters, end ---------- */
  function hero(castle = true) {
    setBg('hills');
    if (castle) { const c = el('img', 'castle-big'); c.src = art('castle'); c.alt = ''; c.draggable = false; scene.append(c); }
    const t = el('img', 'hero-title'); t.src = art('title'); t.alt = 'Florante at Laura'; scene.append(t);
  }
  function cover() {
    ['florante', 'laura', 'scroll', 'burger', 'bg_gate', 'duke', 'king', 'adolfo'].forEach(n => { new Image().src = art(n); });
    hero(); scene.append(el('div', 'hero-sub', 'Larong Aklat, Kabanata 26–30'));
    const f = el('form', 'form'); f.noValidate = true;
    const field = (id, label, ph, v, len) => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="text" maxlength="${len}" placeholder="${ph}" value="${esc(v)}" autocomplete="off" spellcheck="false" enterkeyhint="next"></div>`;
    f.innerHTML = field('u', 'Pangalan:', 'Juan Dela Cruz', st.user, 28) + field('n', 'Numero ng mag-aaral:', '2026-00123', st.student, 16) + '<button class="pill big" type="submit">Magsimula</button>';
    f.onsubmit = e => {
      e.preventDefault();
      const u = $('#u', f), n = $('#n', f), bad = [u, n].filter(i => !i.value.trim());
      bad.forEach(i => { const p = i.parentElement; p.classList.add('err'); setTimeout(() => p.classList.remove('err'), 600); });
      if (bad.length) { bad[0].focus(); return toast('Ilagay ang pangalan at numero ng mag-aaral.', 'bad'); }
      const k = pkey(u.value, n.value), known = store.profiles[k];
      st = known || (store.profiles[k] = blank(u.value.trim(), n.value.trim()));
      document.activeElement?.blur(); save(); sfx('good'); go('home');
      if (known?.pos) toast(`Maligayang pagbabalik, ${st.user}!`, 'ok');
    };
    scene.append(f);
  }
  function home() {
    hero();
    const l = actor('laura', 'calc(50% + 40px)', 560), f = actor('florante', 'calc(50% + 270px)', 590); scene.append(l, f);
    const b = el('nav', 'homebtns');
    const resume = st.pos > FIRST;
    b.append(pill(resume ? 'Ituloy' : 'Maglaro', () => { sfx('tap'); resume ? go(st.pos) : startChapter(26); }, 'big'));
    if (resume) b.append(pill('Bagong Laro', newGame, 'big y'), pill('Mga Kabanata', () => go('chapters'), 'big y'));
    b.append(pill('Paano Maglaro', howTo, 'big y'), pill('Talaan', record, 'big y'), pill('Mga Sagot', answers, 'big y'));
    scene.append(b);
    const h = el('div', 'hello', `<span>${esc(st.user)}, ${st.score} / ${TOTAL} puntos</span>`); h.append(el('button', '', 'Palitan', () => go('cover'))); scene.append(h);
    if (resume) $('.hello', scene).style.left = '530px';
  }
  function chapters() {
    setBg('hills');
    const w = el('section', 'caps', `<div>${head('MGA KABANATA', 62)}<div class="grid"></div></div>`);
    for (const ch in C) {
      const c = C[ch], games = Object.entries(S).filter(([, s]) => s.ch == ch && s.game);
      const fin = (st.seen[ch] || 0) >= c.end && games.every(([, s]) => st.done[s.id]);
      const name = { 26: 'Pagtataksil ni Adolfo', 27: 'Pagsasalaysay ni Aladin', 28: 'Pagsasalaysay ni Flerida', 29: 'Pagliligtas kay Laura', 30: 'Pagwawakas', 31: 'Mga laro at tanong' }[ch];
      const t = el('button', 'tile', `<span class="im" style="background-image:url(${art(c.thumb)})">${fin ? `<span class="done">${ICON.check}</span>` : ''}</span>${head(c.title || 'KABANATA ' + ch, 34)}<span class="sub">${name}</span>`, () => { sfx('tap'); startChapter(+ch); });
      t.setAttribute('aria-label', `${c.title || 'Kabanata ' + ch}, ${name}${fin ? ', tapos na' : ''}`);
      $('.grid', w).append(t);
    }
    scene.append(w);
    const h = pill('Unang Pahina', () => go('home'), 'y'); h.style.cssText = 'position:absolute;z-index:5;' + (W < 1600 ? 'left:14px;top:12px;height:56px;min-width:0;padding:0 18px;font-size:24px' : 'left:20px;top:22px'); scene.append(h);
  }
  function finish() {
    const missing = FL.labels.filter(([id]) => !st.done[id]).length;
    const sig = `${st.user}|${st.student}|${st.score}|${missing}`;
    if (!st.hist[0] || st.hist[0].sig !== sig) st.hist = [{ name: st.user, student: st.student, score: st.score, time: st.time, when: new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }), sig }, ...st.hist].slice(0, 12);
    save(); go('end'); sfx('win');
  }
  function end() {
    setBg('castle');
    scene.append(actor('laura', 'calc(100% - 400px)', 590), actor('florante', 'calc(100% - 180px)', 620));
    const r = st.score / TOTAL, stars = r >= .95 ? 5 : r >= .8 ? 4 : r >= .6 ? 3 : r >= .35 ? 2 : 1;
    const left = FL.labels.filter(([id]) => !st.done[id]).length;
    const msg = left ? `May ${left} gawain ka pang hindi natatapos. Balikan ang mga kabanata para mabuo ang iyong iskor.` : r >= .8 ? 'Napakahusay! Kabisado mo ang Kabanata 26 hanggang 30.' : 'Magaling! Balikan ang kuwento para mas tumaas pa ang iyong iskor.';
    const b = el('section', 'panel final', `${head('TAPOS NA', 84)}<div class="stars" role="img" aria-label="${stars} sa 5 bituin">${[1, 2, 3, 4, 5].map(i => ICON.star(i <= stars)).join('')}</div><div class="num">${st.score}<small> / ${TOTAL} puntos</small></div><p>${esc(st.user)}, ${esc(st.student)}. Oras: ${clock(st.time)}<br>${msg}</p>`);
    const g = el('div', 'btns'); g.append(pill('Mga Kabanata', () => go('chapters')), pill('Talaan', record, 'y'), pill('Maglaro Muli', again, 'y')); b.append(g); scene.append(b);
    if (r >= .6) for (let i = 0; i < 34; i++) { const c = el('i', 'cf'); c.style.cssText = `left:${Math.random() * 100}%;background:${['#FBCB6B', '#7EB9B9', '#F15E62', '#8FB65A', '#fff'][i % 5]};animation-duration:${2.6 + Math.random() * 2}s;animation-delay:${Math.random() * 1.6}s`; scene.append(c); }
  }
  function again() {
    const d = el('div', '', '<p style="margin-top:0">Babalik sa sero ang iskor at oras mo. Mananatili sa Talaan ang mga natapos mong laro.</p>'), g = el('div', 'btns');
    g.append(pill('Oo, magsimula muli', () => { Object.assign(st, { score: 0, res: {}, done: {}, time: 0, pos: 0, seen: {} }); save(); startChapter(26); }), pill('Huwag muna', closeModal, 'y')); d.append(g);
    openModal('SUBUKAN MULI', d);
  }
  /* "New Game" (client ask 12-20 00:03): back to the start without pressing Back page by page */
  function newGame() {
    const d = el('div', '', '<p style="margin-top:0">Magsisimula kang muli sa <b>Kabanata 26</b>. Babalik sa sero ang iskor at oras ng laro mo ngayon. Mananatili sa Talaan ang mga natapos mong laro.</p>'), g = el('div', 'btns');
    g.append(pill('Oo, bagong laro', () => { sfx('tap'); Object.assign(st, { score: 0, res: {}, done: {}, time: 0, pos: 0, seen: {} }); save(); startChapter(26); }), pill('Huwag muna', closeModal, 'y')); d.append(g);
    openModal('BAGONG LARO', d);
  }

  /* ---------- menu pages ---------- */
  /* ---------- Kabanata reader: exact chapter text from the client's STORY LINE doc (Jhoniss, 20:01) ---------- */
  function kabanata(ch) {
    const K = FL.kabanata || {}, ids = Object.keys(K).map(Number).sort((a, b) => a - b);
    if (!K[ch]) ch = ids[0];
    if (!K[ch]) return go('chapters');
    const k = K[ch];
    const tabs = ids.map(n => `<button type="button" class="pill ktab${n === ch ? ' on' : ''}" data-kab="${n}"${n === ch ? ' aria-current="page"' : ''}>${n}</button>`).join('');
    const verses = k.verses.map(([n, t]) => `<p class="kv"><span class="kn">${n}</span><span class="kt">${esc(t).replace(/\n/g, '<br>')}</span></p>`).join('');
    openModal('KABANATA ' + ch, `<div class="kread">
      <div class="ktabs" aria-label="Pumili ng kabanata">${tabs}</div>
      <h3 class="ksub">${esc(k.sub)}</h3>
      <p class="knote">Saknong ${k.verses[0][0]}–${k.verses[k.verses.length - 1][0]} mula sa aklat</p>
      <div class="kverses">${verses}</div>
      ${k.end ? `<p class="kend">— ${esc(k.end)} —</p>` : ''}
      ${k.modern ? `<h3 class="ksub">Modernong Tagalog</h3><p class="kmodern">${esc(k.modern)}</p>` : ''}
    </div>`);
    card.querySelectorAll('[data-kab]').forEach(b => { b.onclick = () => kabanata(Number(b.dataset.kab)); });
  }

  function howTo() {
    openModal('PAANO MAGLARO', `<ul class="rules">
      <li><b>Basahin</b>Pindutin ang Susunod para sundan ang kuwento, at Bumalik para balikan.</li>
      <li><b>Hanapin ang Kapares</b>Magbukas ng dalawang baraha. 5 puntos sa bawat magkaparehong tauhan.</li>
      <li><b>Ayusin ang Kuwento</b>Hilahin o pindutin ang larawan papunta sa tamang bilang. 2 puntos bawat tama sa unang subok.</li>
      <li><b>Mga Tanong</b>Piliin ang tamang sagot. 10 puntos sa unang subok, 5 kung umulit.</li>
      <li><b>Sino Ito?</b>Kilalanin ang tauhan mula sa hugis at kulay ng kanyang kasuotan.</li>
      <li><b>Buuin ang Salita</b>Apat na larawan, isang salita. Hilahin o pindutin ang mga letra.</li>
      <li><b>Iskor</b>${TOTAL} puntos ang pinakamataas. Nakatala ang iskor at oras mo sa Talaan.</li>
      <li><b>Mga Pagpipilian</b>Nasa itaas na kaliwa ng bawat pahina.</li></ul>`);
  }
  /* saved dates carry English month names, old records too, so they are translated when shown */
  const BUWAN = { Jan: 'Ene', Feb: 'Peb', Mar: 'Mar', Apr: 'Abr', May: 'Mayo', Jun: 'Hun', Jul: 'Hul', Aug: 'Ago', Sep: 'Set', Oct: 'Okt', Nov: 'Nob', Dec: 'Dis' };
  const petsa = w => String(w || '').replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/, (_, m) => BUWAN[m]);
  function record() {
    const rows = FL.labels.map(([id, l]) => `<tr><td>${l}</td><td class="n">${st.done[id] || st.res[id] ? `<b>${st.res[id] || 0}</b> / ${MAX[id]}` : 'Hindi pa'}</td></tr>`).join('');
    const all = Object.values(store.profiles).filter(p => p.user).sort((a, b) => b.score - a.score || a.time - b.time);
    openModal('TALAAN', `<div class="sum"><strong>${st.score}<small> / ${TOTAL}</small></strong><div><b>${esc(st.user)}</b><br>${esc(st.student)}<br>Oras: ${clock(st.time)}</div></div>
      <h3>Puntos bawat gawain</h3><table>${rows}</table>
      ${st.hist.length ? `<h3>Mga natapos na laro</h3><table><tr><th>Kailan</th><th class="n">Oras</th><th class="n">Iskor</th></tr>${st.hist.map(h => `<tr><td>${esc(petsa(h.when))}</td><td class="n">${clock(h.time)}</td><td class="n">${Number(h.score) || 0} / ${TOTAL}</td></tr>`).join('')}</table>` : ''}
      <h3>Mga mag-aaral na naglaro rito</h3><table><tr><th>Pangalan</th><th>Numero ng mag-aaral</th><th class="n">Oras</th><th class="n">Iskor</th></tr>${all.map(p => `<tr${p === st ? ' class="me"' : ''}><td>${esc(p.user)}</td><td>${esc(p.student)}</td><td class="n">${clock(p.time)}</td><td class="n">${p.score} / ${TOTAL}</td></tr>`).join('')}</table>`);
  }
  function answers() {
    const table = `<table>${FL.labels.map(([id, l]) => `<tr><td>${l}</td><td><b>${FL.answers[id]}</b></td></tr>`).join('')}</table>`;
    if (FL.labels.every(([id]) => st.done[id])) return openModal('MGA SAGOT', table);
    const d = el('div', '', '<p style="margin-top:0">Makikita rito ang sagot sa lahat ng laro. Subukan mo munang sagutan ang mga ito.</p>');
    const g = el('div', 'btns'); g.append(pill('Ipakita ang mga sagot', () => { d.innerHTML = table; }), pill('Bumalik', closeModal, 'y')); d.append(g);
    openModal('MGA SAGOT', d);
  }

  /* ---------- keyboard ---------- */
  addEventListener('keydown', e => {
    if (!modal.hidden) {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') { const f = [...card.querySelectorAll('button,[tabindex="0"]')]; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || document.activeElement === card)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
      return;
    }
    if (typeof cur !== 'number') return;
    if (e.key === 'Escape') return menu();
    const go = $('.narr .go, .talk .go, .bnav', scene); if (!go) return;
    if (e.key === 'ArrowRight') go.lastElementChild.click();
    if (e.key === 'ArrowLeft') go.firstElementChild.click();
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  window.__fl = { go, get cur() { return cur; }, get st() { return st; }, get audio() { return { ctx: ac ? ac.state : '', dur: musicBuf ? musicBuf.duration : 0, playing: !!musicSrc, muted: store.muted }; } };
  go('cover');
})();
