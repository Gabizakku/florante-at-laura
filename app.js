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

  /* ---------- state ---------- */
  function freshState() { return { user: '', student: '', score: 0, res: {}, hist: [] }; }
  var st = freshState();
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') { st = Object.assign(freshState(), o); } }
  } catch (e) {}
  if (!st.res || typeof st.res !== 'object') st.res = {};
  if (!st.hist) st.hist = [];
  st.score = Number(st.score) || 0;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function award(id, pts) {
    if (pts <= 0) return;
    st.res[id] = (st.res[id] || 0) + pts;
    st.score = (st.score || 0) + pts;
    save();
    renderChip();
  }
  function isDone(id) { return st.res[id] !== undefined; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- viewport scaling ---------- */
  function fit() {
    var vw = window.innerWidth || 1440, vh = window.innerHeight || 810;
    var s = Math.min(vw / 1440, vh / 810);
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

  /* ---------- score chip ---------- */
  function renderChip() {
    var old = hudEl.querySelector('.scorechip');
    if (old) old.remove();
    var p = Number(cur);
    if (ACTIVITIES.indexOf(p) < 0) return;
    var c = document.createElement('div');
    c.className = 'scorechip';
    c.textContent = '★ ' + (st.score || 0) + ' / ' + TOTAL_MAX;
    hudEl.appendChild(c);
  }

  /* ---------- routing ---------- */
  var cur = 'cover';
  function go(s) {
    cur = s;
    closeModal();
    layerEl.innerHTML = '';
    hudEl.innerHTML = '';
    render();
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
    var sig = (st.user || '') + '|' + st.student + '|' + st.score;
    if (!st.hist.length || st.hist[0].sig !== sig) {
      st.hist.unshift({ name: st.user, student: st.student, score: st.score, when: new Date().toLocaleString(), sig: sig });
      st.hist = st.hist.slice(0, 12);
      save();
    }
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
    renderChip();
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
    if (st.user !== u || st.student !== n) {
      st.user = u; st.student = n; st.score = 0; st.res = {};
    } else {
      st.user = u; st.student = n;
    }
    save();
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
      if (!already) award('q' + p, q.pts);
      showResult({
        title: 'Tama!', sub: q.sub || '', pts: already ? 0 : q.pts,
        nextLabel: 'Magpatuloy >>', onNext: nextPage
      });
    } else {
      el.classList.add('opt-wrong');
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
          if (!first) { first = card; return; }
          var a = first, b = card; first = null; lock = true;
          if (a.dataset.k === b.dataset.k) {
            setTimeout(function () {
              a.classList.add('matched'); b.classList.add('matched');
              matched += 2;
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
    var order = saved ? SEQ_CORRECT.slice() : SEQ_ORDER.slice();
    if (!saved) { /* bank order is the mock's order; player taps in sequence */ }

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
      for (var i = 0; i < slots.length; i++) {
        var el = layerEl.querySelector('.sq-tile[data-slot="' + i + '"]');
        if (!el) return i;
      }
      return -1;
    }

    SEQ_ORDER.forEach(function (key) {
      var p = SEQ_POS[key];
      var t = document.createElement('div');
      t.className = 'sq-tile';
      t.style.cssText = 'left:' + p[0] + 'px;top:' + p[1] + 'px;width:' + p[2] + 'px;height:' + p[3] + 'px;';
      t.innerHTML = '<img src="assets/img/' + key + '.png" alt="">';
      t.dataset.key = key;
      t.addEventListener('click', function () {
        if (t.classList.contains('locked')) return;
        if (t.dataset.slot !== undefined) {
          // return to bank
          delete t.dataset.slot;
          var si = Number(t.dataset.oldSlot);
          // clear slot class
          slots.forEach(function (s) { if (s.classList.contains('filled')) s.classList.remove('filled'); });
          returnToBank(key);
          refreshFilled();
          refreshCheck();
          return;
        }
        var i = firstEmptySlot();
        if (i < 0) { toast('Puno na ang lahat ng kahon — pindutin ang isang larawan para ibalik.', 'info', 1600); return; }
        placeInSlot(key, i, false);
        refreshFilled();
        refreshCheck();
      });
      tileEls[key] = t;
      layerEl.appendChild(t);
    });

    function refreshFilled() {
      slots.forEach(function (s) {
        s.classList.remove('filled');
        if (layerEl.querySelector('.sq-tile[data-slot="' + s.dataset.i + '"]')) s.classList.add('filled');
      });
    }

    var checkBtn = null;
    function refreshCheck() {
      var allPlaced = slots.every(function (s) { return !!layerEl.querySelector('.sq-tile[data-slot="' + s.dataset.i + '"]'); });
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
      if (newly > 0) award('seq14', newly * 2);
      if (newly > 0) toast('Tama ang ' + newly + ' larawan! +' + (newly * 2) + ' puntos', 'ok', 1300);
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
        toast('Wala pang tama — subukan muli!', 'bad', 1300);
      }
    }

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
    letters.forEach(function (ch, k) {
      var t = document.createElement('div');
      t.className = 'wtile';
      t.textContent = ch;
      t.style.left = (tx0 + k * (tw + tg)) + 'px';
      t.style.top = ty + 'px';
      t.dataset.k = k;
      t.addEventListener('click', function () { useTile(t); });
      layerEl.appendChild(t);
      tiles.push(t);
    });

    var filled = 0;
    function nextBlank() {
      for (var k = 0; k < n; k++) {
        if (!w.fixed[k] && !slotEls[k].dataset.tile) return k;
      }
      return -1;
    }
    function useTile(t) {
      if (t.classList.contains('used')) return;
      var k = nextBlank();
      if (k < 0) return;
      var s = slotEls[k];
      s.textContent = t.textContent;
      s.classList.add('filled');
      s.dataset.tile = t.dataset.k;
      t.classList.add('used');
      t.dataset.where = k;
      filled++;
      s.onclick = function () {
        if (!s.dataset.tile) return;
        var tk = Number(s.dataset.tile);
        var tile = tiles.filter(function (z) { return Number(z.dataset.k) === tk; })[0];
        if (tile) tile.classList.remove('used');
        delete s.dataset.tile;
        s.textContent = '';
        s.classList.remove('filled');
        filled--;
      };
      if (filled === hiddenIdx.length) setTimeout(checkWord, 240);
    }
    function clearAll() {
      slotEls.forEach(function (s) {
        if (s.dataset.tile) {
          var tk = Number(s.dataset.tile);
          var tile = tiles.filter(function (z) { return Number(z.dataset.k) === tk; })[0];
          if (tile) tile.classList.remove('used');
          delete s.dataset.tile;
        }
        if (!w.fixed[Number(s.dataset.i)]) { s.textContent = ''; s.classList.remove('filled'); }
      });
      filled = 0;
    }
    function checkWord() {
      var guess = slotEls.map(function (s) { return (s.textContent || '').trim().toUpperCase(); }).join('');
      if (guess === w.word) {
        slotEls.forEach(function (s) { s.classList.add('ok'); s.onclick = null; });
        award('w' + p, 10);
        showResult({
          title: 'Tama!', sub: 'Ang salita ay ' + w.word + '.', pts: 10,
          nextLabel: 'Magpatuloy >>', onNext: nextPage
        });
      } else {
        bar.style.animation = 'shake .35s';
        setTimeout(function () { bar.style.animation = ''; }, 400);
        toast('Mali — subukan muli!', 'bad', 1200);
        setTimeout(clearAll, 450);
      }
    }
  }

  /* ---------- how to play ---------- */
  function openHowTo() {
    modalCard.innerHTML =
      closeBtn() +
      '<h2>PAANO MAGLARO</h2>' +
      '<p>Ang <b>Florante at Laura E-Book Game</b> ay interactive na babasahin para sa <b>Kabanata 26–30 (Pagwawakas)</b>. Pagsasamahin ang salaysay, usapan ng mga tauhan, at mga mini-game.</p>' +
      '<ol>' +
      '<li><b>Chapter menu:</b> piliin ang Kabanata 26–30. Maaari ring magpatuloy sa <b>Next &gt;&gt;</b> at bumalik sa <b>&lt;&lt; Back</b>.</li>' +
      '<li><b>Kabanata</b> (o ang menu sa itaas-kaliwa) ay nagbabalik sa chapter menu.</li>' +
      '<li><b>Mga laro:</b> Memory Game (tapatin ang pares ng card), Sequencing (pindutin ang mga larawan sa tamang pagkakasunod-sunod), Multiple Choice, Character Quiz, at 4 Pics 1 Word (pindutin ang mga letra para mabuo ang salita).</li>' +
      '<li><b>Puntos:</b> 10 bawat tamang sagot, 2 bawat tamang posisyon sa Sequencing, 5 bawat pares sa Memory Game, 10 bawat 4 Pics 1 Word. Kabuuan: <b>140 puntos</b>.</li>' +
      '<li>Pindutin ang isang letra o larawan, tapos ito ay mapupunta sa tamang puwang; pindutin muli ang nakaupo para ibalik.</li>' +
      '</ol>' +
      '<p><b>RECORD</b> — tingnan ang iskor at kasaysayan. <b>ANSWER</b> — answer key ng lahat ng gawain.</p>' +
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
      rows += '<tr><td>' + l[1] + '</td><td>' + (got !== undefined ? '<b>' + got + ' / ' + (l[0] === 'mem8' ? 20 : l[0] === 'seq14' ? 10 : 10) + '</b>' : '<span style="opacity:.45">—</span>') + '</td></tr>';
    });
    var hist = '';
    if (st.hist && st.hist.length) {
      hist = '<h3>Kasaysayan (device na ito)</h3><table><tr><th>Pangalan</th><th>Student No.</th><th>Iskor</th><th>Kailan</th></tr>' +
        st.hist.slice(0, 6).map(function (h) {
          return '<tr><td>' + esc(h.name) + '</td><td>' + esc(h.student) + '</td><td>' + h.score + ' / ' + TOTAL_MAX + '</td><td>' + esc(h.when) + '</td></tr>';
        }).join('') + '</table>';
    }
    modalCard.innerHTML =
      closeBtn() +
      '<h2>RECORD</h2>' +
      '<p><b>' + esc(st.user || '—') + '</b> · Student No. ' + esc(st.student || '—') + '</p>' +
      '<div class="mbig">' + (st.score || 0) + ' <small>/ ' + TOTAL_MAX + '</small></div>' +
      '<table>' + rows + '</table>' + hist +
      '<div class="mrow"><button class="mbtn" onclick="window.__closeModal()">Isara</button></div>';
    openModal();
  }

  /* ---------- answer key ---------- */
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
