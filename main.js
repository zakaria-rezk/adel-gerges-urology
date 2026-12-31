/* د/ عادل جرجس رسمي — interactions
   Vanilla JS, no dependencies. Everything degrades gracefully without JS. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- header / progress / call bar ---------- */
  var header = document.getElementById('header');
  var bar = document.querySelector('.progress span');
  var callbar = document.querySelector('.callbar');
  var ticking = false;

  function onScroll() {
    var top = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('scrolled', top > 40);
    if (bar) bar.style.width = (max > 0 ? Math.min(100, (top / max) * 100) : 0) + '%';
    if (callbar) callbar.classList.toggle('show', top > 460);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var burger = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  /* ---------- language toggle ---------- */
  var langBtn = document.getElementById('langBtn');
  var texts = Array.prototype.slice.call(document.querySelectorAll('[data-en]'));
  var attrs = Array.prototype.slice.call(document.querySelectorAll('[data-en-aria],[data-en-alt]'));

  texts.forEach(function (el) { el.dataset.ar = el.innerHTML; });
  attrs.forEach(function (el) {
    el.dataset.arAria = el.getAttribute('aria-label') || '';
    el.dataset.arAlt = el.getAttribute('alt') || '';
  });

  function setLang(lang) {
    var en = lang === 'en';
    root.setAttribute('lang', en ? 'en' : 'ar');
    root.setAttribute('dir', en ? 'ltr' : 'rtl');
    root.classList.toggle('lang-en', en);
    texts.forEach(function (el) { el.innerHTML = en ? el.dataset.en : el.dataset.ar; });
    attrs.forEach(function (el) {
      if (el.hasAttribute('data-en-aria')) el.setAttribute('aria-label', en ? el.dataset.enAria : el.dataset.arAria);
      if (el.hasAttribute('data-en-alt')) el.setAttribute('alt', en ? el.dataset.enAlt : el.dataset.arAlt);
    });
    if (langBtn) {
      langBtn.setAttribute('aria-pressed', String(en));
      langBtn.setAttribute('aria-label', en ? 'Switch to Arabic' : 'Switch to English');
    }
    try { localStorage.setItem('agr-lang', lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
  }
  if (langBtn) {
    langBtn.addEventListener('click', function () {
      setLang(root.getAttribute('lang') === 'en' ? 'ar' : 'en');
    });
  }
  var stored = null;
  try { stored = localStorage.getItem('agr-lang'); } catch (e) {}
  if (stored === 'en') setLang('en');

  /* ---------- reveal on scroll ---------- */
  var targets = document.querySelectorAll(
    '.h2, .kicker, .lead, .muted, .fact, .svc__row, .why__item, .steps li, .place, .acc__item, .portrait, .link, .note'
  );
  Array.prototype.forEach.call(targets, function (el) { el.classList.add('rise'); });
  if ('IntersectionObserver' in window && !reduce) {
    var groups = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var parent = el.parentElement;
        var idx = groups.get(parent) || 0;
        groups.set(parent, idx + 1);
        el.style.transitionDelay = Math.min(idx * 70, 350) + 'ms';
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    Array.prototype.forEach.call(targets, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(targets, function (el) { el.classList.add('in'); });
  }

  /* ---------- active nav ---------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  if ('IntersectionObserver' in window && links.length) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { so.observe(s); });
  }

  /* ---------- hero parallax ---------- */
  var art = document.querySelector('.hero__art');
  var copy = document.querySelector('.hero__copy');
  if (art && !reduce) {
    var raf = null, last = 0;
    window.addEventListener('scroll', function () {
      var sy = window.scrollY;
      if (sy > window.innerHeight * 1.15) return;
      last = sy;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        art.style.transform = 'translate3d(0,' + (last * 0.055).toFixed(1) + 'px,0)';
        if (copy) copy.style.transform = 'translate3d(0,' + (last * 0.03).toFixed(1) + 'px,0)';
        raf = null;
      });
    }, { passive: true });
  }

  /* ---------- cursor ---------- */
  var cursor = document.querySelector('.cursor');
  if (cursor && fine && !reduce) {
    var cx = 0, cy = 0, tx = 0, ty = 0, started = false;
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!started) { started = true; cursor.classList.add('on'); }
      var hit = e.target.closest('a, button, .svc__row, .place, .acc__btn');
      cursor.classList.toggle('grow', !!hit);
    }, { passive: true });
    (function loop() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursor.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();
    document.addEventListener('pointerleave', function () { cursor.classList.remove('on'); });
  }

  /* ---------- accordion ---------- */
  function remeasure() {
    var open = document.querySelector('.acc__item.open .acc__p');
    if (open) open.style.maxHeight = open.scrollHeight + 20 + 'px';
  }
  Array.prototype.forEach.call(document.querySelectorAll('.acc__item'), function (item) {
    var btn = item.querySelector('.acc__btn');
    var panel = item.querySelector('.acc__p');
    if (!btn || !panel) return;
    btn.addEventListener('click', function () {
      var isOpen = item.classList.contains('open');
      Array.prototype.forEach.call(document.querySelectorAll('.acc__item.open'), function (other) {
        other.classList.remove('open');
        other.querySelector('.acc__btn').setAttribute('aria-expanded', 'false');
        other.querySelector('.acc__p').style.maxHeight = '0px';
      });
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 20 + 'px';
      }
    });
  });
  window.addEventListener('resize', remeasure);
  document.addEventListener('langchange', function () { setTimeout(remeasure, 80); });

  /* ---------- photo slots (more real photos later) ----------
     Put files in assets/ and list them here; a gallery row renders under the
     About portrait. Empty by default. */
  var SLOTS = [];
  var host = document.querySelector('[data-slots]');
  if (host && SLOTS.length) {
    SLOTS.forEach(function (src) {
      var fig = document.createElement('figure');
      fig.className = 'slot';
      fig.innerHTML = '<img src="assets/' + src + '" alt="" loading="lazy" decoding="async" width="480" height="600">';
      host.appendChild(fig);
    });
  }
})();
