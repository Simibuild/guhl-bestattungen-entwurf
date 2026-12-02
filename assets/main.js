/* Guhl Bestattungen, Webseitenentwurf: Scroll-Animationen */
(() => {
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (v, a, b) => clamp((v - a) / (b - a));

  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const libsOk = !!(window.gsap && window.ScrollTrigger && window.Lenis);
  if (prefersReduced || !libsOk || /[?&]static\b/.test(location.search)) html.classList.add('reduced');
  const animated = !html.classList.contains('reduced');

  /* ---------- Header, Menü, Anrufknopf ---------- */
  const header = $('.site-header');
  const fab = $('.call-fab');
  const scene = $('#scene');
  const onScroll = () => {
    header.classList.toggle('is-solid', scrollY > 40);
    const sceneBottom = scene ? scene.getBoundingClientRect().bottom : 0;
    const tall = !!scene && scene.offsetHeight > innerHeight * 1.5;
    fab.classList.toggle('is-on', tall ? sceneBottom <= innerHeight + 40 : scrollY > innerHeight * 0.6);
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('load', onScroll);
  addEventListener('resize', onScroll);
  onScroll();

  const burger = $('.burger');
  let lenis = null;
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));

  /* ---------- Anker-Links ---------- */
  const goTo = (el) => {
    if (lenis) lenis.scrollTo(el, { offset: -(parseFloat(getComputedStyle(html).getPropertyValue('--hdr')) || 76) + 8, duration: 1.6 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    setMenu(false);
    if (id === '#top') { lenis ? lenis.scrollTo(0, { duration: 1.4 }) : scrollTo({ top: 0, behavior: 'smooth' }); }
    else goTo(t);
  }));

  /* ---------- Galerie: Pfeile und Ziehen ---------- */
  const gal = $('#gallery');
  if (gal) {
    $$('.arrow').forEach((b) => b.addEventListener('click', () => {
      const step = (gal.querySelector('.g-item')?.offsetWidth || 400) + 20;
      gal.scrollBy({ left: step * Number(b.dataset.dir), behavior: 'smooth' });
    }));
    let down = false, sx = 0, sl = 0, moved = false;
    gal.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = gal.scrollLeft; });
    addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; gal.classList.add('is-drag'); } gal.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; gal.classList.remove('is-drag'); });
  }

  /* ---------- Kontaktformular (Entwurf) ---------- */
  const form = $('#cform');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = $$('input[required]', form).filter((i) => i.type === 'checkbox' ? !i.checked : !i.value.trim());
    if (bad.length) { bad[0].focus(); return; }
    form.classList.add('is-sent');
  });

  /* Wörter für den Wort-für-Wort-Effekt vorbereiten (auch ohne Animation harmlos) */
  const wordSets = [];
  $$('[data-words]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    wordSets.push($$('.w', el));
  });

  if (!animated) return;

  /* ---------- Weiches Scrollen ---------- */
  gsap.registerPlugin(ScrollTrigger);
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* ---------- Hero-Szene: Bildfolge auf Canvas ---------- */
  const canvas = $('#frames');
  const ctx = canvas.getContext('2d');
  const N = 352; /* 24 Bilder pro Sekunde, ein durchgehender Film */
  const small = matchMedia('(max-width:768px)').matches;
  const dir = small ? 'assets/frames/m/' : 'assets/frames/d/';
  const frames = new Array(N).fill(null);
  const warmed = new Uint8Array(N);
  let loaded = 0;
  const loaderBar = $('.loader');
  const hintLabel = $('.hint span');
  let dirty = true;

  /* Erst grob über den ganzen Film, dann die Lücken füllen */
  const loadOrder = (() => {
    const seen = new Set(), out = [];
    const add = (i) => { if (i >= 0 && i < N && !seen.has(i)) { seen.add(i); out.push(i); } };
    add(0); add(N - 1);
    for (let i = 0; i < N; i += 24) add(i);
    for (let i = 0; i < N; i += 6) add(i);
    for (let i = 0; i < N; i += 2) add(i);
    for (let i = 0; i < N; i++) add(i);
    return out;
  })();
  loadOrder.forEach((i) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      frames[i] = im; loaded++; dirty = true;
      loaderBar.style.width = (loaded / N * 100) + '%';
      if (loaded < N) hintLabel.textContent = 'Scrollen · ' + Math.round(loaded / N * 100) + ' %';
      else { hintLabel.textContent = 'Scrollen'; setTimeout(() => (loaderBar.style.opacity = 0), 400); }
    };
    im.src = dir + String(i + 1).padStart(4, '0') + '.webp';
  });
  /* Bilder rund um die aktuelle Position werden im Hintergrund fertig entpackt (ImageBitmap),
     damit beim Scrollen kein Bild erst "live" dekodiert werden muss. Alles Weitere wird wieder freigegeben. */
  const bmp = new Array(N).fill(null);
  const pend = new Uint8Array(N);
  const canBmp = typeof createImageBitmap === 'function';
  const scratch = document.createElement('canvas');
  scratch.width = scratch.height = 4;
  const sctx = scratch.getContext('2d');
  const ensure = (j) => {
    if (!canBmp || bmp[j] || pend[j] || !frames[j]) return;
    pend[j] = 1;
    createImageBitmap(frames[j]).then((b) => {
      pend[j] = 0; bmp[j] = b;
      try { sctx.drawImage(b, 0, 0, 4, 4); } catch (e) { /* GPU-Upload vorziehen */ }
      dirty = true;
    }).catch(() => { pend[j] = 2; });
  };
  const manage = (c, dirn) => {
    const back = dirn >= 0 ? 24 : 64, ahead = dirn >= 0 ? 64 : 24;
    const lo = Math.max(0, c - back), hi = Math.min(N - 1, c + ahead);
    for (let d = 0; d <= 64; d++) { if (c + d <= hi) ensure(c + d); if (c - d >= lo) ensure(c - d); }
    for (let j = 0; j < N; j++) if (bmp[j] && (j < lo - 16 || j > hi + 16)) { bmp[j].close(); bmp[j] = null; }
  };
  const pick = (i) => {
    if (bmp[i]) return bmp[i];
    for (let d = 1; d <= 8; d++) { if (bmp[i + d]) return bmp[i + d]; if (bmp[i - d]) return bmp[i - d]; }
    return nearest(i);
  };
  const nearest = (i) => {
    if (frames[i]) return frames[i];
    for (let d = 1; d < N; d++) {
      if (frames[i - d]) return frames[i - d];
      if (frames[i + d]) return frames[i + d];
    }
    return null;
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = Math.max(2, Math.round(r.width * dpr));
    canvas.height = Math.max(2, Math.round(r.height * dpr));
    dirty = true;
  };
  addEventListener('resize', resize);
  resize();

  const drawImg = (img, alpha) => {
    if (!img) return;
    const cw = canvas.width, ch = canvas.height, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(cw / iw, ch / ih), w = iw * s, h = ih * s;
    const fx = cw < ch ? 0.62 : 0.5;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (cw - w) * fx, (ch - h) * 0.5, w, h);
  };
  let lastIdx = 0, dirn = 1;
  const paintFrame = (p) => {
    const f = p * (N - 1), i = Math.floor(f), t = f - i;
    if (i !== lastIdx) { dirn = i > lastIdx ? 1 : -1; lastIdx = i; }
    manage(i, dirn);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#14100d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawImg(pick(i), 1);
    /* Zwischenbild weich überblenden: bei 24 Bildern pro Sekunde praktisch unsichtbar, aber ruckelfrei */
    if (t > 0.03 && i + 1 < N) drawImg(pick(i + 1), t);
    ctx.globalAlpha = 1;
  };

  /* Text-Phasen: rev = Wort-für-Wort, vis = [ein von, ein bis, aus von, aus bis] */
  const stages = [
    { el: $('#s1'), words: wordSets[0], rev: [0.03, 0.2],   vis: [0.02, 0.06, 0.28, 0.33] },
    { el: $('#s2'), words: wordSets[1], rev: [0.36, 0.52],  vis: [0.34, 0.38, 0.63, 0.68] },
    { el: $('#s3'), words: wordSets[2], rev: [0.72, 0.8],   vis: [0.70, 0.74, 0.86, 0.9] },
    { el: $('#s4'), words: wordSets[3], rev: [0.9, 0.955],  vis: [0.88, 0.91, 9, 10], final: true }
  ];
  const finalExtras = $$('.final-extra');
  const hint = $('.hint');
  const skip = $('.skip-scene');

  let target = 0, cur = 0, last = -1;
  ScrollTrigger.create({
    trigger: scene, start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => { target = clamp(s.progress / 0.935); }
  });

  const paintUI = (p) => {
    stages.forEach((st) => {
      const a = ramp(p, st.vis[0], st.vis[1]) * (1 - ramp(p, st.vis[2], st.vis[3]));
      st.el.style.opacity = a;
      st.el.style.transform = `translateY(${(1 - ramp(p, st.vis[0], st.vis[1])) * 24 - ramp(p, st.vis[2], st.vis[3]) * 14}px)`;
      st.el.style.pointerEvents = a > 0.6 ? 'auto' : 'none';
      const n = st.words.length, wp = ramp(p, st.rev[0], st.rev[1]) * n;
      st.words.forEach((w, i) => { w.style.opacity = 0.14 + 0.86 * clamp(wp - i); });
    });
    const fx = ramp(p, 0.945, 0.99);
    finalExtras.forEach((el) => { el.style.opacity = fx; el.style.pointerEvents = fx > 0.6 ? 'auto' : 'none'; });
    hint.style.opacity = 1 - ramp(p, 0, 0.025);
    skip.style.opacity = ramp(p, 0.03, 0.06) * (1 - ramp(p, 0.88, 0.92));
    skip.style.pointerEvents = skip.style.opacity > 0.5 ? 'auto' : 'none';
  };

  /* Weiches Nachlaufen, unabhängig von der Bildrate des Geräts (Lenis glättet zusätzlich das Scrollen) */
  gsap.ticker.add((time, dt) => {
    const k = 1 - Math.exp(-(dt || 16) / 1000 * 14);
    cur += (target - cur) * k;
    if (Math.abs(target - cur) < 0.00005) cur = target;
    if (cur !== last || dirty) { paintFrame(cur); paintUI(cur); last = cur; dirty = false; }
  });

  /* ---------- Zeitleiste "Was jetzt zu tun ist" ---------- */
  const steps = $('.steps');
  if (steps) {
    $$('.step', steps).forEach((s) => ScrollTrigger.create({
      trigger: s, start: 'top 64%', end: 'bottom 64%',
      onToggle: (self) => s.classList.toggle('is-active', self.isActive)
    }));
    ScrollTrigger.create({
      trigger: steps, start: 'top 64%', end: 'bottom 64%', scrub: true,
      onUpdate: (self) => steps.style.setProperty('--p', self.progress)
    });
  }

  /* ---------- Allgemeine Einblendungen ---------- */
  $$('.reveal').forEach((el) => gsap.fromTo(el, { y: 30, autoAlpha: 0 }, {
    y: 0, autoAlpha: 1, duration: 1.15, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 90%', once: true }
  }));
  gsap.set('.card, .quote, .faq details, .g-item, .loc', { autoAlpha: 0 });
  ScrollTrigger.batch('.card, .quote, .faq details, .g-item, .loc', {
    start: 'top 92%', once: true,
    onEnter: (els) => gsap.fromTo(els, { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'power3.out', stagger: 0.11, overwrite: true })
  });

  /* Goldene Linien zeichnen sich */
  $$('.hline').forEach((l) => gsap.fromTo(l, { scaleX: 0 }, {
    scaleX: 1, duration: 1.3, ease: 'power3.out',
    scrollTrigger: { trigger: l, start: 'top 92%', once: true }
  }));

  /* Bilder: Vorhang öffnet sich, danach leichter Parallax */
  $$('.media').forEach((m) => {
    gsap.to(m, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power3.inOut',
      scrollTrigger: { trigger: m, start: 'top 86%', once: true }
    });
    const img = $('img', m);
    if (img && !m.classList.contains('portrait')) {
      gsap.fromTo(img, { yPercent: 4 }, {
        yPercent: -4, ease: 'none',
        scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
  });

  /* Die Seite wird mit dem Scrollen minimal wärmer, vom Dunkel zum Licht */
  gsap.to(document.body, {
    backgroundColor: '#1d1612', ease: 'none',
    scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: true }
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
