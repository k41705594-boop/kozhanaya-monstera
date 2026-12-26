(function () {
  'use strict';
  var K = window.KM_CATALOG, $ = function (id) { return document.getElementById(id); };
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
    return im;
  }

  /* ── Выбор цвета ── */
  var bags = K.items.filter(function (i) { return i.group === 'monstera'; });
  bags.sort(function (a, b) { return (b.id === 'monstera-petrol') - (a.id === 'monstera-petrol'); });
  var pick = document.querySelector('.pick'), track = $('pick-track'), chips = $('chips'), cur = -1, fadeT, lock = 0;

  function chip(i, on) {
    var b = el('button'); b.type = 'button';
    b.style.backgroundImage = 'url(img/s/' + i.swatch + '.webp)';
    b.setAttribute('aria-label', i.variant); b.setAttribute('aria-pressed', String(!!on));
    return b;
  }
  bags.forEach(function (i, n) {
    var s = el('button'); s.type = 'button'; s.setAttribute('aria-label', 'Открыть: ' + alt(i));
    s.appendChild(pic(i, 0, '(min-width:760px) 700px, 100vw'));
    s.onclick = function () { open(i.id); };
    track.appendChild(s);
    var c = chip(i);
    c.onclick = function () {
      setColor(n); lock = Date.now() + 250;
      track.style.scrollBehavior = 'auto';
      track.scrollLeft = track.clientWidth * n;
    };
    chips.appendChild(c);
  });
  function setColor(n) {
    if (n === cur || !bags[n]) return;
    var i = bags[n], first = cur < 0; cur = n;
    $('pick-name').textContent = i.variant;
    $('pick-name').classList.toggle('is-long', i.variant.length > 13);
    $('pick-price').textContent = price(i);
    $('pick-order').href = tg(i.ask);
    [].forEach.call(chips.children, function (c, k) { c.setAttribute('aria-pressed', String(k === n)); });
    clearTimeout(fadeT);
    if (first) { pick.style.setProperty('--tone', i.tone); return; }
    pick.style.setProperty('--tone-next', i.tone);
    pick.classList.add('is-fading');
    fadeT = setTimeout(function () { pick.style.setProperty('--tone', i.tone); pick.classList.remove('is-fading'); }, 400);
  }
  window.addEventListener('resize', function () { lock = Date.now() + 200; track.scrollLeft = track.clientWidth * cur; });
  track.addEventListener('scroll', function () {
    if (Date.now() < lock) return;
    setColor(Math.round(track.scrollLeft / track.clientWidth));
  }, { passive: true });
  $('pick-more').onclick = function () { open(bags[cur].id); };
  setColor(0);

  /* ── Каталог ── */
  var tabs = $('tabs'), cats = $('cats'), tabOf = {};
  K.categories.forEach(function (c) {
    var a = el('a', '', c.tab || c.title); a.href = '#' + c.id; tabs.appendChild(a); tabOf[c.id] = a;
    var list = K.items.filter(function (i) { return i.cat === c.id && i.group !== 'monstera'; });
    var s = el('section', 'cat' + (c.dark ? ' cat--dark' : '')); s.id = c.id;
    var h = el('div', 'cat__head'); h.appendChild(el('h2', '', c.title));
    if (c.note) h.appendChild(el('p', '', c.note));
    s.appendChild(h);
    var g = el('div', c.layout === 'rail' ? 'rail' : 'grid' + (c.layout === 'lead' ? ' grid--lead n' + list.length : ''));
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
      g.appendChild(b);
    });
    s.appendChild(g); cats.appendChild(s);
  });
  var active;
  function mark(id) {
    if (id === active) return; active = id;
    Object.keys(tabOf).forEach(function (k) { tabOf[k].setAttribute('aria-current', String(k === id)); });
    var a = tabOf[id], box = tabs;
    box.scrollTo({ left: a.offsetLeft - 40, behavior: 'auto' });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
    }, { rootMargin: '-80px 0px -75% 0px' });
    [].forEach.call(cats.querySelectorAll('.cat'), function (s) { io.observe(s); });
  }
  mark(K.categories[0].id);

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
    $('gal-nav').hidden = i.photos.length < 2;
    gal.scrollLeft = 0; count();
    var fs = $('sheet-facts'); fs.textContent = '';
    i.facts.forEach(function (f) { fs.appendChild(el('li', '', f.charAt(0).toUpperCase() + f.slice(1))); });
    var tx = $('sheet-text'); tx.textContent = '';
    i.text.forEach(function (t) { tx.appendChild(el('p', '', t)); });
    $('sheet-note').textContent = i.note || '';
    var sib = K.items.filter(function (x) { return i.variant && x.group === i.group; });
    var box = $('sheet-colors'); box.textContent = '';
    box.className = 'chips chips--sheet';
    if (sib.length > 1) sib.forEach(function (x) {
      var b = chip(x, x === i);
      if (!x.swatch) b.style.backgroundImage = 'url(img/t/' + x.photos[0] + '-s.webp)';
      b.onclick = function () { if (x === shown) return; history.replaceState({ item: x.id }, '', '#' + x.id); fill(x); };
      box.appendChild(b);
      if (x === i) box.scrollLeft = b.offsetLeft - 130;
    });
  }
  function count() {
    var n = shown.photos.length;
    $('gal-count').textContent = n > 1 ? Math.round(gal.scrollLeft / (gal.clientWidth || 1)) + 1 + ' из ' + n : '';
  }
  gal.addEventListener('scroll', count, { passive: true });
  [].forEach.call($('gal-nav').children, function (b, k) {
    b.onclick = function () { gal.scrollBy({ left: (k ? 1 : -1) * gal.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  });
  function show(i) {
    clearTimeout(closeT); fill(i);
    $('sheet-scroll').scrollTop = 0;
    if (!sheet.open) { sheet.showModal(); document.documentElement.style.overflow = 'hidden'; }
    gal.scrollLeft = 0;
    sheet.getBoundingClientRect(); sheet.classList.add('is-open');
  }
  function hide() {
    if (!sheet.open) return;
    sheet.classList.remove('is-open'); document.documentElement.style.overflow = '';
    closeT = setTimeout(function () { sheet.close(); }, 340);
    // цвет, выбранный в карточке, остаётся выбранным и на странице
    var n = bags.indexOf(shown); if (n >= 0 && n !== cur) chips.children[n].click();
  }
  function open(id) { history.pushState({ item: id }, '', '#' + id); show(byId[id]); }
  function back() { if (history.state && history.state.item) history.back(); else { history.replaceState(null, '', location.pathname + location.search); hide(); } }
  window.addEventListener('popstate', function () {
    var i = byId[location.hash.slice(1)];
    if (i) show(i); else hide();
  });
  $('sheet-close').onclick = back;
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); back(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) back(); });

  $('end-write').href = 'https://t.me/' + K.contact.user + '?text=' + encodeURIComponent('Здравствуйте! Пишу с сайта, хочу спросить про заказ.');
  var direct = byId[location.hash.slice(1)];
  if (direct) { history.replaceState(null, '', location.href); show(direct); }
  else if (location.hash && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
})();
