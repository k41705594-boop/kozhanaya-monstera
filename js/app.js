(function () {
  'use strict';
  var K = window.KM_CATALOG, $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var byId = {}; K.items.forEach(function (i) { byId[i.id] = i; });

  // короткие предлоги не остаются в конце строки
  function nb(t) { return String(t).replace(/(^|[ «(\u00a0])([а-яё]{1,2}) (?=\S)/gi, '$1$2\u00a0'); }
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
    im.srcset = 'img/' + f + '-480.webp 480w, img/' + f + '-800.webp 800w';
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

  /* ── Выбор цвета ── */
  var bags = K.items.filter(function (i) { return i.group === 'monstera'; });
  var track = $('pick-track'), chips = $('chips'), tones = $('pick-tones'), names = $('pick-names'), cur = -1, slides = [];

  function chip(i, on) {
    var b = el('button'); b.type = 'button';
    b.style.backgroundImage = 'url(img/s/' + i.swatch + '.webp)';
    b.setAttribute('aria-label', i.variant); b.setAttribute('aria-pressed', String(!!on));
    return b;
  }
  bags.forEach(function (i, n) {
    var s = el('button'); s.type = 'button'; s.setAttribute('aria-label', 'Открыть: ' + alt(i));
    s.appendChild(pic(i.photos[0], alt(i), '(min-width:860px) 52vw, 100vw'));
    s.onclick = function () { if (n === cur) open(i.id); else go(n); };
    track.appendChild(s); slides.push(s);
    var c = chip(i); c.onclick = function () { go(n); }; chips.appendChild(c);
    var t = el('i'); t.style.backgroundColor = i.tone; tones.appendChild(t);
    names.appendChild(el('span', '', i.variant));
  });
  function step() { return slides[1].offsetLeft - slides[0].offsetLeft; }
  function go(n) {
    var far = Math.abs(n - cur) > 3;
    track.scrollTo({ left: step() * n, behavior: calm || far ? 'auto' : 'smooth' });
    if (far && !calm) names.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }
  // фон, название и размер кадра идут за пальцем, а не за таймером
  function paint() {
    var pos = Math.max(0, Math.min(bags.length - 1, track.scrollLeft / step())), low = Math.floor(pos);
    bags.forEach(function (_, k) {
      var d = k - pos, near = Math.abs(d);
      tones.children[k].style.opacity = k === low ? 1 : k === low + 1 ? pos - low : 0;
      var nm = names.children[k];
      nm.style.opacity = Math.max(0, 1 - near * 1.9);
      nm.style.transform = calm ? 'none' : 'translateX(' + (d * 24).toFixed(1) + 'px)';
    });
    setColor(Math.round(pos));
  }
  function setColor(n) {
    if (n === cur) return;
    var i = bags[n]; cur = n;
    $('pick-name').textContent = i.variant;
    $('pick-price').textContent = price(i);
    $('pick-order').href = tg(i.ask);
    [].forEach.call(chips.children, function (c, k) { c.setAttribute('aria-pressed', String(k === n)); });
  }
  var busy = false;
  track.addEventListener('scroll', function () {
    if (!busy) { busy = true; requestAnimationFrame(function () { busy = false; paint(); }); }
  }, { passive: true });
  window.addEventListener('resize', function () { track.scrollLeft = step() * cur; paint(); });
  $('pick-more').onclick = function () { open(bags[cur].id); };
  paint();

  /* ── В образе ── */
  K.looks.forEach(function (l) {
    var i = byId[l[1]], b = el('button'), c = el('span', 'cap'); b.type = 'button';
    b.appendChild(pic(l[0], l[2] + (i.variant ? ', ' + i.variant : '') + ', в образе', '(min-width:860px) 372px, 74vw'));
    c.appendChild(el('span', '', l[2])); c.appendChild(el('span', '', price(i))); b.appendChild(c);
    b.onclick = function () { open(i.id, l[0]); };
    $('looks').appendChild(b);
  });

  /* ── Каталог ── */
  var tabs = $('tabs'), cats = $('cats'), tabOf = {};
  K.categories.forEach(function (c) {
    var a = el('a', '', c.tab || c.title); a.href = '#' + c.id; tabs.appendChild(a); tabOf[c.id] = a;
    var rail = c.layout === 'rail';
    var list = K.items.filter(function (i) { return i.cat === c.id && i.group !== 'monstera'; });
    if (c.first) list.unshift(byId[c.first[1]]);
    var s = el('section', 'cat' + (rail ? ' cat--rail' : '') + (c.flip ? ' cat--flip' : '')); s.id = c.id;
    if (rail) {
      var bg = el('button', 'big'); bg.type = 'button'; bg.setAttribute('aria-label', 'Открыть: ' + c.title);
      bg.appendChild(pic(c.lead, c.title, '(min-width:860px) 600px, 100vw'));
      bg.onclick = function () { open(c.of, c.lead); };
      s.appendChild(bg);
    }
    var h = el('div', 'cat__head'); h.appendChild(el('h2', '', c.title));
    if (c.note) h.appendChild(el('p', '', c.note));
    s.appendChild(h);
    var g = el('div', rail ? 'rail' : 'grid' + (c.layout === 'three' ? ' grid--three' : ''));
    list.forEach(function (i, n) {
      var b = el('button', 'card'), w = el('span', 'card__img'), t = el('span', 'card__t'); b.type = 'button';
      var lead = c.first && n === 0 ? c.first[0] : null;
      w.appendChild(pic(lead || i.photos[0], alt(i), rail ? '250px' : n === 0 ? '(min-width:860px) 610px, 95vw' : '(min-width:860px) 300px, 46vw'));
      t.appendChild(el('span', '', rail ? i.variant : i.title));
      t.appendChild(el('span', 'card__sub', price(i)));
      b.appendChild(w); b.appendChild(t);
      b.onclick = function () { open(i.id, lead); };
      // мышь: второе фото проявляется поверх первого
      b.onpointerenter = function (e) {
        if (e.pointerType !== 'mouse' || rail || lead || i.photos.length < 2 || w.children.length > 1) return;
        var s2 = pic(i.photos[1], '', '(min-width:860px) 480px, 50vw', true); s2.className = 'card__two';
        s2.decode().then(function () { w.appendChild(s2); s2.getBoundingClientRect(); w.classList.add('has-two'); }, function () {});
      };
      g.appendChild(b);
    });
    s.appendChild(g); cats.appendChild(s);
  });
  var active;
  function mark(id) {
    if (id === active) return; active = id;
    Object.keys(tabOf).forEach(function (k) { tabOf[k].setAttribute('aria-current', String(k === id)); });
    var a = tabOf[id], box = tabs;
    box.scrollTo({ left: a.offsetLeft - (box.clientWidth - a.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
    }, { rootMargin: '-80px 0px -75% 0px' });
    [].forEach.call(cats.querySelectorAll('.cat'), function (s) { io.observe(s); });
  }
  mark(K.categories[0].id);

  [].forEach.call(document.querySelectorAll('main > section > img, .order img'), soft);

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
    ph.forEach(function (f, n) { gal.appendChild(pic(f, alt(i, n), '(min-width:860px) 590px, 100vw', n === 0)); });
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
    var sib = i.group === 'monstera' ? bags : K.items.filter(function (x) { return i.variant && x.group === i.group; });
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
    // цвет, выбранный в карточке, остаётся выбранным и на странице
    var n = bags.indexOf(shown); if (n >= 0 && n !== cur) { track.scrollLeft = step() * n; paint(); }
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
