/* Кожаная МОНСТЕРа — поведение страницы. Данные лежат в catalog.js. */
(function () {
  'use strict';

  var C = window.KM_CATALOG;
  var PHOTOS = window.KM_PHOTOS || {};
  if (!C) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktop = window.matchMedia('(min-width: 900px)');
  var NBSP = '\u00a0';

  /* ───────── Телеграм: ссылка с готовым текстом ───────── */
  function tgLink(text) {
    return 'https://t.me/' + C.contact.user + '?text=' + encodeURIComponent(text);
  }
  function askText(item) {
    return C.contact.hello + (item.ask || item.title);
  }
  document.querySelectorAll('[data-tg]').forEach(function (a) {
    a.href = tgLink(a.getAttribute('data-tg'));
  });

  /* ───────── Мелкие помощники ───────── */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function priceText(item) {
    if (item.priceText) return item.priceText;
    if (typeof item.price === 'number') {
      return String(item.price).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP) + NBSP + '₽';
    }
    return 'Цена по запросу';
  }
  function fullName(item) {
    return item.title + (item.variant ? ', ' + item.variant : '');
  }
  function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function img(id, sizes, alt, eager) {
    var p = PHOTOS[id] || { w: 800, h: 800, c: '#e9dfcb' };
    return '<img src="img/p/' + id + '-480.webp"' +
      ' srcset="img/p/' + id + '-480.webp 480w, img/p/' + id + '-800.webp 800w"' +
      ' sizes="' + sizes + '" width="' + p.w + '" height="' + p.h + '"' +
      ' alt="' + esc(alt) + '"' + (eager ? '' : ' loading="lazy"') + ' decoding="async"' +
      ' style="background-color:' + p.c + '">';
  }

  var byId = {};
  C.items.forEach(function (it) { byId[it.id] = it; });

  /* ───────── Каталог ───────── */
  function card(item, kind) {
    var sizes = {
      lead: '(min-width: 900px) 460px, 100vw',
      swatch: '(min-width: 620px) 190px, 41vw',
      wide: '(min-width: 900px) 300px, 74vw',
      grid: '(min-width: 900px) 250px, (min-width: 620px) 31vw, 46vw'
    }[kind];
    var name;
    if (kind === 'swatch') {
      name = '<span class="card__name">' + esc(capital(item.variant || item.title)) + '</span>';
    } else {
      name = '<span class="card__name">' + esc(item.title) +
        (item.variant ? '<span class="card__variant">, ' + esc(item.variant) + '</span>' : '') + '</span>';
    }
    var price = kind === 'swatch' ? '' : '<span class="card__price">' + esc(priceText(item)) + '</span>';
    var count = item.photos.length > 1 && kind === 'wide'
      ? '<span class="card__count" aria-hidden="true">' + item.photos.length + ' фото</span>' : '';
    return '<a class="card card--' + kind + '" href="#v/' + item.id + '" data-item="' + item.id + '"' +
      ' aria-label="' + esc(fullName(item) + '. ' + priceText(item) + '. Открыть') + '">' +
      '<span class="ph">' + img(item.photos[0], sizes, fullName(item)) + count + '</span>' +
      '<span class="card__meta">' + name + price + '</span></a>';
  }

  function renderCatalog() {
    var root = $('#catalog-root');
    var chips = $('#cats');
    if (!root) return;
    var html = '';
    var chipHtml = '';
    C.categories.forEach(function (cat) {
      var catItems = C.items.filter(function (it) { return it.cat === cat.id; });
      if (!catItems.length) return;
      chipHtml += '<a class="chip" href="#cat-' + cat.id + '" data-cat="' + cat.id + '">' + esc(cat.title) + '</a>';
      html += '<section class="cat' + (catItems.length === 3 ? ' cat--three' : '') + '" id="cat-' + cat.id + '" aria-labelledby="cat-' + cat.id + '-t">';
      html += '<h3 class="cat__title" id="cat-' + cat.id + '-t">' + esc(cat.title) + '</h3>';
      if (cat.note) html += '<p class="cat__note">' + esc(cat.note) + '</p>';
      cat.groups.forEach(function (g) {
        var items = catItems.filter(function (it) { return it.group === g.id; });
        if (!items.length) return;
        html += '<div class="group group--' + g.layout + (g.layout === 'lead' ? ' picker' : '') + '">';
        if (g.title && g.layout !== 'lead') html += '<div class="group__head"><h4 class="group__title">' + esc(g.title) + '</h4>' + (g.note ? '<p class="group__note">' + esc(g.note) + '</p>' : '') + '</div>';
        if (g.layout === 'lead') {
          if (g.lead) items.sort(function (x, y) { return (y.id === g.lead) - (x.id === g.lead); });
          var first = items[0];
          var sw = '(min-width: 900px) 190px, (min-width: 620px) 190px, 41vw';
          var big = '(min-width: 900px) 460px, 100vw';
          if (g.note) html += '<p class="group__note picker__note">' + esc(g.note) + '</p>';
          html += '<a class="card card--lead picker__photo" href="#v/' + first.id + '" data-item="' + first.id + '" aria-label="' + esc(fullName(first) + '. Открыть карточку') + '">' +
            '<span class="ph">' + img(first.photos[0], big, fullName(first)).replace('<img ', '<img class="picker__img is-on" ') +
            '<img class="picker__img" alt="" width="800" height="800" decoding="async">' +
            '<span class="card__count" aria-hidden="true">' + first.photos.length + ' фото</span></span></a>';
          html += '<div class="picker__meta" aria-live="polite"><p class="picker__name"><b>' + esc(first.title) + '</b><span class="picker__variant">' + esc(capital(first.variant || '')) + '</span></p>' +
            '<p class="picker__price">' + esc(priceText(first)) + '</p></div>';
          html += '<div class="picker__colors"><p class="group__rail-title">' + esc(g.railTitle || 'Другие варианты') + '</p>';
          html += '<ul class="rail rail--swatch">' + items.map(function (it, i) {
            return '<li><button class="swatch" type="button" data-pick="' + it.id + '" aria-pressed="' + (i === 0) + '" aria-label="' + esc('Показать: ' + (it.variant || it.title)) + '">' +
              '<span class="ph">' + img(it.photos[0], sw, '') + '</span><span class="swatch__name">' + esc(capital(it.variant || it.title)) + '</span></button></li>';
          }).join('') + '</ul></div>';
          html += '<ul class="lead-facts">' + first.facts.slice(0, 3).map(function (f) { return '<li>' + esc(f.split(', точный')[0]) + '</li>'; }).join('') + '</ul>';
          html += '<div class="picker__actions"><a class="btn btn--line picker__order" href="' + esc(tgLink(askText(first))) + '">Узнать наличие и заказать</a>' +
            (g.link ? '<a class="textlink" href="' + esc(g.link.href) + '">' + esc(g.link.text) + '</a>' : '') + '</div>';
        } else if (g.layout === 'grid') {
          html += '<ul class="grid">' + items.map(function (it) { return '<li>' + card(it, 'grid') + '</li>'; }).join('') + '</ul>';
        } else {
          html += '<ul class="rail rail--wide rail--n' + items.length + '">' + items.map(function (it) { return '<li>' + card(it, 'wide') + '</li>'; }).join('') + '</ul>';
        }
        html += '</div>';
      });
      html += '</section>';
    });
    root.innerHTML = html;
    chips.innerHTML = chipHtml;
  }
  renderCatalog();

  /* ───────── Выбор оттенка: фото, название и ссылка заказа меняются на месте ───────── */
  document.querySelectorAll('.picker').forEach(function (box) {
    var link = $('.picker__photo', box);
    var imgs = box.querySelectorAll('.picker__img');
    var variant = $('.picker__variant', box);
    var price = $('.picker__price', box);
    var count = $('.card__count', box);
    var order = $('.picker__order', box);
    var token = 0;
    box.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-pick]');
      if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
      var item = byId[btn.getAttribute('data-pick')];
      if (!item) return;
      box.querySelectorAll('[data-pick]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      link.href = '#v/' + item.id;
      link.setAttribute('data-item', item.id);
      link.setAttribute('aria-label', fullName(item) + '. Открыть карточку');
      variant.textContent = capital(item.variant || '');
      price.textContent = priceText(item);
      count.textContent = item.photos.length + ' фото';
      count.style.visibility = item.photos.length > 1 ? '' : 'hidden';
      order.href = tgLink(askText(item));
      var my = ++token;
      var front = imgs[0].classList.contains('is-on') ? imgs[0] : imgs[1];
      var back = front === imgs[0] ? imgs[1] : imgs[0];
      var id = item.photos[0];
      var done = function () {
        if (my !== token) return;
        back.alt = fullName(item); front.alt = '';
        back.classList.add('is-on'); front.classList.remove('is-on');
      };
      back.onload = done; back.onerror = done;
      back.style.backgroundColor = (PHOTOS[id] || {}).c || '';
      back.sizes = front.sizes;
      back.srcset = 'img/p/' + id + '-480.webp 480w, img/p/' + id + '-800.webp 800w';
      back.src = 'img/p/' + id + '-480.webp';
      if (back.complete && back.naturalWidth) done();
    });
  });

  /* ───────── Категории: подсветка текущей и тень у прилипшей полосы ───────── */
  (function () {
    var bar = $('.cats');
    var track = $('#cats');
    if (!bar || !('IntersectionObserver' in window)) return;
    var chips = Array.prototype.slice.call(track.querySelectorAll('.chip'));
    var sections = chips.map(function (c) { return document.getElementById('cat-' + c.dataset.cat); });
    var current = null;

    function setCurrent(id) {
      if (id === current) return;
      current = id;
      chips.forEach(function (c) {
        var on = c.dataset.cat === id;
        if (on) {
          c.setAttribute('aria-current', 'true');
          var left = c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2;
          track.scrollTo({ left: Math.max(0, left), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        } else {
          c.removeAttribute('aria-current');
        }
      });
    }
    var ticking = false;
    function update() {
      ticking = false;
      var line = bar.getBoundingClientRect().bottom + 40;
      var id = sections[0] ? sections[0].id.slice(4) : null;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i] && sections[i].getBoundingClientRect().top <= line) id = sections[i].id.slice(4);
      }
      setCurrent(id);
      bar.classList.toggle('is-stuck', bar.getBoundingClientRect().top <= 0.5);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  /* ───────── Закреплённая кнопка «Написать Оксане» ─────────
     Появляется, когда кнопки первого экрана ушли вверх; прячется у блока контактов,
     где такая же кнопка уже есть, и пока открыт лист с вещью. */
  (function () {
    var dock = $('#dock');
    var heroActions = $('.hero__actions');
    var contacts = $('#contacts');
    if (!dock || !heroActions || !('IntersectionObserver' in window)) return;
    var pastHero = false, atContacts = false, goingDown = false, lastY = window.scrollY;
    function apply() {
      var on = pastHero && !atContacts && !goingDown && !document.documentElement.classList.contains('is-locked');
      dock.classList.toggle('is-on', on);
      if (on) { dock.removeAttribute('aria-hidden'); dock.removeAttribute('tabindex'); }
      else { dock.setAttribute('aria-hidden', 'true'); dock.setAttribute('tabindex', '-1'); }
    }
    new IntersectionObserver(function (e) {
      pastHero = !e[0].isIntersecting && e[0].boundingClientRect.top < 0;
      apply();
    }).observe(heroActions);
    new IntersectionObserver(function (e) {
      atContacts = e[0].isIntersecting;
      apply();
    }, { rootMargin: '0px' }).observe(contacts);
    // вниз — кнопка уходит и не закрывает вещи, вверх — возвращается
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (Math.abs(y - lastY) < 8) return;
      var down = y > lastY;
      lastY = y;
      if (down !== goingDown) { goingDown = down; apply(); }
    }, { passive: true });
    document.addEventListener('km:lock', apply);
  })();

  /* ───────── Лист с вещью ─────────
     Адрес вида #v/monstera-emerald: вещь можно переслать ссылкой,
     а кнопка «назад» на телефоне закрывает лист. */
  var sheet = $('#sheet');
  var panel = $('#sheet-panel');
  var body = $('#sheet-body');
  var track = $('#gal-track');
  var dots = $('#gal-dots');
  var gal = $('#gal');
  var info = $('#sheet-info');
  var order = $('#sheet-order');
  var openedHere = false;   // лист открыт кликом на этой странице → «назад» вернёт к каталогу
  var lastTrigger = null;
  var closeTimer = null;
  var currentId = null;

  function fillSheet(item) {
    var sizes = '(min-width: 900px) 520px, 100vw';
    track.innerHTML = item.photos.map(function (id, i) {
      return '<div class="gal__slide">' + img(id, sizes, fullName(item) + ' — фото ' + (i + 1) + ' из ' + item.photos.length, i === 0) + '</div>';
    }).join('');
    dots.innerHTML = item.photos.length > 1 ? item.photos.map(function (_, i) { return '<i' + (i === 0 ? ' class="is-on"' : '') + '></i>'; }).join('') : '';
    if (item.photos.length > 1) gal.removeAttribute('data-single'); else gal.setAttribute('data-single', '');
    track.scrollLeft = 0;

    var hasPrice = item.priceText || typeof item.price === 'number';
    var h = '';
    h += '<h2 class="sheet__title" id="sheet-title">' + esc(item.title) +
      (item.variant ? '<span class="sheet__variant">' + esc(capital(item.variant)) + '</span>' : '') + '</h2>';
    h += '<p class="sheet__price">' + esc(priceText(item)) +
      (hasPrice ? '' : '<small>Актуальную цену скажет Оксана</small>') + '</p>';
    h += '<div class="sheet__note"><svg viewBox="0 0 320 357" aria-hidden="true"><use href="#leaf-bold"/></svg>' +
      '<b>Шьётся под заказ</b>' + esc(item.note || 'Оттенок кожи может немного отличаться от фото, а срок зависит от поставки.') + '</div>';
    h += '<div class="sheet__text">' + (item.text || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>';
    if (item.facts && item.facts.length) {
      h += '<ul class="facts">' + item.facts.map(function (f) {
        return '<li>' + (/^(около )?\d+ × \d+ см/.test(f) ? 'Размер — ' : '') + esc(f) + '</li>';
      }).join('') + '</ul>';
    }
    if (item.post) {
      h += '<p class="sheet__source">Фото и описание — из <a href="https://t.me/' + C.contact.channel + '/' + item.post + '" target="_blank" rel="noopener">поста в канале</a>.</p>';
    }
    info.innerHTML = h;
    order.href = tgLink(askText(item));
    order.setAttribute('aria-label', 'Узнать наличие и заказать: ' + fullName(item) + '. Откроется Телеграм');
    body.scrollTop = 0;
    info.scrollTop = 0;
    updateNav();
  }

  function lock(on) {
    var root = document.documentElement;
    var bar = window.innerWidth - root.clientWidth;      // ширина полосы прокрутки, чтобы страница не дёрнулась
    root.style.paddingRight = on && bar > 0 ? bar + 'px' : '';
    root.classList.toggle('is-locked', on);
    document.dispatchEvent(new CustomEvent('km:lock'));
  }

  function openSheet(id) {
    var item = byId[id];
    if (!item) return false;
    clearTimeout(closeTimer);
    currentId = id;
    fillSheet(item);
    sheet.classList.remove('is-closing');
    panel.style.transform = '';
    if (!sheet.open) {
      if (typeof sheet.showModal === 'function') sheet.showModal(); else sheet.setAttribute('open', '');
      lock(true);
      // два кадра: сначала браузер рисует лист за экраном, потом он выезжает
      requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.classList.add('is-open'); }); });
    }
    return true;
  }

  function hideSheet() {
    if (!sheet.open || sheet.classList.contains('is-closing')) return;
    currentId = null;
    sheet.classList.add('is-closing');
    sheet.classList.remove('is-open');
    panel.style.transform = '';
    var done = function () {
      clearTimeout(closeTimer);
      if (!sheet.classList.contains('is-closing')) return;
      sheet.classList.remove('is-closing');
      if (typeof sheet.close === 'function') sheet.close(); else sheet.removeAttribute('open');
      lock(false);
      track.innerHTML = '';
      if (lastTrigger && document.contains(lastTrigger)) { try { lastTrigger.focus({ preventScroll: true }); } catch (e) {} }
      lastTrigger = null;
    };
    closeTimer = setTimeout(done, reduceMotion.matches ? 220 : 360);
  }

  // закрыть по действию пользователя: вернуть адрес к каталогу
  function requestClose() {
    if (openedHere && history.length > 1) {
      history.back();              // сработает hashchange → hideSheet
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      hideSheet();
    }
    openedHere = false;
  }

  function route() {
    var m = /^#v\/([\w-]+)$/.exec(location.hash);
    if (m && byId[m[1]]) {
      if (currentId !== m[1]) openSheet(m[1]);
    } else {
      hideSheet();
      openedHere = false;
    }
  }
  window.addEventListener('hashchange', route);

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-item]');
    if (a) { openedHere = true; lastTrigger = a; return; }
    if (e.target.closest && e.target.closest('[data-close]')) { e.preventDefault(); requestClose(); }
  });
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); requestClose(); });

  /* галерея: точки и стрелки */
  function slideIndex() {
    var w = track.clientWidth || 1;
    return Math.round(track.scrollLeft / w);
  }
  function updateNav() {
    var i = slideIndex();
    var n = track.children.length;
    Array.prototype.forEach.call(dots.children, function (d, k) { d.classList.toggle('is-on', k === i); });
    var prev = $('.gal__nav--prev'), next = $('.gal__nav--next');
    if (prev) prev.disabled = i <= 0;
    if (next) next.disabled = i >= n - 1;
  }
  var galTick = false;
  track.addEventListener('scroll', function () {
    if (!galTick) { galTick = true; requestAnimationFrame(function () { galTick = false; updateNav(); }); }
  }, { passive: true });
  function go(dir) {
    track.scrollTo({ left: (slideIndex() + dir) * track.clientWidth, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  }
  $('.gal__nav--prev').addEventListener('click', function () { go(-1); });
  $('.gal__nav--next').addEventListener('click', function () { go(1); });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });

  /* потянуть лист вниз за ручку — закрыть (только телефон) */
  (function () {
    var grab = $('#sheet-grab');
    var scrim = $('.sheet__scrim');
    var startY = 0, startT = 0, dy = 0, active = false, pid = null;
    grab.addEventListener('pointerdown', function (e) {
      if (desktop.matches || active) return;
      active = true; pid = e.pointerId; startY = e.clientY; startT = e.timeStamp; dy = 0;
      try { grab.setPointerCapture(pid); } catch (err) {}
      sheet.classList.add('is-dragging');
    });
    grab.addEventListener('pointermove', function (e) {
      if (!active || e.pointerId !== pid) return;
      dy = e.clientY - startY;
      var y = dy > 0 ? dy : dy / 6;            // вверх — с сопротивлением
      panel.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
      scrim.style.opacity = String(Math.max(0, 1 - Math.max(0, dy) / (panel.offsetHeight * 0.9)));
    });
    function end(e) {
      if (!active || e.pointerId !== pid) return;
      active = false;
      var v = dy / Math.max(1, e.timeStamp - startT);   // px/мс
      sheet.classList.remove('is-dragging');
      scrim.style.opacity = '';
      if (dy > 120 || (dy > 24 && v > 0.45)) {
        requestClose();
      } else {
        panel.style.transform = '';
      }
    }
    grab.addEventListener('pointerup', end);
    grab.addEventListener('pointercancel', end);
  })();

  // открыть вещь, если страницу открыли по прямой ссылке
  route();
})();
