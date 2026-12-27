(function () {
  'use strict';
  var K = window.KM_CATALOG, $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var byId = {}; K.items.forEach(function (i) { byId[i.id] = i; });

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function price(i) {
    if (i.price) return String(i.price).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0₽';
    return i.priceText || 'Цена по запросу';
  }
  function tg(ask) { return 'https://t.me/' + K.contact.user + '?text=' + encodeURIComponent(K.contact.hello + ask); }
  function alt(i, n) { return i.title + (i.variant ? ', ' + i.variant : '') + (n ? ', фото ' + (n + 1) : ''); }
  // первое фото каждой вещи обрезано отдельно и лежит в img/t
  function pic(i, n, sizes, eager) {
    var im = new Image(), f = i.photos[n];
    im.decoding = 'async';
    if (!eager) im.loading = 'lazy';
    im.alt = alt(i, n);
    im.sizes = sizes;
    if (n === 0) { im.srcset = 'img/t/' + f + '-s.webp 480w, img/t/' + f + '.webp 800w'; im.src = 'img/t/' + f + '.webp'; }
    else { im.srcset = 'img/p/' + f + '-480.webp 480w, img/p/' + f + '-800.webp 800w'; im.src = 'img/p/' + f + '-800.webp'; }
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
  bags.sort(function (a, b) { return (b.id === 'monstera-petrol') - (a.id === 'monstera-petrol'); });
  var track = $('pick-track'), chips = $('chips'), tones = $('pick-tones'), names = $('pick-names'), cur = -1, slides = [];

  function chip(i, on) {
    var b = el('button'); b.type = 'button';
    b.style.backgroundImage = 'url(img/s/' + i.swatch + '.webp)';
    b.setAttribute('aria-label', i.variant); b.setAttribute('aria-pressed', String(!!on));
    return b;
  }
  bags.forEach(function (i, n) {
    var s = el('button'); s.type = 'button'; s.setAttribute('aria-label', 'Открыть: ' + alt(i));
    s.appendChild(pic(i, 0, '(min-width:760px) 700px, 88vw'));
    s.onclick = function () { if (n === cur) open(i.id); else go(n); };
    track.appendChild(s); slides.push(s);
    var c = chip(i); c.onclick = function () { go(n); }; chips.appendChild(c);
    var t = el('i'); t.style.backgroundColor = i.tone; tones.appendChild(t);
    names.appendChild(el('span', i.variant.length > 13 ? 'is-long' : '', i.variant));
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
      nm.style.transform = calm ? 'none' : 'translateX(' + (d * 46).toFixed(2) + '%)';
      if (!calm) slides[k].firstChild.style.transform = 'scale(' + (1 - Math.min(near, 1) * .09).toFixed(4) + ')';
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

  /* ── Каталог ── */
  var tabs = $('tabs'), cats = $('cats'), tabOf = {};
  K.categories.forEach(function (c) {
    var a = el('a', '', c.tab || c.title); a.href = '#' + c.id; tabs.appendChild(a); tabOf[c.id] = a;
    var list = K.items.filter(function (i) { return i.cat === c.id && i.group !== 'monstera'; });
    var s = el('section', 'cat' + (c.dark ? ' cat--dark' : '')); s.id = c.id;
    var h = el('div', 'cat__head'); h.appendChild(el('h2', '', c.title));
    if (c.note) h.appendChild(el('p', '', c.note));
    s.appendChild(h);
    var g = el('div', c.layout === 'rail' ? 'rail' : 'grid' + (c.layout === 'lead' ? ' grid--lead n' + list.length : '') + (c.phone ? ' p-' + c.phone : ''));
    var more = c.phone === 'rail' ? el('div', 'more') : g;   // на телефоне всё после крупной вещи едет лентой
    list.forEach(function (i, n) {
      var lead = n === 0 && c.layout === 'lead';
      var b = el('button', 'card' + (lead ? ' card--lead' : '')); b.type = 'button';
      var w = el('span', 'card__img');
      w.appendChild(pic(i, 0, lead || c.layout === 'rail' ? '(min-width:760px) 640px, 95vw' : '(min-width:760px) 310px, 48vw'));
      var t = el('span', 'card__t');
      t.appendChild(el('span', '', c.layout === 'rail' ? i.variant : i.title));
      t.appendChild(el('span', 'card__sub', price(i)));
      b.appendChild(w); b.appendChild(t);
      b.onclick = function () { open(i.id); };
      // мышь: второе фото проявляется поверх первого
      b.onpointerenter = function (e) {
        if (e.pointerType !== 'mouse' || i.photos.length < 2 || w.children.length > 1) return;
        var s2 = pic(i, 1, '(min-width:760px) 480px, 50vw', true); s2.alt = ''; s2.className = 'card__two';
        s2.decode().then(function () { w.appendChild(s2); s2.getBoundingClientRect(); w.classList.add('has-two'); }, function () {});
      };
      (lead ? g : more).appendChild(b);
    });
    if (more !== g) g.appendChild(more);
    s.appendChild(g);
    // обложки и ежедневники на широком экране стоят рядом, со сдвигом
    if (c.pair) { var p = cats.querySelector('.pair') || cats.appendChild(el('div', 'pair')); p.appendChild(s); } else cats.appendChild(s);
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

  [].forEach.call(document.querySelectorAll('main img[loading=lazy], .end__photo'), soft);

  /* ── Появление кадров при прокрутке ── */
  if (!calm && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    [].forEach.call(document.querySelectorAll('.det__b > div, .det__c > div, .order li'), function (n) {
      if (n.getBoundingClientRect().top > innerHeight) { n.classList.add('rise'); seen.observe(n); }
    });
  }

  /* ── Медленное движение кадров за прокруткой ── */
  var drift = [], leaf = document.querySelector('.hero__leaf'), ticking = false;
  [['.det__a img', 1], ['.order figure img', 2]].forEach(function (d) { drift.push([document.querySelector(d[0]), d[1]]); });
  function move() {
    ticking = false;
    var vh = innerHeight, y = scrollY;
    if (y < vh * 1.2) { leaf.style.translate = '0 ' + (y * .16).toFixed(1) + 'px'; leaf.style.rotate = (y * -.007).toFixed(2) + 'deg'; }
    drift.forEach(function (d) {
      var r = d[0].parentNode.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh;   // −1 сверху, 0 посередине, 1 снизу
      d[0].style.transform = d[1] === 1 ? 'scale(1.16) translateY(' + (p * -6).toFixed(2) + '%)'
        : 'rotate(' + (-6 - p * 9).toFixed(2) + 'deg)';
    });
  }
  if (!calm) {
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
    move();
  }

  /* ── Карточка вещи ── */
  var sheet = $('sheet'), gal = $('gal'), shown = null, closeT;
  function fill(i) {
    shown = i;
    $('sheet-title').textContent = i.title;
    $('sheet-variant').textContent = i.variant || ''; $('sheet-variant').hidden = !i.variant;
    $('sheet-price').textContent = price(i);
    $('sheet-order').href = tg(i.ask);
    gal.textContent = '';
    i.photos.forEach(function (f, n) { gal.appendChild(pic(i, n, '(min-width:760px) 570px, 100vw', n === 0)); });
    var th = $('gal-thumbs'); th.textContent = '';
    if (i.photos.length > 1) i.photos.forEach(function (f, n) {
      var b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Фото ' + (n + 1));
      b.style.backgroundImage = 'url(img/' + (n ? 'p/' + f + '-480' : 't/' + f + '-s') + '.webp)';
      b.onclick = function () { gal.scrollTo({ left: n * gal.clientWidth, behavior: calm ? 'auto' : 'smooth' }); };
      th.appendChild(b);
    });
    var fs = $('sheet-facts'); fs.textContent = '';
    i.facts.forEach(function (f) { fs.appendChild(el('li', '', f.charAt(0).toUpperCase() + f.slice(1))); });
    var tx = $('sheet-text'); tx.textContent = '';
    i.text.forEach(function (t) { tx.appendChild(el('p', '', t)); });
    $('sheet-note').textContent = i.note || '';
    var leather = i.cat === 'bags' || i.cat === 'backpacks' || /-leaf$/.test(i.id);
    $('sheet-care').textContent = [leather ? K.care.shade : '', i.print ? K.care.print : ''].join(' ').trim();
    var dots = $('gal-dots'); dots.textContent = '';
    if (i.photos.length > 1) i.photos.forEach(function () { dots.appendChild(el('i')); });
    gal.scrollLeft = 0; count();
    var sib = i.group === 'monstera' ? bags : K.items.filter(function (x) { return i.variant && x.group === i.group; });
    var box = $('sheet-colors'); box.textContent = '';
    box.className = 'chips chips--sheet';
    if (sib.length > 1) sib.forEach(function (x) {
      var b = chip(x, x === i);
      if (!x.swatch) b.style.backgroundImage = 'url(img/t/' + x.photos[0] + '-s.webp)';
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
  function show(i) {
    clearTimeout(closeT); fill(i);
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
    g = e.touches.length === 1 && innerWidth < 760 ? { x: t.clientX, y: t.clientY, top: body.scrollTop, mode: '', d: 0, v: 0, ly: t.clientY, lt: e.timeStamp } : null;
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

  function open(id) { history.pushState({ item: id }, '', '#' + id); show(byId[id]); }
  function back() { if (history.state && history.state.item) history.back(); else { history.replaceState(null, '', location.pathname + location.search); hide(); } }
  window.addEventListener('popstate', function () {
    var i = byId[location.hash.slice(1)];
    if (i) show(i); else hide();
  });
  $('sheet-close').onclick = back;
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); back(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target === shade) back(); });

  $('sheet-stock').textContent = K.care.stock;
  $('dock').href = $('end-write').href = 'https://t.me/' + K.contact.user + '?text=' + encodeURIComponent('Здравствуйте! Пишу с сайта, хочу спросить про заказ.');
  var direct = byId[location.hash.slice(1)];
  if (direct) { history.replaceState(null, '', location.href); show(direct); }
  else if (location.hash && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
})();
