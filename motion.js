/* د/ عادل جرجس رسمي — motion layer
   GSAP + ScrollTrigger + three.js. Everything degrades to a static page. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);
  var G = window.gsap;

  if (hasGSAP) G.registerPlugin(window.ScrollTrigger);

  /* =========================================================
     1. HERO — word-split headline, mask reveal, staged entry
     ========================================================= */
  var heroLines = Array.prototype.slice.call(document.querySelectorAll('.hero__title .line__in'));
  var heroUp = Array.prototype.slice.call(document.querySelectorAll('.hero .up'));
  var heroArt = document.querySelector('.hero__art');

  function splitWords(el) {
    var words = (el.textContent || '').trim().split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    return Array.prototype.slice.call(el.querySelectorAll('.w'));
  }

  function buildHero() {
    var words = [];
    heroLines.forEach(function (el) {
      el.style.animation = 'none';
      el.style.transform = 'none';
      words = words.concat(splitWords(el));
    });
    return words;
  }

  if (hasGSAP && !reduce) {
    root.classList.add('has-motion');
    heroUp.forEach(function (el) { el.style.animation = 'none'; });

    var words = buildHero();
    G.set(words, { yPercent: 118, opacity: 0 });
    G.set(heroUp, { y: 18, opacity: 0 });
    if (heroArt) G.set(heroArt, { clipPath: 'inset(0% 0% 100% 0%)', scale: 1.06, transformOrigin: '50% 100%' });

    var tl = G.timeline({ defaults: { ease: 'power3.out' } });
    tl.to(heroUp[0] || {}, { y: 0, opacity: 1, duration: .7 }, 0)
      .to(words, { yPercent: 0, opacity: 1, duration: 1.05, stagger: .07 }, .1)
      .to(heroUp.slice(1), { y: 0, opacity: 1, duration: .8, stagger: .09 }, .35)
      .to(heroArt, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.5, ease: 'expo.out' }, .15);

    /* hero parallax on scroll */
    if (heroArt) {
      G.to(heroArt, {
        yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }
  } else if (hasGSAP && reduce) {
    if (heroArt) G.set(heroArt, { clipPath: 'none' });
  }

  /* re-split after a language switch (main.js rewrites the text nodes) */
  document.addEventListener('langchange', function () {
    if (!hasGSAP) return;
    heroLines.forEach(function (el) { el.style.animation = 'none'; });
    var w = [];
    heroLines.forEach(function (el) { w = w.concat(splitWords(el)); });
    if (!reduce) G.set(w, { yPercent: 0, opacity: 1 });
    setTimeout(function () { window.ScrollTrigger && window.ScrollTrigger.refresh(); }, 160);
  });

  if (!hasGSAP) return;

  /* =========================================================
     2. KIDNEY — procedural three.js organ + projected hotspots
     ========================================================= */
  (function kidney() {
    var stage = document.querySelector('[data-kidney]');
    var canvas = document.querySelector('[data-kidney-canvas]');
    var spotsHost = document.querySelector('[data-spots]');
    if (!stage || !canvas || !spotsHost) return;

    var spots = Array.prototype.slice.call(spotsHost.querySelectorAll('.spot'));
    var anchors = [
      new THREE.Vector3(0.34, 0.66, 0.40),
      new THREE.Vector3(0.14, -0.78, 0.40),
      new THREE.Vector3(-0.46, -0.62, 0.30),
      new THREE.Vector3(-0.30, 0.64, 0.42)
    ];

    var renderer, scene, camera, group, mesh, anchorsObj = [], raf = null, running = false, idle = 0, progress = 0;
    var isMobile = window.matchMedia('(max-width: 899px)').matches;

    function kidneyGeometry() {
      var geo = new THREE.SphereGeometry(1, 34, 26);
      var pos = geo.attributes.position;
      var v = new THREE.Vector3();
      for (var i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        var px = v.x * 0.84, py = v.y * 1.16, pz = v.z * 0.64;
        /* hilum: a soft concave dent on the +x side */
        var dent = Math.exp(-Math.pow(py / 0.52, 2)) * Math.max(0, px) * 0.95;
        px -= dent;
        /* taper the poles */
        var t = 1 - 0.20 * Math.pow(Math.min(1, Math.abs(py) / 1.16), 3);
        px *= t; pz *= t;
        /* organic ripple */
        var n = 0.014 * Math.sin(px * 8.5 + py * 6.2) * Math.cos(pz * 7.4 + py * 4.6);
        var len = Math.sqrt(px * px + py * py + pz * pz) || 1;
        px += n * px / len; py += n * py / len; pz += n * pz / len;
        pos.setXYZ(i, px, py, pz);
      }
      geo.computeVertexNormals();
      return geo;
    }

    function init() {
      if (renderer) return;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      } catch (e) {
        stage.classList.add('no3d');
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 0, 4.15);

      group = new THREE.Group();
      scene.add(group);

      var mat = new THREE.MeshStandardMaterial({ color: 0x93392e, roughness: 0.55, metalness: 0.10, flatShading: true });
      mesh = new THREE.Mesh(kidneyGeometry(), mat);
      group.add(mesh);
      group.scale.setScalar(isMobile ? 0.72 : 0.74);

      /* ureter */
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.30, -0.42, 0.10),
        new THREE.Vector3(0.22, -0.95, 0.06),
        new THREE.Vector3(0.05, -1.30, 0.02),
        new THREE.Vector3(-0.02, -1.62, 0.00)
      ]);
      var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.055, 16, false),
        new THREE.MeshStandardMaterial({ color: 0xa9574a, roughness: 0.7, metalness: 0.04 }));
      group.add(tube);

      scene.add(new THREE.AmbientLight(0x24405c, 1.5));
      var key = new THREE.DirectionalLight(0xfff0d2, 2.1); key.position.set(2.4, 3.2, 3.6); scene.add(key);
      var rim = new THREE.DirectionalLight(0xffc42e, 2.3); rim.position.set(-3.2, -0.8, -2.2); scene.add(rim);
      var rim2 = new THREE.DirectionalLight(0x4a86d8, 2.0); rim2.position.set(3.0, -1.6, -1.8); scene.add(rim2);
      var fill = new THREE.PointLight(0x2f6fb8, 18, 14); fill.position.set(-2.6, 1.8, 2.6); scene.add(fill);

      anchorsObj = anchors.map(function (p) {
        var o = new THREE.Object3D();
        o.position.copy(p);
        group.add(o);
        return o;
      });

      resize();
      render();
      window.addEventListener('resize', resize);
    }

    function resize() {
      if (!renderer) return;
      var r = canvas.getBoundingClientRect();
      var w = Math.max(1, r.width), h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      project();
    }

    function project() {
      if (!renderer) return;
      var c = canvas.getBoundingClientRect();
      var s = spotsHost.getBoundingClientRect();
      var v = new THREE.Vector3();
      anchorsObj.forEach(function (o, i) {
        o.getWorldPosition(v);
        v.project(camera);
        var x = (v.x * 0.5 + 0.5) * c.width + (c.left - s.left);
        var y = (-v.y * 0.5 + 0.5) * c.height + (c.top - s.top);
        if (spots[i]) {
          spots[i].style.left = x.toFixed(1) + 'px';
          spots[i].style.top = y.toFixed(1) + 'px';
        }
      });
    }

    function render() {
      if (!renderer) return;
      var rot = progress;
      group.rotation.y = -0.35 + rot * Math.PI * 1.45 + (reduce ? 0 : Math.sin(idle) * 0.02);
      group.rotation.x = -0.10 + rot * 0.22;
      group.rotation.z = 0.06 * Math.sin(rot * Math.PI);
      group.position.y = isMobile ? -0.10 : 0.12;
      group.position.x = isMobile ? 0 : -0.80;
      renderer.render(scene, camera);
      project();
    }

    function loop() {
      idle += 0.006;
      render();
      raf = requestAnimationFrame(loop);
    }

    function start() {
      init();
      if (!renderer || running || reduce) return;
      running = true;
      loop();
    }
    function stop() {
      running = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }
    function dispose() {
      stop();
      if (!renderer) return;
      mesh.geometry.dispose(); mesh.material.dispose();
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      renderer.dispose();
      renderer = null; scene = null; camera = null; group = null; mesh = null; anchorsObj = [];
      window.removeEventListener('resize', resize);
    }

    /* hotspots follow the scroll progress through the stage */
    var ST = window.ScrollTrigger;
    ST.create({
      trigger: stage,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: function (self) {
        progress = self.progress;
        var n = spots.length;
        spots.forEach(function (sp, i) {
          var from = 0.06 + i * (0.62 / n);
          if (self.progress > from) sp.classList.add('is-on');
          else sp.classList.remove('is-on');
        });
        if (reduce && renderer) render();
      }
    });

    /* run the loop only while the stage is on screen */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) start(); else stop();
        });
      }, { rootMargin: '150px' });
      io.observe(stage);
    } else {
      start();
    }

    /* tap support for the hotspot cards */
    spots.forEach(function (sp) {
      sp.addEventListener('click', function (e) {
        if (!sp.classList.contains('is-open') && !fine) {
          e.preventDefault();
          spots.forEach(function (o) { o.classList.remove('is-open'); });
          sp.classList.add('is-open');
        }
      });
    });

    /* first paint (also the reduced-motion static frame) */
    if (reduce) { init(); render(); spots.forEach(function (sp) { sp.classList.add('is-on'); }); }
    window.addEventListener('resize', function () { if (renderer) { resize(); } });
  })();

  /* =========================================================
     3. JOURNEY — pinned horizontal sequence (vertical on phones)
     ========================================================= */
  (function journey() {
    var pin = document.querySelector('[data-journey]');
    var track = document.querySelector('[data-track]');
    var viewport = document.querySelector('.journey__viewport');
    var dots = Array.prototype.slice.call(document.querySelectorAll('.journey__dots i'));
    var panels = Array.prototype.slice.call(track.querySelectorAll('.jpanel'));
    if (!pin || !track || !viewport) return;

    var mm = G.matchMedia();
    mm.add('(min-width: 900px)', function () {
      var dist = function () { return Math.max(0, track.scrollWidth - viewport.clientWidth); };
      var tween = G.to(track, {
        x: function () { return (document.documentElement.getAttribute('dir') === 'ltr' ? -1 : 1) * dist(); },
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: 'top top',
          end: function () { return '+=' + (dist() + window.innerHeight * 0.5); },
          pin: true,
          scrub: 0.5,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: function (self) {
            var idx = Math.min(dots.length - 1, Math.round(self.progress * (dots.length - 1)));
            dots.forEach(function (d, i) { d.classList.toggle('on', i === idx); });
            panels.forEach(function (q, i) { q.classList.toggle('is-active', i === idx); });
          }
        }
      });
      return function () { tween.scrollTrigger && tween.scrollTrigger.kill(); tween.kill(); G.set(track, { x: 0 }); };
    });

    if (reduce) { dots.forEach(function (d) { d.classList.add('on'); }); }
  })();

  /* =========================================================
     4. DETAILS — cursor light, magnetic buttons, book pill, parallax
     ========================================================= */
  (function details() {
    /* cursor-follow light */
    var light = document.querySelector('.cursorlight');
    if (light && fine && !reduce) {
      var lx = G.quickTo(light, 'x', { duration: 0.55, ease: 'power3' });
      var ly = G.quickTo(light, 'y', { duration: 0.55, ease: 'power3' });
      window.addEventListener('pointermove', function (e) {
        light.classList.add('on');
        lx(e.clientX); ly(e.clientY);
      }, { passive: true });
      document.addEventListener('pointerleave', function () { light.classList.remove('on'); });
    }

    /* magnetic buttons */
    if (fine && !reduce) {
      Array.prototype.forEach.call(document.querySelectorAll('.btn, .bookpill'), function (el) {
        el.classList.add('mag');
        var qx = G.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
        var qy = G.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          qx((e.clientX - (r.left + r.width / 2)) * 0.18);
          qy((e.clientY - (r.top + r.height / 2)) * 0.28);
        });
        el.addEventListener('pointerleave', function () { qx(0); qy(0); });
      });
    }

    /* sticky book pill: appears after the hero, pulses once */
    var pill = document.getElementById('bookpill');
    if (pill) {
      window.ScrollTrigger.create({
        trigger: '.hero',
        start: 'bottom 70%',
        onEnter: function () {
          pill.classList.add('on');
          if (!reduce) {
            pill.classList.add('pulse');
            setTimeout(function () { pill.classList.remove('pulse'); }, 3400);
          }
        },
        onLeaveBack: function () { pill.classList.remove('on'); }
      });
    }

    /* CTA band image parallax */
    var band = document.querySelector('.cta__bg img');
    if (band && !reduce) {
      G.set(band, { scaleX: -1 });
      G.fromTo(band, { yPercent: -7 }, {
        yPercent: 7, ease: 'none',
        scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    /* about + education images drift at their own speed */
    if (!reduce) {
      [['.about__fig--scene', 7], ['.edu__fig', 5]].forEach(function (pair) {
        var el = document.querySelector(pair[0] + ' img');
        if (!el) return;
        G.fromTo(el, { yPercent: -pair[1] * 0.4 }, {
          yPercent: pair[1] * 0.4, ease: 'none',
          scrollTrigger: { trigger: pair[0], start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
    }
  })();
})();

  /* =========================================================
     5. PATIENT RAIL — drag, progress
     ========================================================= */
  (function rail() {
    var el = document.querySelector('[data-rail]');
    if (!el) return;
    var bar = document.querySelector('[data-railbar]');
    var rtl = document.documentElement.getAttribute('dir') !== 'ltr';

    function upd() {
      var max = el.scrollWidth - el.clientWidth;
      var p = max > 0 ? Math.min(1, Math.abs(el.scrollLeft) / max) : 0;
      if (bar) bar.style.width = (18 + 82 * p) + '%';
    }
    if (rtl && el.scrollLeft !== 0) el.scrollLeft = 0;
    el.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();

    var down = false, sx = 0, sl = 0;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      down = true; sx = e.clientX; sl = el.scrollLeft;
      el.classList.add('is-drag');
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      el.scrollLeft = sl + (rtl ? dx : -dx);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
      el.addEventListener(t, function () { down = false; el.classList.remove('is-drag'); });
    });
    el.addEventListener('keydown', function (e) {
      var step = Math.min(420, el.clientWidth * 0.8);
      if (e.key === 'ArrowLeft') { el.scrollLeft += rtl ? step : -step; e.preventDefault(); }
      if (e.key === 'ArrowRight') { el.scrollLeft += rtl ? -step : step; e.preventDefault(); }
    });
  })();
