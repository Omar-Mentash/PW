(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Theme
  const themeBtn = $('#theme-toggle');
  function paintTheme() {
    const dark = root.dataset.theme === 'dark';
    themeBtn.innerHTML = `<i class="fas fa-${dark ? 'sun' : 'moon'}"></i>`;
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => { root.dataset.theme = next; localStorage.setItem('theme', next); paintTheme(); };
    themeBtn.classList.add('swap'); setTimeout(() => themeBtn.classList.remove('swap'), 700);
    if (reduce) return apply();
    if (!document.startViewTransition) {
      root.classList.add('theme-anim'); apply();
      return setTimeout(() => root.classList.remove('theme-anim'), 650);
    }
    // Circular reveal that grows from the toggle button
    const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('vt');
    const t = document.startViewTransition(apply);
    t.ready.then(() => root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
      { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
    ));
    t.finished.finally(() => root.classList.remove('vt'));
  });
  paintTheme();

  // Mobile menu
  const menu = $('#menu'), burger = $('#hamburger');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.innerHTML = `<i class="fas fa-${open ? 'xmark' : 'bars'}"></i>`;
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  // Active nav link
  const links = $$('#menu a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(l => l.classList.toggle('active', l.hash === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section').forEach(s => spy.observe(s));

  // Skill bars fill when visible
  const bars = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.style.width = e.target.dataset.w + '%'; bars.unobserve(e.target); }
  }), { threshold: .5 });
  $$('.fill').forEach(f => bars.observe(f));

  // Typing tagline
  const tag = $('#tagline');
  const words = ['Networking Engineer', 'Web Developer', 'Designer', 'Video Editor'];
  if (reduce) { tag.textContent = words.join(' | '); tag.classList.add('done'); }
  else {
    let w = 0, c = 0, del = false;
    (function tick() {
      const word = words[w];
      tag.textContent = word.slice(0, c);
      if (!del && c === word.length) { del = true; return setTimeout(tick, 1400); }
      if (del && c === 0) { del = false; w = (w + 1) % words.length; }
      c += del ? -1 : 1;
      setTimeout(tick, del ? 40 : 85);
    })();
  }

  // Scroll progress + back to top
  const bar = $('#scroll-progress'), top = $('#back-to-top');
  addEventListener('scroll', () => {
    const max = root.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
    top.classList.toggle('show', scrollY > 400);
  }, { passive: true });
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  // Quotes carousel
  const quotes = $$('.quote'), dotsBox = $('.dots');
  let q = 0, timer;
  const dots = quotes.map((_, i) => {
    const b = document.createElement('button');
    b.className = 'dot'; b.setAttribute('aria-label', `Show quote ${i + 1}`);
    b.addEventListener('click', () => { show(i); play(); });
    dotsBox.appendChild(b); return b;
  });
  function show(i) {
    q = i;
    quotes.forEach((el, n) => el.classList.toggle('active', n === i));
    dots.forEach((d, n) => d.classList.toggle('active', n === i));
  }
  const play = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => show((q + 1) % quotes.length), 6000); };
  $('.carousel').addEventListener('mouseenter', () => clearInterval(timer));
  $('.carousel').addEventListener('mouseleave', play);
  show(0); play();

  // Image modal
  const modal = $('#image-modal'), mImg = $('#modal-image');
  let opener;
  function openModal(img, btn) {
    opener = btn; mImg.src = img.src; mImg.alt = img.alt;
    modal.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => modal.classList.add('open'));
    $('.close-modal').focus();
  }
  function closeModal() {
    modal.classList.remove('open');
    setTimeout(() => { modal.hidden = true; document.body.style.overflow = ''; opener && opener.focus(); }, 200);
  }
  $$('.thumb').forEach(b => b.addEventListener('click', () => openModal($('img', b), b)));
  $('.close-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  // Hero glow follows the pointer; nav gets a backdrop after scrolling
  const hero = $('.hero');
  if (!reduce) hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    root.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    root.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
  const navEl = $('.nav');
  addEventListener('scroll', () => navEl.classList.toggle('stuck', scrollY > 20), { passive: true });

  // Scroll reveal for headings, cards and projects
  const rvs = $$('main h2, .card, .project, .interest, .quote blockquote').filter(el => !el.classList.contains('rv'));
  rvs.forEach((el, i) => { el.classList.add('rv'); el.style.transitionDelay = (i % 3) * 80 + 'ms'; });
  const rev = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); }
  }), { threshold: .15 });
  $$('.rv').forEach(el => rev.observe(el));

  // Hero name: letters rise one by one
  const h1 = $('.hero h1');
  if (!reduce) {
    let n = 0;
    h1.innerHTML = h1.textContent.split(' ').map(w =>
      `<span class="w">${[...w].map(ch => `<span aria-hidden="true" style="--i:${n++}">${ch}</span>`).join('')}</span>`).join(' ');
  }

  // Cursor spotlight on cards, 3D tilt on project images (mouse only)
  if (matchMedia('(hover: hover)').matches && !reduce) {
    $$('.card, .interest').forEach(el => el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', (e.clientX - r.left) + 'px');
      el.style.setProperty('--y', (e.clientY - r.top) + 'px');
    }));
    $$('.thumb').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) scale(1.02)`;
      });
      el.addEventListener('pointerleave', () => el.style.transform = '');
    });
  }

  // Network canvas: drifting nodes, links, travelling packets, pointer acts as a node
  const cv = $('#net'), cx = cv.getContext('2d');
  let W, H, nodes = [], packets = [], mouse = null, running = true;
  const col = n => getComputedStyle(root).getPropertyValue(n).trim();
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2), r = hero.getBoundingClientRect();
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.min(70, Math.round(W * H / 16000));
    nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 }));
  }
  function frame() {
    if (!running) return;
    const a = col('--accent'), b = col('--accent2'), line = col('--ink');
    cx.clearRect(0, 0, W, H);
    const pts = mouse ? [...nodes, mouse] : nodes, links = [];
    nodes.forEach(n => { if (!reduce) { n.x += n.vx; n.y += n.vy; } if (n.x < 0 || n.x > W) n.vx *= -1; if (n.y < 0 || n.y > H) n.vy *= -1; });
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      if (d < 150) { links.push([pts[i], pts[j]]); cx.globalAlpha = (1 - d / 150) * (pts[j] === mouse ? .6 : .22); cx.strokeStyle = pts[j] === mouse ? a : line; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[j].x, pts[j].y); cx.stroke(); }
    }
    cx.globalAlpha = .55; cx.fillStyle = line;
    nodes.forEach(n => { cx.beginPath(); cx.arc(n.x, n.y, 2, 0, 6.3); cx.fill(); });
    if (!reduce) {
      if (Math.random() < .08 && links.length && packets.length < 14) packets.push({ l: links[Math.random() * links.length | 0], t: 0, c: Math.random() < .5 ? a : b });
      packets = packets.filter(p => (p.t += .025) < 1);
      cx.globalAlpha = 1;
      packets.forEach(p => {
        const x = p.l[0].x + (p.l[1].x - p.l[0].x) * p.t, y = p.l[0].y + (p.l[1].y - p.l[0].y) * p.t;
        cx.shadowColor = p.c; cx.shadowBlur = 14; cx.fillStyle = p.c; cx.beginPath(); cx.arc(x, y, 3, 0, 6.3); cx.fill();
      });
      cx.shadowBlur = 0;
    }
    requestAnimationFrame(frame);
  }
  size(); frame();
  addEventListener('resize', size);
  hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
  hero.addEventListener('pointerleave', () => mouse = null);
  new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) frame(); }).observe(hero);

  // Live-looking ping readout
  const ms = $('#ms');
  if (!reduce) setInterval(() => ms.textContent = 9 + (Math.random() * 8 | 0), 1800);

  // Cursor ring and magnetic buttons (mouse only)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    const ring = document.createElement('div'); ring.className = 'cursor'; document.body.appendChild(ring);
    let rx = 0, ry = 0, tx = 0, ty = 0;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; ring.classList.add('on'); });
    document.addEventListener('pointerleave', () => ring.classList.remove('on'));
    (function move() { rx += (tx - rx) * .18; ry += (ty - ry) * .18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(move); })();
    document.addEventListener('pointerover', e => ring.classList.toggle('big', !!e.target.closest('a,button,.thumb')));
    $$('.btn').forEach(el => {
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
      el.addEventListener('pointerleave', () => el.style.transform = '');
    });
  }

  // Expandable course accordion
  $$('.acc-btn').forEach(btn => btn.addEventListener('click', () => {
    const item = btn.closest('.acc-item'), open = !item.classList.contains('open');
    item.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
  }));

  // Hero name lights up near the cursor
  const letters = $$('.hero h1 .w span');
  if (letters.length) {
    hero.addEventListener('pointermove', e => letters.forEach(l => {
      const r = l.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      l.style.setProperty('--p', Math.max(0, 1 - d / 240).toFixed(2));
    }));
    hero.addEventListener('pointerleave', () => letters.forEach(l => l.style.setProperty('--p', 0)));
  }

  // Side tracker: the packet hops from one section node to the next
  const rail = $('.rail'), nodesRail = $$('.rail a'), secs = nodesRail.map(a => $(a.hash));
  let shown = -1, railTick = false, hops = [];
  const centerY = k => nodesRail[k].offsetTop + nodesRail[k].offsetHeight / 2;
  const light = k => nodesRail.forEach((a, n) => { a.classList.toggle('on', n <= k); a.classList.toggle('cur', n === k); });
  function railGo(i) {
    hops.forEach(clearTimeout); hops = [];
    if (shown < 0 || reduce) { rail.style.setProperty('--dur', '0s'); rail.style.setProperty('--y', centerY(i) + 'px'); light(i); shown = i; return; }
    const steps = Math.abs(i - shown), dir = i > shown ? 1 : -1, dur = Math.max(.45, .3 * steps);
    rail.style.setProperty('--dur', dur + 's');
    rail.style.setProperty('--y', centerY(i) + 'px');
    for (let k = shown + dir, n = 1; ; k += dir, n++) {
      hops.push(setTimeout(() => light(k), n / steps * dur * 800));
      if (k === i) break;
    }
    shown = i;
  }
  function railUpdate() {
    railTick = false;
    const probe = innerHeight * .4;
    let i = 0;
    secs.forEach((el, k) => { if (el.getBoundingClientRect().top <= probe) i = k; });
    if (innerHeight + scrollY >= root.scrollHeight - 4) i = secs.length - 1;
    if (i !== shown) railGo(i);
  }
  addEventListener('scroll', () => { if (!railTick) { railTick = true; requestAnimationFrame(railUpdate); } }, { passive: true });
  addEventListener('resize', () => { shown = -1; railUpdate(); });
  railUpdate();

  // Mobile menu: close on Escape, outside tap, or when resizing to desktop
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('.nav')) setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 768) setMenu(false); });
})();
