(function () {
  'use strict';
  var K = window.KM_CATALOG, $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var byId = {}; K.items.forEach(function (i) { byId[i.id] = i; });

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
  function pic(f, text, sizes, eager) {
    var im = new Image();
    im.decoding = 'async';
    if (!eager) im.loading = 'lazy';
    im.alt = text; im.sizes = sizes;
    im.srcset = 'img/' + f + '-480.webp 480w, img/' + f + '-800.webp 800w, img/' + f + '-1280.webp 1280w';
    im.src = 'img/' + f + '-800.webp';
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
  function swatch(src) { var im = el('img', 'sw'); im.alt = ''; im.decoding = 'async'; im.draggable = false; im.src = src; return im; }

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

  /* ── Главные модели: один кадр, меняется только цвет ── */
  var SIZES = '(min-width:860px) 62vw, 100vw';
  K.models.forEach(function (m) {
    var s = el('section', 'show' + (m.flip ? ' show--flip' : '')), cur = -1, turn = 0, warm = false; s.id = m.id;
    var its = K.items.filter(function (i) { return i.group === m.of; });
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
    wrap.appendChild(stage); s.appendChild(wrap); s.appendChild(side); $('models').appendChild(s);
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
    stage.onclick = all.onclick = function () { open(its[cur].id); };
    var start = its.findIndex(function (i) { return i.id === m.of + '-' + m.first; });
    go(start < 0 ? 0 : start);
  });

  /* ── Другие изделия ── */
  K.tiles.forEach(function (l, n) {
    var i = byId[l[1]], b = el('button', 'tile'), w = el('span', 'tile__img'), t = el('span', 'tile__t'); b.type = 'button';
    w.appendChild(pic(l[0], alt(i), n === 0 || n === 5 ? '(min-width:860px) 310px, 100vw' : '(min-width:860px) 310px, 50vw'));
    t.appendChild(el('span', '', i.title)); t.appendChild(el('span', 'sub', price(i)));
    b.appendChild(w); b.appendChild(t); b.onclick = function () { open(i.id, l[0]); };
    $('tiles').appendChild(b);
  });
  K.list.forEach(function (id) {
    var i = byId[id], li = el('li'), b = el('button'); b.type = 'button';
    b.appendChild(el('span', '', i.title)); b.appendChild(el('span', 'sub', price(i)));
    b.onclick = function () { open(id); }; li.appendChild(b); $('list').appendChild(li);
  });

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
    var ph = first ? [first].concat(i.photos.filter(function (f) { return f !== first; })) : i.photos;
    shown = i;
    $('sheet-title').textContent = nb(i.title);
    $('sheet-variant').textContent = i.variant || '';
    $('sheet-price').textContent = price(i);
    $('sheet-order').href = tg(i.ask);
    gal.textContent = '';
    ph.forEach(function (f, n) { gal.appendChild(pic(f, alt(i, n), '(min-width:860px) 720px, 100vw', n === 0)); });
    var th = $('gal-thumbs'); th.textContent = '';
    if (ph.length > 1) ph.forEach(function (f, n) {
      var b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Фото ' + (n + 1));
      b.appendChild(swatch('img/' + f + '-480.webp'));
      b.onclick = function () { gal.scrollTo({ left: n * gal.clientWidth, behavior: calm ? 'auto' : 'smooth' }); };
      th.appendChild(b);
    });
    var fs = $('sheet-facts'); fs.textContent = '';
    i.facts.forEach(function (f) { fs.appendChild(el('li', '', f.charAt(0).toUpperCase() + f.slice(1))); });
    var tx = $('sheet-text'); tx.textContent = '';
    i.text.forEach(function (t) { tx.appendChild(el('p', '', t)); });
    var leather = i.cat === 'bags' || i.cat === 'backpacks' || i.cat === 'minis';
    $('sheet-care').textContent = [leather ? K.care.shade : '', i.print ? K.care.print : ''].join(' ').trim();
    var dots = $('gal-dots'); dots.textContent = '';
    if (ph.length > 1) ph.forEach(function () { dots.appendChild(el('i')); });
    gal.scrollLeft = 0; count();
    var sib = K.items.filter(function (x) { return i.variant && x.group === i.group; });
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

  function open(id, first) { history.pushState({ item: id }, '', '#' + id); show(byId[id], first); }
  function back() { if (history.state && history.state.item) history.back(); else { history.replaceState(null, '', location.pathname + location.search); hide(); } }
  window.addEventListener('popstate', function () {
    var i = byId[location.hash.slice(1)];
    if (i) show(i); else hide();
  });
  $('sheet-close').onclick = back;
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); back(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target === shade) back(); });

  $('end-write').href = 'https://t.me/' + K.contact.user + '?text=' + encodeURIComponent('Здравствуйте! Пишу с сайта, хочу спросить про заказ.');
  var direct = byId[location.hash.slice(1)];
  if (direct) { history.replaceState(null, '', location.href); show(direct); }
  else if (location.hash && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
})();
