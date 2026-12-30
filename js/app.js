(function () {
  'use strict';
  var K = window.KM_CATALOG, $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ── Таблица Оксаны (Google) ──
     Сайт сразу рисуется из того, что уже известно: из последней прочитанной таблицы (хранится в браузере)
     или из js/catalog.js. Свежая таблица читается в фоне. Если она недоступна или с ошибкой, остаётся каталог.
     Значения из таблицы выводятся только текстом; фото — только наши файлы из img/ или ссылки Google Диска. */
  var SHEET = K.sheet || {}, KEY = 'km-sheet-1', TAB = ['items', 'colors', 'models'];
  var urls = TAB.map(function (t) { return SHEET[t] || ''; }), on = urls.some(Boolean);

  function csv(t) {
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    row.push(f); rows.push(row);
    return rows;
  }
  // столбцы ищем по словам в заголовке, а не по месту
  var RULES = {
    items: [['код', 'id'], ['показ', 'show'], ['поряд', 'order'], ['назван', 'title'], ['цена', 'price'], ['втор', 'text2'], ['описан', 'text1'], ['характ', 'facts'], ['фото', 'photos']],
    colors: [['код', 'id'], ['показ', 'show'], ['цвет', 'name']],
    models: [['код', 'of'], ['назван', 'title'], ['цена', 'price'], ['размер', 'spec'], ['на странице', 'lead'], ['втор', 'text2'], ['в карточке', 'text1'], ['характ', 'facts']]
  };
  var NEED = { items: ['title', 'photos'], colors: ['id'], models: ['of'] };
  function table(text, tab) {
    if (typeof text !== 'string' || /^\s*</.test(text)) return null;           // вместо таблицы пришла страница
    var rows = csv(text.replace(/^\uFEFF/, '')), head = rows.shift() || [], map = {};
    head.forEach(function (h, k) {
      h = h.toLowerCase().replace(/ё/g, 'е');
      for (var r = 0; r < RULES[tab].length; r++) if (h.indexOf(RULES[tab][r][0]) >= 0) { if (!(RULES[tab][r][1] in map)) map[RULES[tab][r][1]] = k; break; }
    });
    if (NEED[tab].some(function (n) { return !(n in map); })) return null;
    return rows.map(function (r, n) {
      var o = { row: n };
      for (var key in map) o[key] = String(r[map[key]] == null ? '' : r[map[key]]).replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, '').replace(/[ \u00a0]+/g, ' ').trim();
      return o;
    });
  }
  function one(v, max) { return (v || '').replace(/\s+/g, ' ').trim().slice(0, max); }
  function no(v) { return /^(нет|no|скрыть|0|false)$/i.test(v || ''); }
  function list(v) { return (v || '').split(/[;\n]+/).map(function (s) { return one(s, 90); }).filter(Boolean).slice(0, 12); }
  function paras() { return [].slice.call(arguments).map(function (s) { return one(s, 1200); }).filter(Boolean); }
  function photo(t) {
    var m = t.match(/^https:\/\/(?:drive|docs)\.google\.com\/.*?(?:\/d\/|[?&]id=)([-\w]{20,80})/) || t.match(/^https:\/\/lh3\.googleusercontent\.com\/d\/([-\w]{20,80})/);
    if (m) return 'gd:' + m[1];
    return /^[a-z0-9][a-z0-9_-]{0,40}$/i.test(t) ? t : null;
  }
  function photos(v) {
    var out = [];
    // ссылка целиком проверяется по списку разрешённых адресов; коды наших фото можно писать через запятую
    (v || '').split(/\s+/).forEach(function (w) {
      (/[:\/]/.test(w) ? [w.replace(/[,;]+$/, '')] : w.split(/[,;]+/)).forEach(function (t) { var p = t && photo(t); if (p && out.indexOf(p) < 0) out.push(p); });
    });
    return out.slice(0, 12);
  }

  var READ = {
    items: function (rows) {
      var out = [], seen = {}, any = false;
      rows.forEach(function (r) {
        var title = one(r.title, 100), ph = photos(r.photos);
        if (!title || !ph.length) return;                                       // плохая строка пропускается
        any = true;
        if (no(r.show)) return;
        var id = /^[a-z0-9-]{1,40}$/.test(r.id || '') && !seen[r.id] ? r.id : 'item-' + (r.row + 2);
        if (seen[id]) return; seen[id] = 1;
        var ord = parseFloat((r.order || '').replace(',', '.'));
        out.push({ id: id, title: title, price: one(r.price, 40), text: paras(r.text1, r.text2), facts: list(r.facts), photos: ph, n: isFinite(ord) ? ord : r.row + 1, r: r.row });
      });
      out.sort(function (a, b) { return a.n - b.n || a.r - b.r; });
      return any ? out.map(function (o) { delete o.n; delete o.r; return o; }) : null;
    },
    colors: function (rows) {
      var out = rows.filter(function (r) { return /^[a-z]+-[\w-]+$/.test(r.id || ''); })
        .map(function (r) { return { id: r.id, name: one(r.name, 40), on: !no(r.show) }; });
      return out.length ? out : null;
    },
    models: function (rows) {
      var out = rows.filter(function (r) { return /^(monstera|backpack|manki)$/.test(r.of || ''); }).map(function (r) {
        return { of: r.of, title: one(r.title, 100), price: one(r.price, 40), lead: one(r.lead, 600), spec: one(r.spec, 300), text: paras(r.text1, r.text2), facts: list(r.facts) };
      });
      return out.length ? out : null;
    }
  };

  function cache() { try { var c = JSON.parse(localStorage.getItem(KEY)); return c && c.u === urls.join(' ') ? c.s : null; } catch (e) { return null; } }
  function keep(s) { try { localStorage.setItem(KEY, JSON.stringify({ u: urls.join(' '), s: s })); } catch (e) {} }
  function fetchTab(url) {
    if (!url || !window.fetch) return Promise.resolve(null);
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    return fetch(url, { credentials: 'omit', signal: ctl && ctl.signal })
      .then(function (r) { if (!r.ok) throw r.status; return r.text(); })
      .then(function (s) { return s.length < 400000 ? s : null; })
      .catch(function () { return null; })
      .then(function (s) { clearTimeout(t); return s; });
  }
  function fresh(old) {
    return Promise.all(urls.map(fetchTab)).then(function (texts) {
      var s = {}, got = false;
      TAB.forEach(function (tab, k) {
        var v = null;
        try { var rows = table(texts[k], tab); v = rows && READ[tab](rows); } catch (e) { v = null; }
        if (v) got = true;
        s[tab] = v || (old && old[tab]) || null;                                // сбой одной вкладки: берём её прошлую версию
      });
      if (got) keep(s);
      return s;
    });
  }

  /* Каталог + таблица → то, что рисуем */
  function low(t) { return t.toLowerCase().replace(/«(.)/g, function (s, c) { return '«' + c.toUpperCase(); }); }
  function setPrice(i, p) {
    delete i.price; delete i.priceText;
    var d = (p || '').replace(/[,.]00(?=\D*$)/, '').replace(/[\s\u00a0₽]|руб\.?|р\.$/gi, '');
    if (/^\d{1,7}$/.test(d) && +d > 0) i.price = +d; else if (p) i.priceText = p;
  }
  function view(s) {
    s = s || {};
    var items = K.items.map(function (i) { return Object.assign({}, i); }), base = {};
    K.items.forEach(function (i) { base[i.id] = i; });
    var models = K.models.map(function (m) { return Object.assign({}, m); });
    (s.models || []).forEach(function (r) {
      var m = models.filter(function (x) { return x.of === r.of; })[0];
      if (!m) return;
      if (r.title) m.title = r.title;
      if (r.lead) m.lead = r.lead;
      if (r.spec) m.spec = r.spec;
      items.forEach(function (i) {
        if (i.group !== r.of) return;
        if (r.title) i.title = r.title;
        if (r.price) setPrice(i, r.price);
        if (r.text.length) i.text = r.text;
        if (r.facts.length) i.facts = r.facts;
      });
    });
    var at = {};
    (s.colors || []).forEach(function (c, n) { at[c.id] = { on: c.on, name: c.name, n: n }; });
    models.forEach(function (m) {
      var its = items.filter(function (i) { return i.group === m.of; });
      var vis = its.filter(function (i) { return !at[i.id] || at[i.id].on; });
      if (!vis.length) vis = its;                                                // скрыть все цвета нельзя
      vis.forEach(function (i) { if (at[i.id] && at[i.id].name) i.variant = at[i.id].name; i.ask = low(i.title) + ', цвет ' + i.variant; });
      function pos(i) { return at[i.id] ? at[i.id].n : 1e4 + its.indexOf(i); }
      m.its = vis.sort(function (a, b) { return pos(a) - pos(b); });
    });
    var groups = []; models.forEach(function (m) { groups = groups.concat(m.its); });
    var tiles;
    if (s.items) {
      tiles = s.items.map(function (r) {
        var b = base[r.id] && !base[r.id].group ? base[r.id] : {};
        var same = b.title && b.title.replace(/\u2060/g, '') === r.title;
        var i = Object.assign({}, b, { id: r.id, title: same ? b.title : r.title, text: r.text, facts: r.facts, photos: r.photos });
        i.ask = same ? b.ask : (/^[А-ЯЁ][а-яё]/.test(r.title) ? r.title.charAt(0).toLowerCase() + r.title.slice(1) : r.title);
        setPrice(i, r.price);
        return { f: r.photos[0], i: i };
      });
    } else {
      var byBase = {}; items.forEach(function (i) { byBase[i.id] = i; });
      tiles = K.tiles.map(function (l) { return { f: l[0], i: byBase[l[1]] }; });
    }
    return { models: models, items: groups.concat(tiles.map(function (t) { return t.i; })), tiles: tiles };
  }

  /* ── Отрисовка ── */
  var V, byId = {};
  function index() { byId = {}; V.items.forEach(function (i) { byId[i.id] = i; }); }

  // короткие предлоги не остаются в конце строки
  function nb(t) { return String(t).replace(/(^|[ «(\u00a0])([а-яё]{1,2}|под|для|без|при) (?=\S)/gi, '$1$2\u00a0').replace(/(\d) (?=см)/g, '$1\u00a0'); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = nb(text);
    return e;
  }
  function price(i) {
    if (i.price) return String(i.price).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0₽';
    return i.priceText || 'Цена по запросу';
  }
  function tg(ask) { return 'https://t.me/' + K.contact.user + '?text=' + encodeURIComponent(K.contact.hello + ask); }
  function alt(i, n) { return i.title + (i.variant ? ', ' + i.variant : '') + (n ? ', фото ' + (n + 1) : ''); }
  // фото: наше из img/ или с Google Диска
  function src(f, w) { return f.slice(0, 3) === 'gd:' ? 'https://lh3.googleusercontent.com/d/' + f.slice(3) + '=w' + w : 'img/' + f + '-' + w + '.webp'; }
  var bad = {};
  function pic(f, text, sizes, eager) {
    var im = new Image();
    im.decoding = 'async';
    if (!eager) im.loading = 'lazy';
    im.alt = text; im.sizes = sizes;
    im.srcset = src(f, 480) + ' 480w, ' + src(f, 800) + ' 800w, ' + src(f, 1280) + ' 1280w';
    im.src = src(f, 800);
    if (f.slice(0, 3) === 'gd:') im.referrerPolicy = 'no-referrer';
    soft(im);
    return im;
  }

  // фото проявляется, когда загрузилось; из кеша — сразу
  function soft(im) {
    if (calm || im.complete) return;
    im.classList.add('wait');
    im.onload = im.onerror = function () { im.classList.remove('wait'); };
  }

  // образцы кожи — картинками, а не фоном: тёмный режим Samsung затемняет фоны и искажает цвет
  function swatch(s) { var im = el('img', 'sw'); im.alt = ''; im.decoding = 'async'; im.draggable = false; im.src = s; return im; }

  function chip(i, on) {
    var b = el('button'); b.type = 'button';
    b.appendChild(swatch('img/s/' + i.swatch + '.webp'));
    b.setAttribute('aria-label', i.variant); b.setAttribute('aria-pressed', String(!!on));
    return b;
  }

  // новый кадр кладём, только когда он готов: дольше полутора секунд не ждём
  function ready(im) {
    im.loading = 'eager';
    return Promise.race([im.decode ? im.decode().catch(function () {}) : 0, new Promise(function (r) { setTimeout(r, 1500); })]);
  }

  // обновление из таблицы кладём, только пока блок не на экране: ничего не мигает
  function offscreen(node, fn) {
    if (!node || !window.IntersectionObserver) return fn();
    var io = new IntersectionObserver(function (es) { if (!es[es.length - 1].isIntersecting) { io.disconnect(); fn(); } });
    io.observe(node);
  }

  /* ── Главные модели: один кадр, меняется только цвет ── */
  var SIZES = '(min-width:860px) 62vw, 100vw';
  function model(m) {
    var s = el('section', 'show' + (m.flip ? ' show--flip' : '')), cur = -1, turn = 0, warm = false; s.id = m.id;
    var its = m.its;
    var wrap = el('div', 'stage-w'), stage = el('button', 'stage'), side = el('div', 'show__side'), h = el('h2', '', m.title);
    stage.type = 'button';
    h.id = m.id + '-title'; s.setAttribute('aria-labelledby', h.id);
    var line = el('div', 'show__line'), name = el('p', 'show__name'), pr = el('p', 'show__price');
    name.setAttribute('aria-live', 'polite');
    var chips = el('div', 'chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Цвет кожи');
    var btns = el('div', 'show__btns'), order = el('a', 'btn btn--tan', 'Заказать этот цвет'), all = el('button', 'btn btn--line', 'Подробнее');
    all.type = 'button';
    btns.appendChild(order); btns.appendChild(all);
    line.appendChild(name); line.appendChild(pr);
    [h, line, chips, el('p', 'show__lead', m.lead), el('p', 'show__spec', m.spec), btns].forEach(function (x) { side.appendChild(x); });
    wrap.appendChild(stage); s.appendChild(wrap); s.appendChild(side);
    its.forEach(function (i, n) { var c = chip(i); c.onclick = function () { go(n); }; chips.appendChild(c); });

    function frame(n) { var im = pic(its[n].photos[0], '', SIZES); im.style.objectPosition = m.at; return im; }
    function go(n) {
      n = (n + its.length) % its.length;
      if (n === cur) return;
      var i = its[n], first = cur < 0, my = ++turn, im = frame(n);
      cur = n;
      [].forEach.call(chips.children, function (c, k) { c.setAttribute('aria-pressed', String(k === n)); });
      name.textContent = i.variant; pr.textContent = price(i); order.href = tg(i.ask);
      stage.setAttribute('aria-label', 'Подробнее: ' + alt(i));
      if (first) { stage.appendChild(im); return; }
      im.classList.remove('wait'); im.onload = im.onerror = null;
      heat();
      ready(im).then(function () {
        if (my !== turn) return;
        stage.appendChild(im);
        function clean() { while (im.previousSibling) im.previousSibling.remove(); }
        if (calm) return clean();
        // кадры совпадают до точки, поэтому на глазах перекрашивается только кожа
        im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-in-out' }).onfinish = function () { if (im.parentNode) clean(); };
      });
    }
    // после первого касания тихо подгружаем остальные цвета, по одному
    function heat() {
      if (warm || (navigator.connection && navigator.connection.saveData)) return;
      warm = true;
      var k = 0;
      (function next() { if (k >= its.length) return; var im = frame(k++); im.onload = im.onerror = next; im.loading = 'eager'; })();
    }
    // листать цвета можно и пальцем по фото
    var t0 = null;
    stage.addEventListener('touchstart', function (e) { t0 = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (!t0) return;
      var dx = e.changedTouches[0].clientX - t0.x, dy = e.changedTouches[0].clientY - t0.y; t0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (e.cancelable) e.preventDefault(); go(cur + (dx < 0 ? 1 : -1)); }
    });
    stage.onclick = all.onclick = function () { open(its[cur]); };
    var start = its.findIndex(function (i) { return i.id === m.of + '-' + m.first; });
    go(start < 0 ? 0 : start);
    return s;
  }

  /* ── Другие изделия ── */
  function tiles() {
    var box = document.createDocumentFragment();
    V.tiles.forEach(function (l, n) {
      var i = l.i, b = el('button', 'tile'), w = el('span', 'tile__img'), t = el('span', 'tile__t'); b.type = 'button';
      var im = pic(l.f, alt(i), n % 5 === 0 && n < 11 ? (n ? '(min-width:860px) 310px, 100vw' : '(min-width:860px) 640px, 100vw') : '(min-width:860px) 310px, 50vw');
      im.addEventListener('error', function () { bad[l.f] = 1; b.remove(); });   // битое фото — плитку убираем
      w.appendChild(im);
      t.appendChild(el('span', '', i.title)); t.appendChild(el('span', 'sub', price(i)));
      b.appendChild(w); b.appendChild(t); b.onclick = function () { open(i, l.f); };
      box.appendChild(b);
    });
    $('tiles').textContent = '';
    $('tiles').appendChild(box);
    $('more').hidden = !V.tiles.length;
  }

  function draw() {
    index();
    V.models.forEach(function (m) { $('models').appendChild(model(m)); });
    tiles();
  }
  function sig(v, part) { return JSON.stringify(part === 'tiles' ? v.tiles : v.models); }
  function update(s) {
    var next = view(s), was = V;
    V = next; index();
    next.models.forEach(function (m, k) {
      if (JSON.stringify(m) === JSON.stringify(was.models[k])) return;
      var old = $(m.id);
      offscreen(old, function () { var n = model(m); if (old && old.parentNode) old.replaceWith(n); });
    });
    if (sig(next, 'tiles') !== sig(was, 'tiles')) offscreen($('more'), function () { if (V === next) tiles(); });
  }

  [].forEach.call(document.querySelectorAll('main > section > img'), soft);

  /* ── Палитра: 84 образца на одном листе 12 × 7 ── */
  for (var n = 0; n < 84; n++) {
    var c = el('span'), leaf = swatch('img/palette.webp');
    leaf.style.left = -(n % 12) * 100 + '%'; leaf.style.top = -Math.floor(n / 12) * 100 + '%';
    c.appendChild(leaf); c.appendChild(el('b', '', n + 1)); $('pal').appendChild(c);
  }

  /* ── Карточка изделия ── */
  var sheet = $('sheet'), gal = $('gal'), shown = null, closeT;
  function fill(i, first) {
    var ph = (first ? [first].concat(i.photos.filter(function (f) { return f !== first; })) : i.photos).filter(function (f) { return !bad[f]; });
    if (!ph.length) ph = i.photos.slice(0, 1);
    shown = i;
    $('sheet-title').textContent = nb(i.title);
    $('sheet-variant').textContent = i.variant || '';
    $('sheet-price').textContent = price(i);
    $('sheet-order').href = tg(i.ask);
    gal.textContent = '';
    var th = $('gal-thumbs'), dots = $('gal-dots'); th.textContent = ''; dots.textContent = '';
    ph.forEach(function (f, n) {
      var im = pic(f, alt(i, n), '(min-width:860px) 720px, 100vw', n === 0), b, d;
      gal.appendChild(im);
      if (ph.length > 1) {
        b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Фото ' + (n + 1));
        b.appendChild(swatch(src(f, 480)));
        b.onclick = function () { gal.scrollTo({ left: [].indexOf.call(gal.children, im) * gal.clientWidth, behavior: calm ? 'auto' : 'smooth' }); };
        th.appendChild(b);
        dots.appendChild(d = el('i'));
      }
      // битое фото из таблицы просто пропадает из карточки
      im.addEventListener('error', function () { bad[f] = 1; if (gal.children.length > 1) { im.remove(); if (b) b.remove(); if (d) d.remove(); count(); } });
    });
    var fs = $('sheet-facts'); fs.textContent = '';
    (i.facts || []).forEach(function (f) { fs.appendChild(el('li', '', f.charAt(0).toUpperCase() + f.slice(1))); });
    var tx = $('sheet-text'); tx.textContent = '';
    (i.text || []).forEach(function (t) { tx.appendChild(el('p', '', t)); });
    var leather = i.cat === 'bags' || i.cat === 'backpacks' || i.cat === 'minis';
    $('sheet-care').textContent = [leather ? K.care.shade : '', i.print ? K.care.print : ''].join(' ').trim();
    gal.scrollLeft = 0; count();
    var sib = V.items.filter(function (x) { return i.variant && x.group === i.group; });
    var box = $('sheet-colors'); box.textContent = '';
    box.className = 'chips chips--sheet';
    if (sib.length > 1) sib.forEach(function (x) {
      var b = chip(x, x === i);
      b.onclick = function () { swap(x); };
      box.appendChild(b);
    });
  }
  // другой цвет в карточке: старый кадр остаётся, пока не готов новый
  var want = null;
  function swap(x) {
    if (x === want || (!want && x === shown)) return;
    want = x;
    [].forEach.call($('sheet-colors').children, function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('aria-label') === x.variant)); });
    var im = pic(x.photos[0], '', '(min-width:860px) 720px, 100vw', true);
    ready(im).then(function () {
      if (want !== x) return;
      want = null;
      if (!sheet.open) return;
      var old = gal.children[Math.round(gal.scrollLeft / (gal.clientWidth || 1))], ghost = old && !calm ? old.cloneNode() : null, sc = $('sheet-colors').scrollLeft;
      history.replaceState({ item: x.id }, '', '#' + x.id);
      fill(x); $('sheet-colors').scrollLeft = sc;
      gal.firstChild.classList.remove('wait');
      if (!ghost) return;
      ghost.className = 'ghost'; ghost.alt = ''; ghost.style.height = gal.clientHeight + 'px'; gal.parentNode.appendChild(ghost);
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-in-out', fill: 'forwards' }).onfinish = function () { ghost.remove(); };
    });
  }
  function centre() { var b = $('sheet-colors').querySelector('[aria-pressed=true]'); if (b) b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.clientWidth / 2 + 25; }
  function count() {
    var k = Math.round(gal.scrollLeft / (gal.clientWidth || 1));
    [].forEach.call($('gal-dots').children, function (b, m) { b.className = m === k ? 'on' : ''; });
    [].forEach.call($('gal-thumbs').children, function (b, m) { b.setAttribute('aria-pressed', String(m === k)); });
  }
  gal.addEventListener('scroll', count, { passive: true });
  function show(i, first) {
    clearTimeout(closeT); want = null; fill(i, first);
    $('sheet-scroll').scrollTop = 0;
    if (!sheet.open) { sheet.showModal(); document.documentElement.style.overflow = 'hidden'; }
    gal.scrollLeft = 0; centre();
    sheet.getBoundingClientRect(); sheet.classList.add('is-open');
  }
  function hide() {
    if (!sheet.open || !sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open'); document.documentElement.style.overflow = '';
    closeT = setTimeout(function () { sheet.close(); }, 420);
  }

  /* свайп вниз: пока палец на экране, карточка идёт за ним 1:1 */
  var panel = $('sheet-panel'), shade = $('sheet-shade'), body = $('sheet-scroll'), g = null;
  panel.addEventListener('touchstart', function (e) {
    var t = e.touches[0];
    g = e.touches.length === 1 && innerWidth < 860 ? { x: t.clientX, y: t.clientY, top: body.scrollTop, mode: '', d: 0, v: 0, ly: t.clientY, lt: e.timeStamp } : null;
  }, { passive: true });
  panel.addEventListener('touchmove', function (e) {
    if (!g || g.mode === 'no') return;
    var t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.mode) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (dy > Math.abs(dx) && g.top <= 0 && e.cancelable) { g.mode = 'drag'; g.y = t.clientY; dy = 0; panel.style.transition = shade.style.transition = 'none'; }
      else { g.mode = 'no'; return; }
    }
    e.preventDefault();
    var dt = e.timeStamp - g.lt; if (dt > 0) g.v = .7 * (t.clientY - g.ly) / dt + .3 * g.v;
    g.ly = t.clientY; g.lt = e.timeStamp;
    g.d = dy > 0 ? dy : dy * .15;
    panel.style.transform = 'translateY(' + g.d + 'px)';
    shade.style.opacity = Math.max(0, 1 - g.d / panel.offsetHeight).toFixed(3);
  }, { passive: false });
  function drop(e) {
    if (!g || g.mode !== 'drag') { g = null; return; }
    var away = e.type === 'touchend' && (g.d > panel.offsetHeight * .3 || (g.v > .5 && g.d > 24));
    g = null;
    panel.getBoundingClientRect();
    panel.style.transition = shade.style.transition = ''; panel.style.transform = shade.style.opacity = '';   // дальше едет обычный переход из текущей точки
    if (away) { hide(); back(); }
  }
  panel.addEventListener('touchend', drop); panel.addEventListener('touchcancel', drop);

  function open(i, first) { history.pushState({ item: i.id }, '', '#' + i.id); show(i, first); }
  function back() { if (history.state && history.state.item) history.back(); else { history.replaceState(null, '', location.pathname + location.search); hide(); } }
  window.addEventListener('popstate', function () {
    var i = byId[location.hash.slice(1)];
    if (i) show(i); else hide();
  });
  $('sheet-close').onclick = back;
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); back(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target === shade) back(); });

  $('end-write').href = 'https://t.me/' + K.contact.user + '?text=' + encodeURIComponent('Здравствуйте! Пишу с сайта, хочу спросить про заказ.');

  /* ── Запуск ── */
  function start(s) {
    try { V = view(s); } catch (e) { V = view(null); }
    draw();
    var direct = byId[location.hash.slice(1)];
    if (direct) { history.replaceState(null, '', location.href); show(direct); }
    else if (location.hash && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
  }
  if (!on) return start(null);
  var old = cache(), late = fresh(old), drawn = false;
  function later(s) { if (!s) return; try { update(s); } catch (e) {} }
  if (old) { start(old); late.then(later); return; }
  // первый визит: ждём таблицу не дольше 0,8 с, это блоки ниже первого экрана
  var wait = setTimeout(function () { drawn = true; start(null); late.then(later); }, 800);
  late.then(function (s) { if (drawn) return; clearTimeout(wait); drawn = true; start(s); });
})();
