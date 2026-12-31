/* د/ عادل جرجس رسمي — interactions
   Vanilla, no dependencies. Everything degrades gracefully without JS. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- header + progress + mobile bar ---------- */
  var header = document.getElementById('siteHeader');
  var bar = document.querySelector('.scroll-progress span');
  var mobileBar = document.querySelector('.mobile-bar');
  var ticking = false;

  function onScroll() {
    var top = window.scrollY || window.pageYOffset;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('scrolled', top > 30);
    if (bar) bar.style.width = (h > 0 ? Math.min(100, (top / h) * 100) : 0) + '%';
    if (mobileBar) mobileBar.classList.toggle('show', top > 420);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  /* ---------- language toggle (AR default, EN optional) ---------- */
  var langBtn = document.getElementById('langBtn');
  var i18nEls = Array.prototype.slice.call(document.querySelectorAll('[data-en]'));
  var attrEls = Array.prototype.slice.call(document.querySelectorAll('[data-en-aria],[data-en-alt]'));

  i18nEls.forEach(function (el) { el.dataset.ar = el.innerHTML; });
  attrEls.forEach(function (el) {
    el.dataset.arAria = el.getAttribute('aria-label') || '';
    el.dataset.arAlt = el.getAttribute('alt') || '';
  });

  function setLang(lang) {
    var en = lang === 'en';
    root.setAttribute('lang', en ? 'en' : 'ar');
    root.setAttribute('dir', en ? 'ltr' : 'rtl');
    root.classList.toggle('lang-en', en);
    i18nEls.forEach(function (el) { el.innerHTML = en ? el.dataset.en : el.dataset.ar; });
    attrEls.forEach(function (el) {
      if (el.hasAttribute('data-en-aria')) el.setAttribute('aria-label', en ? el.dataset.enAria : el.dataset.arAria);
      if (el.hasAttribute('data-en-alt')) el.setAttribute('alt', en ? el.dataset.enAlt : el.dataset.arAlt);
    });
    if (langBtn) {
      langBtn.setAttribute('aria-pressed', String(en));
      langBtn.setAttribute('aria-label', en ? 'Switch to Arabic' : 'Switch to English');
    }
    try { localStorage.setItem('agr-lang', lang); } catch (err) {}
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
  }

  if (langBtn) {
    langBtn.addEventListener('click', function () {
      setLang(root.getAttribute('lang') === 'en' ? 'ar' : 'en');
    });
  }
  var stored = null;
  try { stored = localStorage.getItem('agr-lang'); } catch (err) {}
  if (stored === 'en') setLang('en');

  /* ---------- reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          ro.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- active nav link ---------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        navLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { so.observe(s); });
  }

  /* ---------- hero depth: parallax + pointer tilt ---------- */
  var stage = document.getElementById('photoStage');
  var hero = document.querySelector('.hero');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (stage && !reduce) {
    var floats = stage.querySelectorAll('[data-depth]');

    if (fine) {
      var raf = null, tx = 0, ty = 0;
      var apply = function () {
        stage.style.transform = 'rotateX(' + (-ty * 4).toFixed(2) + 'deg) rotateY(' + (tx * 5).toFixed(2) + 'deg)';
        floats.forEach(function (f) {
          var d = parseFloat(f.dataset.depth || '1');
          f.style.transform = 'translate3d(' + (tx * 14 * d).toFixed(1) + 'px,' + (ty * 12 * d).toFixed(1) + 'px,0)';
        });
        raf = null;
      };
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
        if (!raf) raf = window.requestAnimationFrame(apply);
      }, { passive: true });
      hero.addEventListener('pointerleave', function () {
        tx = 0; ty = 0;
        if (!raf) raf = window.requestAnimationFrame(apply);
      });
    }

    var heroCopy = document.querySelector('.hero-copy');
    var stageY = 0;
    window.addEventListener('scroll', function () {
      if (window.scrollY < window.innerHeight * 1.2) {
        stageY = window.scrollY;
        window.requestAnimationFrame(function () {
          var img = stage.querySelector('img');
          if (img) img.style.transform = 'translate3d(0,' + (stageY * 0.06).toFixed(1) + 'px,0) scale(1.02)';
          if (heroCopy) heroCopy.style.transform = 'translate3d(0,' + (stageY * 0.05).toFixed(1) + 'px,0)';
        });
      }
    }, { passive: true });
  }

  /* ---------- accordions ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.acc'), function (acc) {
    var head = acc.querySelector('.acc-head');
    var body = acc.querySelector('.acc-body');
    if (!head || !body) return;
    head.addEventListener('click', function () {
      var open = acc.classList.contains('open');
      Array.prototype.forEach.call(document.querySelectorAll('.acc.open'), function (other) {
        other.classList.remove('open');
        other.querySelector('.acc-head').setAttribute('aria-expanded', 'false');
        other.querySelector('.acc-body').style.maxHeight = '0px';
      });
      if (!open) {
        acc.classList.add('open');
        head.setAttribute('aria-expanded', 'true');
        body.style.maxHeight = body.scrollHeight + 40 + 'px';
      }
    });
  });
  function remeasure() {
    var open = document.querySelector('.acc.open .acc-body');
    if (open) open.style.maxHeight = open.scrollHeight + 40 + 'px';
  }
  window.addEventListener('resize', remeasure);
  document.addEventListener('langchange', function () { window.setTimeout(remeasure, 60); });

  /* ---------- photo slots: ready for the real photos that are coming ----------
     Drop files in assets/ and set SLOTS to the file names; the gallery row in
     the About section then renders itself. Empty by default. */
  var SLOTS = [];
  var slotHost = document.querySelector('[data-slots]');
  if (slotHost && SLOTS.length) {
    slotHost.classList.add('filled');
    SLOTS.forEach(function (src, i) {
      var fig = document.createElement('figure');
      fig.className = 'slot';
      fig.innerHTML = '<img src="assets/' + src + '" alt="" loading="lazy" decoding="async" width="480" height="600">';
      slotHost.appendChild(fig);
    });
  }
})();
