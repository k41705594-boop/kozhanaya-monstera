(function () {
  'use strict';
  var K = window.KM_CATALOG, $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var byId = {}; K.items.forEach(function (i) { byId[i.id] = i; });

  // короткие предлоги не остаются в конце строки
  function nb(t) { return String(t).replace(/(^|[ «(\u00a0])([а-яё]{1,2}|под|для|без|при) (?=\S)/gi, '$1$2\u00a0'); }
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

  function chip(i, on) {
    var b = el('button'); b.type = 'button';
    b.style.backgroundImage = 'url(img/s/' + i.swatch + '.webp)';
    b.setAttribute('aria-label', i.variant); b.setAttribute('aria-pressed', String(!!on));
    return b;
  }

  /* ── Главные модели: одна сцена — один цвет ── */
  K.models.forEach(function (m, mi) {
    var s = el('section', 'show' + (m.flip ? ' show--flip' : '')), cur = -1, turn = 0; s.id = m.id;
    var wrap = el('div', 'stage-w'), stage = el('div', 'stage'), side = el('div', 'show__side'), h = el('h2', '', m.title);
    h.id = m.id + '-title'; s.setAttribute('aria-labelledby', h.id);
    stage.tabIndex = 0; stage.setAttribute('role', 'group'); stage.setAttribute('aria-label', 'Фото в разных цветах');
    var line = el('div', 'show__line'), names = el('div', 'names'), live = el('p', 'vh'), pr = el('p', 'show__price');
    names.setAttribute('aria-hidden', 'true'); live.setAttribute('aria-live', 'polite');
    var chips = el('div', 'chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Цвет кожи');
    var spec = el('p', 'show__spec', m.spec);
    var btns = el('div', 'show__btns'), order = el('a', 'btn btn--tan', 'Заказать этот цвет'), all = el('button', 'btn btn--line');
    all.type = 'button';
    var total = K.items.filter(function (i) { return i.group === m.of; }).length;
    all.textContent = 'Все цвета: ' + total;
    btns.appendChild(order); btns.appendChild(all);
    line.appendChild(names); line.appendChild(live); line.appendChild(pr);
    [h, line, chips, el('p', 'show__lead', m.lead), spec, btns].forEach(function (x) { side.appendChild(x); });
    wrap.appendChild(stage); s.appendChild(wrap); s.appendChild(side); $('models').appendChild(s);

    var its = m.scenes.map(function (sc, n) {
      var i = byId[sc[1]], b = el('button', 'scene'); b.type = 'button'; b.setAttribute('aria-label', 'Открыть: ' + alt(i));
      var im = pic(sc[0], alt(i), '(min-width:860px) 62vw, 125vw'); im.style.objectPosition = sc[2]; b.appendChild(im);
      b.onclick = function () { if (n === cur) open(i.id, sc[0]); else go(n); };
      stage.appendChild(b);
      var c = chip(i); c.onclick = function () { go(n); }; chips.appendChild(c);
      names.appendChild(el('span', '', i.variant));
      return i;
    });
    function step() { return stage.children[1].offsetLeft - stage.children[0].offsetLeft; }
    function go(n) {
      if (n === cur) return;
      var im = stage.children[n].firstChild, my = ++turn;
      mark(n);
      im.loading = 'eager';
      // ждём новое фото, чтобы не мелькала пустота; дольше секунды не держим
      Promise.race([im.decode ? im.decode().catch(function () {}) : 0, new Promise(function (r) { setTimeout(r, 1000); })]).then(function () {
        if (my !== turn) return;
        if (!calm) {
          var ghost = stage.children[Math.max(0, cur)].firstChild.cloneNode();
          ghost.className = 'ghost'; ghost.alt = ''; ghost.onload = null;
          wrap.appendChild(ghost);
          ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = function () { ghost.remove(); };
          names.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
        }
        stage.scrollTo({ left: step() * n, behavior: 'instant' });
        paint();
      });
    }
    function mark(n) { [].forEach.call(chips.children, function (c, k) { c.setAttribute('aria-pressed', String(k === n)); }); }
    // название цвета идёт за пальцем, а не за таймером
    function paint() {
      var pos = Math.max(0, Math.min(its.length - 1, stage.scrollLeft / step())), n = Math.round(pos);
      its.forEach(function (_, k) {
        var d = k - pos, nm = names.children[k];
        nm.style.opacity = Math.max(0, 1 - Math.abs(d) * 1.9);
        nm.style.transform = calm ? 'none' : 'translateX(' + (d * 24).toFixed(1) + 'px)';
      });
      if (n === cur) return;
      cur = n; live.textContent = its[n].variant; pr.textContent = price(its[n]); order.href = tg(its[n].ask);
      mark(n);
    }
    var busy = false;
    stage.addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(function () { busy = false; paint(); }); } }, { passive: true });
    stage.addEventListener('touchstart', function () { turn++; mark(cur); }, { passive: true });   // палец важнее нажатого цвета
    window.addEventListener('resize', function () { stage.scrollLeft = step() * cur; paint(); });
    all.onclick = function () { open(its[cur].id, m.scenes[cur][0]); };
    paint();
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

  /* ── Палитра: 84 образца на одном листе 12 × 7; единица — на светлой коже номер тёмный ── */
  '110111100001111100000000111110000000000110000110001100011011100001101011010000010010'.split('').forEach(function (l, n) {
    var c = el('span', l === '1' ? 'dark' : '', n + 1);
    c.style.backgroundPosition = (n % 12 / 11 * 100) + '% ' + (Math.floor(n / 12) / 6 * 100) + '%';
    $('pal').appendChild(c);
  });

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
      b.style.backgroundImage = 'url(img/' + f + '-480.webp)';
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
      b.onclick = function () { if (x === shown) return; history.replaceState({ item: x.id }, '', '#' + x.id); fill(x); centre(); };
      box.appendChild(b);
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
    clearTimeout(closeT); fill(i, first);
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
