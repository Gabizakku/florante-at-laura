/* Florante at Laura — E-Book Game (Kabanata 26–30)
 * Static single-page build. Data: data.js (hotspot boxes in 1440x810 stage coords).
 */
(function () {
  'use strict';

  var KEY = 'fl_alaura_v1';
  var D = window.FL_DATA || { hot: {}, opts: {} };
  var bgEl = document.getElementById('bg');
  var layerEl = document.getElementById('layer');
  var hudEl = document.getElementById('hud');
  var toastEl = document.getElementById('toast');
  var modalEl = document.getElementById('modal');
  var modalCard = document.getElementById('modal-card');
  var stageEl = document.getElementById('stage');
  var appEl = document.getElementById('app');

  var TOTAL_MAX = 140;
  var CHAPTER_START = { 3: 26, 9: 27, 11: 28, 15: 29, 23: 30 };
  var MENU_TARGET = { 26: 3, 27: 9, 28: 11, 29: 15, 30: 23 };
  var ACTIVITIES = [8, 14, 17, 18, 27, 28, 29, 30, 31, 32, 33, 34, 35];

  var QUIZ = {
    17: { correct: 1, pts: 10, sub: 'Si Adolfo ang may pakana ng lahat.' },
    18: { correct: 1, pts: 10, sub: 'Si Menandro ang tumanggap ng liham ni Laura.' },
    27: { correct: 0, pts: 10, art: 'a53', name: 'Aladin', sub: 'Si Aladin, prinsipe ng Persya.' },
    28: { correct: 1, pts: 10, art: 'a44', name: 'Florante', sub: 'Si Florante, ang bayani ng Albanya.' },
    29: { correct: 1, pts: 10, art: 'a47', name: 'Flerida', sub: 'Si Flerida, ang maniningil ng pana.' },
    30: { correct: 0, pts: 10, art: 'a43', name: 'Laura', sub: 'Si Laura, ang iniibig ni Florante.' },
    31: { correct: 1, pts: 10, sub: 'Nasakop din ni Florante ang Etolya.' },
    32: { correct: 2, pts: 10, sub: 'Pumayag si Flerida na pakasalan ang Sultan kapalit ng kalayaan ni Aladin.' }
  };

  var WORDS = {
    33: { word: 'KALAYAAN', fixed: [0, 1, 1, 0, 0, 0, 1, 1], extras: ['E', 'G', 'I', 'O'] },
    34: { word: 'KATAPANGAN', fixed: [1, 0, 0, 0, 1, 1, 0, 1, 0, 1], extras: ['I', 'O', 'U'] },
    35: { word: 'TAKSIL', fixed: [0, 0, 1, 1, 0, 1], extras: ['E', 'O', 'N', 'S'] }
  };

  /* ---------- state: one record per student, keyed by user + student number ---------- */
  function pkey(u, n) { return String(u || '').trim().toLowerCase() + '|' + String(n || '').trim().toLowerCase(); }
  function newProfile(u, n) { return { user: u || '', student: n || '', score: 0, res: {}, hist: [], time: 0 }; }
  var store = { profiles: {}, last: '', muted: false };
  try {
    var raw = localStorage.getItem(KEY);
    var o = raw ? JSON.parse(raw) : null;
    if (o && o.profiles && typeof o.profiles === 'object') {
      store.profiles = o.profiles;
      store.last = o.last || '';
      store.muted = !!o.muted;
    } else if (o && (o.user || o.student || o.score)) {
      // migrate the old single-student save
      var mk = pkey(o.user, o.student);
      store.profiles[mk] = Object.assign(newProfile(o.user, o.student), { score: Number(o.score) || 0, res: o.res || {}, hist: o.hist || [] });
      store.last = mk;
    }
  } catch (e) {}
  Object.keys(store.profiles).forEach(function (k) {
    var pr = store.profiles[k];
    pr.score = Number(pr.score) || 0;
    if (!pr.res || typeof pr.res !== 'object') pr.res = {};
    if (!pr.hist) pr.hist = [];
    pr.time = Number(pr.time) || 0;
  });
  var curKey = store.last || '';
  var st = store.profiles[curKey] || newProfile('', '');

  function save() {
    try {
      if (st && (st.user || st.student)) { store.last = pkey(st.user, st.student); curKey = store.last; }
      localStorage.setItem(KEY, JSON.stringify(store));
    } catch (e) {}
  }
  function award(id, pts) {
    if (pts <= 0) return;
    st.res[id] = (st.res[id] || 0) + pts;
    st.score = (st.score || 0) + pts;
    save();
    renderHud();
  }

  /* ---------- play clock (elapsed time per student) ---------- */
  var playTimer = null, lastTick = 0, tickN = 0;
  function fmtTime(ms) {
    var s = Math.floor((ms || 0) / 1000), m = Math.floor(s / 60);
    s = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function tick() {
    var now = Date.now(), d = now - lastTick;
    lastTick = now;
    if (d > 0 && d < 30000) st.time = (st.time || 0) + d;
    var el = document.getElementById('timechip');
    if (el) el.textContent = '\u23f1 ' + fmtTime(st.time || 0);
    if (++tickN % 5 === 0) save();
  }
  function startPlayTimer() {
    var p = Number(cur);
    if (cur === 'cover' || cur === 'menu' || cur === 'end' || isNaN(p) || p < 3 || p > 35) return;
    lastTick = Date.now();
    if (!playTimer) playTimer = setInterval(tick, 1000);
  }
  function stopPlayTimer() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    if (lastTick) {
      var d = Date.now() - lastTick; lastTick = 0;
      if (d > 0 && d < 30000) { st.time = (st.time || 0) + d; save(); }
    }
  }

  /* ---------- small WebAudio sound effects ---------- */
  var actx = null;
  function audioCtx() {
    if (actx) return actx;
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
    return actx;
  }
  function tone(f, dur, when, type, vol) {
    var c = audioCtx(); if (!c) return;
    var t0 = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol || 0.07, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function sfx(kind) {
    if (store.muted) return;
    var c = audioCtx(); if (!c) return;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    if (kind === 'click') tone(720, 0.06, 0, 'triangle', 0.05);
    else if (kind === 'flip') tone(520, 0.08, 0, 'triangle', 0.06);
    else if (kind === 'place') tone(440, 0.07, 0, 'sine', 0.06);
    else if (kind === 'good') { tone(660, 0.12, 0, 'triangle', 0.08); tone(880, 0.16, 0.10, 'triangle', 0.08); }
    else if (kind === 'bad') { tone(190, 0.18, 0, 'sawtooth', 0.06); tone(150, 0.2, 0.12, 'sawtooth', 0.05); }
    else if (kind === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, i * 0.11, 'triangle', 0.08); }); }
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('button, .sq-tile, .wtile, .mcard, .opt, .mbtn') : null;
    if (t && !t.classList.contains('locked') && !t.classList.contains('used')) sfx('click');
  }, true);

  function isDone(id) { return st.res[id] !== undefined; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- viewport scaling ---------- */
  var viewScale = 1;
  function fit() {
    var vw = window.innerWidth || 1440, vh = window.innerHeight || 810;
    var s = Math.min(vw / 1440, vh / 810);
    viewScale = s || 1;
    stageEl.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg, type, ms) {
    type = type || 'info';
    toastEl.textContent = msg;
    toastEl.className = 'show ' + type;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = ''; }, ms || 1700);
  }

  /* ---------- modal ---------- */
  function openModal() { modalEl.classList.remove('hidden'); }
  function closeModal() { modalEl.classList.add('hidden'); modalCard.innerHTML = ''; }
  modalEl.addEventListener('click', function (e) { if (e.target === modalEl) closeModal(); });
  window.__closeModal = closeModal;

  function closeBtn() {
    return '<button class="mclose" aria-label="Isara" onclick="window.__closeModal()">✕</button>';
  }

  /* ---------- hotspots ---------- */
  function hot(box, fn, label, extraCls) {
    var b = document.createElement('button');
    b.className = 'hot' + (extraCls ? ' ' + extraCls : '');
    b.style.left = box[0] + 'px';
    b.style.top = box[1] + 'px';
    b.style.width = (box[2] - box[0]) + 'px';
    b.style.height = (box[3] - box[1]) + 'px';
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', function (e) { e.preventDefault(); fn(b); });
    layerEl.appendChild(b);
    return b;
  }

  /* ---------- HUD column: score, play clock, sound toggle ---------- */
  function renderHud() {
    if (cur === 'cover') return;
    var col = hudEl.querySelector('.hudcol');
    if (!col) { col = document.createElement('div'); col.className = 'hudcol'; hudEl.appendChild(col); }
    col.innerHTML = '';
    var p = Number(cur);
    if (ACTIVITIES.indexOf(p) >= 0) {
      var c = document.createElement('div');
      c.className = 'scorechip';
      c.textContent = '★ ' + (st.score || 0) + ' / ' + TOTAL_MAX;
      col.appendChild(c);
    }
    if (!isNaN(p) && p >= 3 && p <= 35) {
      var tc = document.createElement('div');
      tc.className = 'timechip'; tc.id = 'timechip';
      tc.textContent = '\u23f1 ' + fmtTime(st.time || 0);
      col.appendChild(tc);
    }
    var sb = document.createElement('button');
    sb.type = 'button';
    sb.className = 'soundbtn';
    sb.setAttribute('aria-label', store.muted ? 'Buksan ang tunog' : 'I-mute ang tunog');
    sb.title = sb.getAttribute('aria-label');
    sb.textContent = store.muted ? '\ud83d\udd07' : '\ud83d\udd0a';
    sb.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      store.muted = !store.muted;
      sb.textContent = store.muted ? '\ud83d\udd07' : '\ud83d\udd0a';
      sb.setAttribute('aria-label', store.muted ? 'Buksan ang tunog' : 'I-mute ang tunog');
      if (!store.muted) sfx('click');
      save();
    });
    col.appendChild(sb);
  }

  /* ---------- routing ---------- */
  var cur = 'cover';
  function go(s) {
    stopPlayTimer();
    cur = s;
    closeModal();
    layerEl.innerHTML = '';
    hudEl.innerHTML = '';
    render();
    renderHud();
    layerEl.classList.remove('pagein'); void layerEl.offsetWidth; layerEl.classList.add('pagein');
    startPlayTimer();
  }
  function nextPage() {
    var p = Number(cur);
    if (p >= 35) { finish(); return; }
    go(p + 1);
  }
  function backPage() {
    var p = Number(cur);
    if (CHAPTER_START[p]) { go('menu'); return; }
    if (p > 3) go(p - 1); else go('menu');
  }
  function finish() {
    var sig = (st.user || '') + '|' + st.student + '|' + st.score + '|' + (st.time || 0);
    if (!st.hist.length || st.hist[0].sig !== sig) {
      st.hist.unshift({ name: st.user, student: st.student, score: st.score, time: st.time || 0, when: new Date().toLocaleString(), sig: sig });
      st.hist = st.hist.slice(0, 12);
      save();
    }
    sfx('win');
    go('end');
  }

  function preloadNext() {
    var p = Number(cur);
    if (!isNaN(p) && p < 35) { var im = new Image(); im.src = 'assets/bg/s' + String(p + 1).padStart(2, '0') + '.webp'; }
  }

  function render() {
    if (cur === 'cover') return renderCover();
    if (cur === 'menu') return renderMenu();
    if (cur === 'end') return renderEnd();
    var p = Number(cur);
    bgEl.src = 'assets/bg/s' + String(p).padStart(2, '0') + '.webp';
    preloadNext();
    addBaseHotspots(p);
    if (p === 8) initMemory();
    else if (p === 14) initSeq();
    else if (QUIZ[p]) initQuiz(p);
    else if (WORDS[p]) initWord(p);
  }

  function addBaseHotspots(p) {
    var h = D.hot[String(p)] || {};
    if (h.next) hot(h.next, nextPage, 'Next >>'); else addNav(p, 'next');
    if (h.back) hot(h.back, backPage, '<< Back'); else addNav(p, 'back');
    if (h.kabanata) hot(h.kabanata, function () { go('menu'); }, 'Kabanata');
    if (h.menu) hot(h.menu, function () { go('menu'); }, 'Menu');
  }

  // The source PDF only draws Next>>/<<Back on some pages; draw real pills for the rest
  // (lower bottom band, clear of text/options everywhere except p32 where it is tighter).
  function addNav(p, kind) {
    var small = (p === 32);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mnav' + (small ? ' small' : '');
    b.style.top = (small ? 770 : 744) + 'px';
    b.style.height = (small ? 38 : 60) + 'px';
    if (kind === 'next') {
      b.textContent = 'Next>>';
      b.setAttribute('aria-label', 'Next >>');
      b.style.left = '1216px'; b.style.width = '148px';
      b.addEventListener('click', nextPage);
    } else {
      b.textContent = '<<Back';
      b.setAttribute('aria-label', '<< Back');
      b.style.left = '964px'; b.style.width = '152px';
      b.addEventListener('click', backPage);
    }
    layerEl.appendChild(b);
    return b;
  }

  function addNextButton() {
    var b = document.createElement('button');
    b.className = 'pill-blue btn-next';
    b.textContent = 'Next >>';
    b.addEventListener('click', nextPage);
    layerEl.appendChild(b);
    return b;
  }

  /* ---------- cover ---------- */
  function renderCover() {
    bgEl.src = 'assets/bg/s01.webp';
    if (!st.user) st.user = ''; if (!st.student) st.student = '';
    function mkInput(id, left, top, width, ph, value, maxlen, mode) {
      var inp = document.createElement('input');
      inp.id = id; inp.className = 'cover-input';
      inp.style.left = left + 'px'; inp.style.top = top + 'px';
      inp.style.width = width + 'px'; inp.style.height = '62px';
      inp.type = 'text'; inp.maxLength = maxlen; inp.placeholder = ph;
      inp.value = value || ''; inp.autocomplete = 'off'; inp.spellcheck = false;
      if (mode === 'num') { inp.inputMode = 'numeric'; inp.pattern = '[0-9]*'; }
      inp.setAttribute('aria-label', id === 'inp-user' ? 'User' : 'Student number');
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') startFromCover(); });
      layerEl.appendChild(inp);
      return inp;
    }
    mkInput('inp-user', 226, 346, 436, 'Pangalan', st.user, 28);
    mkInput('inp-student', 374, 462, 288, 'e.g. 2026-00123', st.student, 14, 'num');

    var b = document.createElement('button');
    b.id = 'btn-start'; b.className = 'pill-blue start-btn';
    b.textContent = 'START';
    b.addEventListener('click', startFromCover);
    layerEl.appendChild(b);
  }

  function startFromCover() {
    var uEl = document.getElementById('inp-user');
    var nEl = document.getElementById('inp-student');
    if (!uEl || !nEl) return;
    var u = uEl.value.trim(), n = nEl.value.trim();
    if (!u || !n) {
      if (!u) { uEl.classList.add('err'); setTimeout(function () { uEl.classList.remove('err'); }, 500); }
      if (!n) { nEl.classList.add('err'); setTimeout(function () { nEl.classList.remove('err'); }, 500); }
      toast('Ilagay ang pangalan at student number.', 'bad');
      return;
    }
    var k = pkey(u, n);
    var known = !!store.profiles[k];
    if (!known) store.profiles[k] = newProfile(u, n);
    st = store.profiles[k];
    st.user = u; st.student = n;
    curKey = k;
    save();
    if (known && (st.score || Object.keys(st.res).length)) toast('Maligayang pagbabalik, ' + u + '!', 'ok', 1500);
    go('menu');
  }

  /* ---------- menu ---------- */
  var MENU_BOX = {
    26: [214, 236, 470, 486], 27: [500, 236, 800, 486], 28: [820, 236, 1118, 486],
    29: [345, 528, 660, 718], 30: [678, 528, 966, 718]
  };

  function renderMenu() {
    bgEl.src = 'assets/bg/s02.webp';
    Object.keys(MENU_BOX).forEach(function (ch) {
      hot(MENU_BOX[ch], function () { go(MENU_TARGET[ch]); }, 'Kabanata ' + ch);
    });
    var bk = (D.hot['2'] || {}).back || [983.8, 686.9, 1113, 767.4];
    hot(bk, function () { go('cover'); }, 'Back');

    addMenuBtn('HOW TO PLAY', 44, 736, 196, openHowTo);
    addMenuBtn('RECORD', 250, 736, 124, openRecord);
    addMenuBtn('ANSWER', 384, 736, 128, openAnswer);
  }

  function addMenuBtn(label, left, top, w, fn) {
    var b = document.createElement('button');
    b.className = 'pill-blue small';
    b.textContent = label;
    b.style.cssText = 'position:absolute;left:' + left + 'px;top:' + top + 'px;width:' + w + 'px;height:46px;padding:0;font-size:17px;';
    b.addEventListener('click', fn);
    layerEl.appendChild(b);
  }

  /* ---------- quiz (MCQ + character ID) ---------- */
  function initQuiz(p) {
    var q = QUIZ[p];
    if (q.art) {
      var box = document.createElement('div');
      box.className = 'qart';
      box.style.cssText = 'left:534px;top:114px;width:380px;height:336px;';
      var img = document.createElement('img');
      img.src = 'assets/img/char_' + q.art + '.png';
      img.alt = q.name || '';
      box.appendChild(img);
      layerEl.appendChild(box);
    }
    var opts = (D.opts && D.opts[String(p)]) || [];
    var already = isDone('q' + p);
    opts.forEach(function (o, i) {
      var el = hot([o[0], o[1], o[2], o[3]], function (b) { pickOption(p, i, b); }, 'Sagot: ' + o[4], 'opt');
      if (already && i === q.correct) el.classList.add('opt-correct', 'locked');
    });
    if (already) addNextButton();
  }

  function pickOption(p, i, el) {
    var q = QUIZ[p];
    if (el.classList.contains('locked')) return;
    if (i === q.correct) {
      var already = isDone('q' + p);
      el.classList.add('opt-correct', 'locked');
      sfx('good');
      if (!already) award('q' + p, q.pts);
      showResult({
        title: 'Tama!', sub: q.sub || '', pts: already ? 0 : q.pts,
        nextLabel: 'Magpatuloy >>', onNext: nextPage
      });
    } else {
      el.classList.add('opt-wrong');
      sfx('bad');
      toast('Mali — subukan muli!', 'bad', 1300);
      setTimeout(function () { el.classList.remove('opt-wrong'); }, 650);
    }
  }

  /* ---------- result modal ---------- */
  function showResult(o) {
    var html = '<div class="center">' +
      '<div class="rk">' + (o.pts > 0 ? '🎉' : '📖') + '</div>' +
      '<h2 class="rtitle">' + esc(o.title) + '</h2>' +
      (o.sub ? '<p class="rsub">' + esc(o.sub) + '</p>' : '') +
      (o.pts > 0 ? '<div style="margin-top:12px"><span class="rpts">+' + o.pts + ' puntos</span></div>' : '') +
      '<div class="mrow" style="justify-content:center"><button class="mbtn" id="mnext">' + esc(o.nextLabel || 'Magpatuloy >>') + '</button></div>' +
      '</div>';
    modalCard.innerHTML = html;
    openModal();
    var b = document.getElementById('mnext');
    if (b) {
      b.focus();
      b.addEventListener('click', function () { closeModal(); if (o.onNext) o.onNext(); });
    }
  }

  /* ---------- memory game (page 8, Kabanata 26) ---------- */
  var MEM_POS = {
    t1: [349, 222, 121, 219], t2: [499, 222, 121, 219], t3: [648, 222, 121, 219],
    t4: [797, 222, 121, 219], t5: [946, 222, 121, 219],
    b1: [498, 467, 121, 219], b2: [647, 467, 121, 219], b3: [797, 467, 121, 219]
  };
  var MEM_PAIR = { t1: 'L', t2: 'P', t3: 'K', t4: 'A', t5: 'P', b1: 'A', b2: 'K', b3: 'L' };
  var MEM_KEYS = ['t1', 't2', 't3', 't4', 't5', 'b1', 'b2', 'b3'];

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function initMemory() {
    var saved = isDone('mem8');
    var first = null, lock = false, matched = 0;
    // card order (positions) shuffle their characters; keep original pair matching
    var keys = MEM_KEYS.slice();
    if (!saved) shuffle(keys);

    MEM_KEYS.forEach(function (posId, n) {
      var pos = MEM_POS[posId];
      var k = saved ? MEM_PAIR[posId] : MEM_PAIR[keys[n]];
      var card = document.createElement('div');
      card.className = 'mcard';
      card.dataset.k = k;
      card.style.cssText = 'left:' + pos[0] + 'px;top:' + pos[1] + 'px;width:' + pos[2] + 'px;height:' + pos[3] + 'px;';
      card.innerHTML =
        '<div class="mci">' +
          '<div class="mface mback">?<small>FLORANTE</small></div>' +
          '<div class="mface mfront"><img alt="" draggable="false" src="assets/img/mem_' + posId + '.png"></div>' +
        '</div>';
      layerEl.appendChild(card);

      if (saved) {
        card.classList.add('flipped', 'matched');
      } else {
        card.addEventListener('click', function () {
          if (lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
          card.classList.add('flipped');
          sfx('flip');
          if (!first) { first = card; return; }
          var a = first, b = card; first = null; lock = true;
          if (a.dataset.k === b.dataset.k) {
            setTimeout(function () {
              a.classList.add('matched'); b.classList.add('matched');
              matched += 2;
              sfx('good');
              award('mem8', 5);
              toast('Tama! +5 puntos', 'ok', 1100);
              lock = false;
              if (matched >= 8) {
                setTimeout(function () {
                  showResult({
                    title: 'Nakumpleto!', sub: 'Nahanap mo ang lahat ng pares ng card.', pts: 0,
                    nextLabel: 'Magpatuloy >>', onNext: nextPage
                  });
                }, 420);
              }
            }, 430);
          } else {
            setTimeout(function () {
              a.classList.remove('flipped'); b.classList.remove('flipped');
              sfx('bad');
              lock = false;
            }, 820);
          }
        });
      }
    });

    if (saved) addNextButton();
  }

  /* ---------- sequencing (page 14, Kabanata 28) ---------- */
  var SEQ_POS = {
    tile_p1: [264, 178, 288, 120], tile_p2: [576, 178, 288, 120], tile_p3: [888, 178, 288, 120],
    tile_p4: [420, 306, 288, 120], tile_p5: [732, 306, 288, 120]
  };
  var SEQ_SLOTS = [
    [264, 452, 288, 120], [576, 452, 288, 120], [888, 452, 288, 120],
    [420, 580, 288, 120], [732, 580, 288, 120]
  ];
  var SEQ_CORRECT = ['tile_p5', 'tile_p1', 'tile_p4', 'tile_p3', 'tile_p2'];
  var SEQ_ORDER = ['tile_p1', 'tile_p2', 'tile_p3', 'tile_p4', 'tile_p5'];

  function initSeq() {
    // cover the mock's baked board with a clean panel of the same colour
    var cover = document.createElement('div');
    cover.className = 'sq-cover';
    cover.style.cssText = 'left:118px;top:160px;width:1206px;height:630px;border-radius:26px;';
    layerEl.appendChild(cover);

    var saved = isDone('seq14');
    var tileEls = {};
    var slots = SEQ_SLOTS.map(function (b, i) {
      var s = document.createElement('div');
      s.className = 'sq-slot';
      s.style.cssText = 'left:' + b[0] + 'px;top:' + b[1] + 'px;width:' + b[2] + 'px;height:' + b[3] + 'px;';
      s.dataset.i = i;
      layerEl.appendChild(s);
      return s;
    });
    var slotBoxes = SEQ_SLOTS;
    var checkBtn = null;

    function tileInSlot(i) { return layerEl.querySelector('.sq-tile[data-slot="' + i + '"]'); }
    function placeInSlot(key, slotIdx, locked) {
      var el = tileEls[key], b = slotBoxes[slotIdx];
      el.style.left = b[0] + 'px'; el.style.top = b[1] + 'px';
      el.style.width = b[2] + 'px'; el.style.height = b[3] + 'px';
      el.dataset.slot = slotIdx;
      slots[slotIdx].classList.add('filled');
      if (locked) el.classList.add('locked');
    }
    function returnToBank(key) {
      var el = tileEls[key], b = SEQ_POS[key];
      el.style.left = b[0] + 'px'; el.style.top = b[1] + 'px';
      el.style.width = b[2] + 'px'; el.style.height = b[3] + 'px';
      delete el.dataset.slot;
    }
    function firstEmptySlot() {
      for (var i = 0; i < slots.length; i++) if (!tileInSlot(i)) return i;
      return -1;
    }
    function refreshFilled() {
      slots.forEach(function (s) {
        s.classList.remove('filled');
        if (tileInSlot(s.dataset.i)) s.classList.add('filled');
      });
    }
    function refreshCheck() {
      var allPlaced = slots.every(function (s) { return !!tileInSlot(s.dataset.i); });
      if (allPlaced && !checkBtn) {
        checkBtn = document.createElement('button');
        checkBtn.className = 'pill-blue btn-float';
        checkBtn.textContent = 'SURIIN';
        checkBtn.style.cssText = 'left:620px;top:742px;width:200px;height:46px;font-size:21px;';
        checkBtn.addEventListener('click', checkSeq);
        layerEl.appendChild(checkBtn);
      } else if (!allPlaced && checkBtn) {
        checkBtn.remove(); checkBtn = null;
      }
    }
    function checkSeq() {
      var newly = 0;
      slots.forEach(function (s, i) {
        var el = layerEl.querySelector('.sq-tile[data-slot="' + i + '"]');
        if (!el || el.classList.contains('locked')) return;
        if (el.dataset.key === SEQ_CORRECT[i]) {
          el.classList.add('locked');
          newly++;
        } else {
          delete el.dataset.slot;
          returnToBank(el.dataset.key);
        }
      });
      refreshFilled();
      refreshCheck();
      if (newly > 0) { award('seq14', newly * 2); sfx('good'); toast('Tama ang ' + newly + ' larawan! +' + (newly * 2) + ' puntos', 'ok', 1300); }
      var allLocked = slots.every(function (s, i) {
        var el = layerEl.querySelector('.sq-tile[data-slot="' + i + '"]');
        return el && el.classList.contains('locked');
      });
      if (allLocked) {
        if (checkBtn) { checkBtn.remove(); checkBtn = null; }
        setTimeout(function () {
          showResult({
            title: 'Nakumpleto!', sub: 'Tamang pagkakasunod-sunod ng mga pangyayari sa Kabanata 28.', pts: 0,
            nextLabel: 'Magpatuloy >>', onNext: nextPage
          });
        }, 350);
      } else if (newly === 0) {
        sfx('bad');
        toast('Wala pang tama — subukan muli!', 'bad', 1300);
      }
    }

    function tapTile(key) {
      var t = tileEls[key];
      if (!t || t.classList.contains('locked')) return;
      if (t.dataset.slot !== undefined) {
        delete t.dataset.slot;
        returnToBank(key);
        refreshFilled(); refreshCheck();
        return;
      }
      var i = firstEmptySlot();
      if (i < 0) { toast('Puno na ang lahat ng kahon — pindutin ang isang larawan para ibalik.', 'info', 1500); return; }
      placeInSlot(key, i, false);
      sfx('place');
      refreshFilled(); refreshCheck();
    }

    // pointer drag-and-drop (mouse, touch, pen): drop a tile on a slot to place it there
    function slotAtPoint(cx, cy) {
      for (var i = 0; i < slots.length; i++) {
        var r = slots[i].getBoundingClientRect();
        if (cx >= r.left - 6 && cx <= r.right + 6 && cy >= r.top - 6 && cy <= r.bottom + 6) return i;
      }
      return -1;
    }
    function onBoard(cx, cy) {
      var r = cover.getBoundingClientRect();
      return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
    }
    function dropTile(key, cx, cy) {
      var t = tileEls[key];
      if (!t || t.classList.contains('locked')) return;
      var si = slotAtPoint(cx, cy);
      var from = t.dataset.slot !== undefined ? Number(t.dataset.slot) : -1;
      if (si >= 0) {
        if (si === from) return;
        var occ = tileInSlot(si);
        if (occ && occ !== t) {
          var okey = occ.dataset.key;
          if (from >= 0) { delete occ.dataset.slot; placeInSlot(okey, from, false); }
          else { delete occ.dataset.slot; returnToBank(okey); }
        }
        placeInSlot(key, si, false);
        sfx('place');
      } else if (from >= 0 && onBoard(cx, cy)) {
        delete t.dataset.slot;
        returnToBank(key);
        sfx('place');
      }
      refreshFilled(); refreshCheck();
    }

    SEQ_ORDER.forEach(function (key) {
      var p = SEQ_POS[key];
      var t = document.createElement('div');
      t.className = 'sq-tile';
      t.style.cssText = 'left:' + p[0] + 'px;top:' + p[1] + 'px;width:' + p[2] + 'px;height:' + p[3] + 'px;';
      t.innerHTML = '<img src="assets/img/' + key + '.png" alt="">';
      t.dataset.key = key;
      t.addEventListener('click', function () {
        if (t.dataset.noclick) { delete t.dataset.noclick; return; }
        tapTile(key);
      });
      var drag = null;
      t.addEventListener('pointerdown', function (e) {
        if (t.classList.contains('locked') || e.button > 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        try { t.setPointerCapture(e.pointerId); } catch (err) {}
      });
      t.addEventListener('pointermove', function (e) {
        if (!drag || drag.id !== e.pointerId) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 8) { drag.moved = true; t.classList.add('dragging'); }
        if (drag.moved) {
          t.style.transform = 'translate(' + (dx / viewScale) + 'px,' + (dy / viewScale) + 'px) scale(1.03)';
          e.preventDefault();
        }
      });
      function endDrag(e, cancel) {
        if (!drag || drag.id !== e.pointerId) return;
        var d = drag; drag = null;
        t.style.transform = '';
        t.classList.remove('dragging');
        if (!d.moved) return;
        t.dataset.noclick = '1';
        setTimeout(function () { delete t.dataset.noclick; }, 180);
        if (!cancel) dropTile(key, e.clientX, e.clientY);
      }
      t.addEventListener('pointerup', function (e) { endDrag(e, false); });
      t.addEventListener('pointercancel', function (e) { endDrag(e, true); });
      tileEls[key] = t;
      layerEl.appendChild(t);
    });

    if (saved) {
      SEQ_CORRECT.forEach(function (key, i) { placeInSlot(key, i, true); });
      refreshFilled();
      addNextButton();
    }
  }

  /* ---------- 4 Pics 1 Word (pages 33–35) ---------- */
  function initWord(p) {
    var w = WORDS[p];
    var n = w.word.length;
    var saved = isDone('w' + p);

    var bar = document.createElement('div');
    bar.className = 'wbar';
    bar.style.cssText = 'left:296px;top:664px;width:848px;height:140px;';
    layerEl.appendChild(bar);

    var sw = 48, gap = 6;
    var total = n * sw + (n - 1) * gap;
    var x0 = Math.round(720 - total / 2), sy = 686;
    var slotEls = [];
    for (var i = 0; i < n; i++) {
      var s = document.createElement('div');
      s.className = 'wslot ' + (w.fixed[i] ? 'fixed' : 'blank');
      s.style.left = (x0 + i * (sw + gap)) + 'px';
      s.style.top = sy + 'px';
      s.dataset.i = i;
      if (w.fixed[i]) s.textContent = w.word[i];
      layerEl.appendChild(s);
      slotEls.push(s);
    }

    var hiddenIdx = [];
    for (var j = 0; j < n; j++) if (!w.fixed[j]) hiddenIdx.push(j);

    if (saved) {
      hiddenIdx.forEach(function (idx) { slotEls[idx].textContent = w.word[idx]; slotEls[idx].classList.add('ok'); });
      addNextButton();
      return;
    }

    var letters = hiddenIdx.map(function (i) { return w.word[i]; }).concat(w.extras);
    shuffle(letters);
    var tw = 48, tg = 6;
    var tt = letters.length * tw + (letters.length - 1) * tg;
    var tx0 = Math.round(720 - tt / 2), ty = 752;
    var tiles = [];

    function tileByK(k) {
      for (var z = 0; z < tiles.length; z++) if (Number(tiles[z].dataset.k) === Number(k)) return tiles[z];
      return null;
    }
    function nextBlank() {
      for (var k = 0; k < n; k++) if (!w.fixed[k] && !slotEls[k].dataset.tile) return k;
      return -1;
    }
    function countFilled() {
      var c = 0;
      for (var k = 0; k < n; k++) if (slotEls[k].dataset.tile !== undefined) c++;
      return c;
    }
    function unuse(t) {
      if (!t || t.dataset.where === undefined) return;
      var k = Number(t.dataset.where), s = slotEls[k];
      if (s.dataset.tile === t.dataset.k) { delete s.dataset.tile; s.textContent = ''; s.classList.remove('filled'); }
      delete t.dataset.where;
      t.classList.remove('used');
    }
    function putIn(t, k) {
      if (!t || k < 0) return false;
      var s = slotEls[k];
      if (w.fixed[k] || s.classList.contains('ok')) return false;
      if (t.dataset.where !== undefined) {
        var oldK = Number(t.dataset.where);
        if (oldK !== k) {
          var os = slotEls[oldK];
          if (os.dataset.tile === t.dataset.k) { delete os.dataset.tile; os.textContent = ''; os.classList.remove('filled'); }
        }
      }
      if (s.dataset.tile !== undefined) {
        var prev = tileByK(s.dataset.tile);
        if (prev && prev !== t) { delete prev.dataset.where; prev.classList.remove('used'); }
      }
      s.textContent = t.textContent;
      s.classList.add('filled');
      s.dataset.tile = t.dataset.k;
      t.classList.add('used');
      t.dataset.where = k;
      sfx('place');
      if (countFilled() === hiddenIdx.length) setTimeout(checkWord, 260);
      return true;
    }
    function useTile(t) {
      if (!t || t.classList.contains('used')) return;
      var k = nextBlank();
      if (k < 0) return;
      putIn(t, k);
    }
    function clearAll() {
      tiles.forEach(function (t) { unuse(t); });
    }
    function checkWord() {
      if (isDone('w' + p)) return;
      var ok = hiddenIdx.every(function (idx) { return slotEls[idx].textContent === w.word[idx]; });
      if (ok) {
        hiddenIdx.forEach(function (idx) {
          slotEls[idx].textContent = w.word[idx];
          slotEls[idx].classList.add('ok');
          slotEls[idx].classList.remove('filled');
          delete slotEls[idx].dataset.tile;
        });
        tiles.forEach(function (t) { t.classList.add('used'); });
        sfx('good');
        award('w' + p, 10);
        showResult({
          title: 'Tama!', sub: 'Ang sagot ay ' + w.word + '.', pts: 10,
          nextLabel: 'Magpatuloy >>', onNext: nextPage
        });
      } else {
        sfx('bad');
        toast('Mali — subukan muli!', 'bad', 1200);
        setTimeout(clearAll, 300);
      }
    }
    slotEls.forEach(function (s) {
      s.addEventListener('click', function () {
        if (s.dataset.tile === undefined || s.classList.contains('ok')) return;
        var tile = tileByK(s.dataset.tile);
        if (tile) unuse(tile);
      });
    });

    // pointer drag-and-drop (mouse, touch, pen)
    function slotAtPoint(cx, cy) {
      for (var k = 0; k < n; k++) {
        if (w.fixed[k]) continue;
        var r = slotEls[k].getBoundingClientRect();
        if (cx >= r.left - 6 && cx <= r.right + 6 && cy >= r.top - 6 && cy <= r.bottom + 6) return k;
      }
      return -1;
    }
    function attachTileDrag(t) {
      var drag = null;
      t.addEventListener('pointerdown', function (e) {
        if (e.button > 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        try { t.setPointerCapture(e.pointerId); } catch (err) {}
      });
      t.addEventListener('pointermove', function (e) {
        if (!drag || drag.id !== e.pointerId) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 8) { drag.moved = true; t.classList.add('dragging'); }
        if (drag.moved) {
          t.style.transform = 'translate(' + (dx / viewScale) + 'px,' + (dy / viewScale) + 'px) scale(1.06)';
          e.preventDefault();
        }
      });
      function done(e, cancel) {
        if (!drag || drag.id !== e.pointerId) return;
        var d = drag; drag = null;
        t.style.transform = '';
        t.classList.remove('dragging');
        if (!d.moved) return;
        t.dataset.noclick = '1';
        setTimeout(function () { delete t.dataset.noclick; }, 180);
        if (cancel) return;
        var k = slotAtPoint(e.clientX, e.clientY);
        if (k >= 0 && !w.fixed[k]) { putIn(t, k); return; }
        // dropped outside the slots: send a used tile back to the bank
        var r = bar.getBoundingClientRect();
        var inBar = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom + 8;
        if (inBar && t.dataset.where !== undefined) unuse(t);
      }
      t.addEventListener('pointerup', function (e) { done(e, false); });
      t.addEventListener('pointercancel', function (e) { done(e, true); });
    }

    letters.forEach(function (ch, k) {
      var t = document.createElement('div');
      t.className = 'wtile';
      t.textContent = ch;
      t.style.left = (tx0 + k * (tw + tg)) + 'px';
      t.style.top = ty + 'px';
      t.dataset.k = k;
      t.addEventListener('click', function () {
        if (t.dataset.noclick) { delete t.dataset.noclick; return; }
        useTile(t);
      });
      attachTileDrag(t);
      layerEl.appendChild(t);
      tiles.push(t);
    });
  }

  function openHowTo() {
    modalCard.innerHTML =
      closeBtn() +
      '<h2>PAANO MAGLARO</h2>' +
      '<p>Ang <b>Florante at Laura E-Book Game</b> ay interactive na babasahin para sa <b>Kabanata 26–30 (Pagwawakas)</b>. Pagsasamahin ang salaysay, usapan ng mga tauhan, at mga mini-game.</p>' +
      '<ol>' +
      '<li><b>Chapter menu:</b> piliin ang Kabanata 26–30. Maaari ring magpatuloy sa <b>Next &gt;&gt;</b> at bumalik sa <b>&lt;&lt; Back</b>.</li>' +
      '<li><b>Kabanata</b> (o ang menu sa itaas-kaliwa) ay nagbabalik sa chapter menu.</li>' +
      '<li><b>Mga laro:</b> Memory Game (tapatin ang pares ng card), Sequencing (pindutin o hilahin ang mga larawan sa tamang pagkakasunod-sunod), Multiple Choice, Character Quiz, at 4 Pics 1 Word (pindutin o hilahin ang mga letra para mabuo ang salita).</li>' +
      '<li><b>Puntos:</b> 10 bawat tamang sagot, 2 bawat tamang posisyon sa Sequencing, 5 bawat pares sa Memory Game, 10 bawat 4 Pics 1 Word. Kabuuan: <b>140 puntos</b>.</li>' +
      '<li>Pindutin ang isang letra o larawan at mapupunta ito sa susunod na bakanteng puwang, o kaya ay hilahin ito papunta sa gustong puwang. Pindutin ang nakaupo para ibalik sa puwesto.</li>' +
      '<li><b>Oras at tunog:</b> may play clock sa kanang itaas at may button para i-mute ang tunog. Ang iskor, oras at kasaysayan ay nakatala sa bawat mag-aaral (pangalan + student number) sa device na ito.</li>' +
      '</ol>' +
      '<p><b>RECORD</b> — iskor, oras, puntos bawat gawain, kasaysayan at lahat ng mag-aaral sa device. <b>ANSWER</b> — answer key ng lahat ng gawain.</p>' +
      '<div class="mrow"><button class="mbtn" onclick="window.__closeModal()">Isara</button></div>';
    openModal();
  }

  /* ---------- record ---------- */
  function openRecord() {
    var rows = '';
    var labels = [
      ['mem8', 'K26 Memory Game (4 pairs)'], ['seq14', 'K28 Sequencing (5 larawan)'],
      ['q17', 'K29 Tanong 1'], ['q18', 'K29 Tanong 2'],
      ['q27', 'Character Quiz 1'], ['q28', 'Character Quiz 2'], ['q29', 'Character Quiz 3'], ['q30', 'Character Quiz 4'],
      ['q31', 'K29–30 Tanong 3'], ['q32', 'K29–30 Tanong 4'],
      ['w33', '4 Pics 1 Word — 1'], ['w34', '4 Pics 1 Word — 2'], ['w35', '4 Pics 1 Word — 3']
    ];
    labels.forEach(function (l) {
      var got = st.res[l[0]];
      rows += '<tr><td>' + l[1] + '</td><td>' + (got !== undefined ? '<b>' + got + ' / ' + (l[0] === 'mem8' ? 20 : 10) + '</b>' : '<span style="opacity:.45">—</span>') + '</td></tr>';
    });
    var students = '';
    var keys = Object.keys(store.profiles).filter(function (k) { return store.profiles[k].user || store.profiles[k].student; });
    if (keys.length) {
      var list = keys.map(function (k) { return store.profiles[k]; })
        .sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
      students = '<h3>Mga mag-aaral sa device na ito (' + list.length + ')</h3>' +
        '<table><tr><th>Pangalan</th><th>Student No.</th><th>Iskor</th><th>Oras</th></tr>' +
        list.map(function (pr) {
          var me = (pr === st) ? ' style="background:rgba(126,185,185,.30);font-weight:800"' : '';
          return '<tr' + me + '><td>' + esc(pr.user) + '</td><td>' + esc(pr.student) + '</td><td>' + (pr.score || 0) + ' / ' + TOTAL_MAX + '</td><td>' + fmtTime(pr.time || 0) + '</td></tr>';
        }).join('') + '</table>';
    }
    var hist = '';
    if (st.hist && st.hist.length) {
      hist = '<h3>Mga pagtatangka (student na ito)</h3><table><tr><th>Pangalan</th><th>Iskor</th><th>Oras</th><th>Kailan</th></tr>' +
        st.hist.slice(0, 6).map(function (h) {
          return '<tr><td>' + esc(h.name) + '</td><td>' + h.score + ' / ' + TOTAL_MAX + '</td><td>' + fmtTime(h.time || 0) + '</td><td>' + esc(h.when) + '</td></tr>';
        }).join('') + '</table>';
    }
    modalCard.innerHTML =
      closeBtn() +
      '<h2>RECORD</h2>' +
      '<p><b>' + esc(st.user || '—') + '</b> · Student No. ' + esc(st.student || '—') + ' · ⏱ ' + fmtTime(st.time || 0) + '</p>' +
      '<div class="mbig">' + (st.score || 0) + ' <small>/ ' + TOTAL_MAX + '</small></div>' +
      students +
      '<h3>Puntos bawat gawain</h3><table>' + rows + '</table>' + hist +
      '<div class="mrow"><button class="mbtn" onclick="window.__closeModal()">Isara</button></div>';
    openModal();
  }

  function openAnswer() {
    modalCard.innerHTML =
      closeBtn() +
      '<h2>ANSWER KEY</h2>' +
      '<table>' +
      '<tr><th>Gawain</th><th>Sagot</th></tr>' +
      '<tr><td>K26 — Memory Game</td><td>Pares ng parehong card (4 pairs)</td></tr>' +
      '<tr><td>K28 — Sequencing</td><td>Dungeon → Palasyo → Trono → Pintuan ng kastilyo → Kagubatan</td></tr>' +
      '<tr><td>K29 — Tanong 1</td><td><b>Adolfo</b></td></tr>' +
      '<tr><td>K29 — Tanong 2</td><td><b>Menandro</b></td></tr>' +
      '<tr><td>Character Quiz 1</td><td><b>Aladin</b></td></tr>' +
      '<tr><td>Character Quiz 2</td><td><b>Florante</b></td></tr>' +
      '<tr><td>Character Quiz 3</td><td><b>Flerida</b></td></tr>' +
      '<tr><td>Character Quiz 4</td><td><b>Laura</b></td></tr>' +
      '<tr><td>Tanong 3</td><td><b>Etolya</b></td></tr>' +
      '<tr><td>Tanong 4</td><td><b>Magpakasal si Flerida kapalit ng paglaya ni Aladin</b></td></tr>' +
      '<tr><td>4 Pics 1 Word — 1</td><td><b>KALAYAAN</b></td></tr>' +
      '<tr><td>4 Pics 1 Word — 2</td><td><b>KATAPANGAN</b></td></tr>' +
      '<tr><td>4 Pics 1 Word — 3</td><td><b>TAKSIL</b></td></tr>' +
      '</table>' +
      '<div class="mrow"><button class="mbtn" onclick="window.__closeModal()">Isara</button></div>';
    openModal();
  }

  /* ---------- end screen (uses the baked dialogue box as the result panel) ---------- */
  function renderEnd() {
    bgEl.src = 'assets/bg/s36.webp';
    var pct = Math.round(((st.score || 0) / TOTAL_MAX) * 100);
    var stars = pct >= 90 ? 5 : pct >= 75 ? 4 : pct >= 55 ? 3 : pct >= 35 ? 2 : 1;
    var starStr = '';
    for (var i = 0; i < 5; i++) starStr += '<span style="color:' + (i < stars ? '#e39a00' : '#b79a6a') + (i < stars ? ';text-shadow:0 1px 0 rgba(0,0,0,.18)' : '') + '">' + (i < stars ? '★' : '☆') + '</span>';
    var msg = pct >= 90 ? 'Napakagaling! Kabisado mo ang Kabanata 26–30.' : pct >= 60 ? 'Magaling! Tandaan pa ang ilang detalye ng kuwento.' : 'Mabubuting pag-aaral pa! Balikan ang mga kabanata at subukan muli.';

    var panel = document.createElement('div');
    panel.className = 'endpanel';
    panel.style.cssText = 'position:absolute;left:131px;top:566px;width:1179px;height:224px;background:#FBCC6D;border-radius:22px;display:flex;align-items:center;gap:18px;padding:0 28px;box-sizing:border-box;color:#2a1708;z-index:5;';
    panel.innerHTML =
      '<div style="flex:0 0 330px;text-align:left">' +
        '<div style="font-family:var(--serif);font-size:40px;font-weight:700;line-height:1.05">Tapos na!</div>' +
        '<div style="font-size:20px;font-weight:800;margin-top:6px">' + esc(st.user || '—') + ' <span style="opacity:.55">·</span> ' + esc(st.student || '—') + '</div>' +
        '<div style="font-size:28px;letter-spacing:3px;margin-top:4px">' + starStr + '</div>' +
      '</div>' +
      '<div style="flex:0 0 215px;text-align:center;border-left:3px dashed rgba(43,23,8,.25);border-right:3px dashed rgba(43,23,8,.25);padding:0 8px">' +
        '<div style="font-family:var(--serif);font-weight:700;font-size:58px;line-height:1">' + (st.score || 0) + '<span style="font-size:22px;font-family:var(--ui);color:#6a4a1e"> / ' + TOTAL_MAX + '</span></div>' +
        '<div style="font-size:15px;font-weight:800;letter-spacing:1px;color:#6a4a1e;margin-top:2px;text-align:center">PUNTOS</div>' +
      '</div>' +
      '<div style="flex:1;min-width:0">' +
        '<div style="font-size:19px;line-height:1.32;font-weight:700;margin-bottom:10px">' + esc(msg) + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="mbtn" id="end-menu" style="font-size:16px;padding:8px 14px">BALIK SA CHAPTERS</button>' +
          '<button class="mbtn alt" id="end-again" style="font-size:16px;padding:8px 14px">MULING SIMULAN</button>' +
        '</div>' +
      '</div>';
    layerEl.appendChild(panel);
    // label the two baked dialogue tabs so they read as part of the result panel
    var tab1 = document.createElement('div');
    tab1.textContent = 'TAPOS NA!';
    tab1.style.cssText = 'position:absolute;left:220px;top:536px;width:224px;text-align:center;font:800 22px var(--ui);color:#10221f;z-index:6;letter-spacing:1px;pointer-events:none;';
    layerEl.appendChild(tab1);
    var tab2 = document.createElement('div');
    tab2.textContent = 'ISKOR';
    tab2.style.cssText = 'position:absolute;left:1070px;top:514px;width:222px;text-align:center;font:800 22px var(--ui);color:#5a330d;z-index:6;letter-spacing:1px;pointer-events:none;';
    layerEl.appendChild(tab2);
    if (pct >= 60) {
      var colors = ['#fbcb6d', '#7eb9b9', '#e86a5a', '#9bd36a', '#f4e3a1'];
      for (var ci = 0; ci < 30; ci++) {
        var cf = document.createElement('i');
        cf.className = 'confetti';
        cf.style.left = Math.round(Math.random() * 1400) + 'px';
        cf.style.background = colors[ci % colors.length];
        cf.style.animationDelay = (Math.random() * 1.8).toFixed(2) + 's';
        cf.style.animationDuration = (2.4 + Math.random() * 1.8).toFixed(2) + 's';
        layerEl.appendChild(cf);
      }
    }
    document.getElementById('end-menu').addEventListener('click', function () { go('menu'); });
    document.getElementById('end-again').addEventListener('click', function () {
      st.score = 0; st.res = {}; save(); go('cover');
    });
  }

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (!modalEl.classList.contains('hidden')) {
      if (e.key === 'Escape') closeModal();
      return;
    }
    if (cur === 'cover') { if (e.key === 'Enter') startFromCover(); return; }
    if (typeof cur !== 'number') return;
    var h = D.hot[String(cur)] || {};
    if (e.key === 'ArrowRight' && h.next) { e.preventDefault(); nextPage(); }
    if (e.key === 'ArrowLeft' && h.back) { e.preventDefault(); backPage(); }
    if (e.key === 'Escape') go('menu');
  });

  /* ---------- service worker (https deployments only; skipped on local test server) ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* ---------- boot ---------- */
  fit();
  go('cover');
})();
