document.documentElement.classList.add('js');
// Keri Design skeleton interactions
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nav glass on scroll
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu
const menuBtn = document.querySelector('.nav-menu');
const menu = document.getElementById('mobile-menu');
menuBtn.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') === 'true';
  menuBtn.setAttribute('aria-expanded', String(!open));
  menuBtn.textContent = open ? 'Menu' : 'Close';
  menu.hidden = open;
});
menu.addEventListener('click', e => { if (e.target.tagName === 'A') menuBtn.click(); });

// Hero reveal
requestAnimationFrame(() => {
  document.querySelectorAll('.reveal').forEach((el, i) => {
    setTimeout(() => el.classList.add('in'), reduce ? 0 : 120 + i * 110);
  });
});

// Typed serif word
const typed = document.querySelector('.typed');
if (typed && !reduce) {
  const words = typed.dataset.words.split(',');
  let w = 0, c = words[0].length, del = true;
  const tick = () => {
    const word = words[w];
    if (del) { c--; if (c === 0) { del = false; w = (w + 1) % words.length; } }
    else { c++; if (c === words[w].length) { del = true; typed.textContent = words[w]; return setTimeout(tick, 1800); } }
    typed.textContent = words[del ? w : w].slice(0, c) || '​';
    setTimeout(tick, del ? 45 : 85);
  };
  setTimeout(tick, 2200);
}

// Method grid: tiles light up like a signal
const grid = document.getElementById('methodGrid');
if (grid) {
  const n = 900;
  grid.innerHTML = '<i></i>'.repeat(n);
  const tiles = grid.children;
  if (!reduce) {
    setInterval(() => {
      for (let k = 0; k < 14; k++) {
        const t = tiles[(Math.random() * n) | 0];
        t.className = Math.random() < 0.08 ? 'hot' : 'on';
        setTimeout(() => (t.className = ''), 1600 + Math.random() * 2000);
      }
    }, 260);
  }
}

// Services: pinned tabs switch with scroll; only the visible tile runs its loops
const svcTrack = document.querySelector('.svc-track');
const svcItems = [...document.querySelectorAll('.svc-item')];
const svcTiles = [...document.querySelectorAll('.svc-tile')];
let svcIdx = 0;
const setSvc = (i, p) => {
  if (i !== svcIdx) {
    svcItems.forEach((el, k) => { el.classList.toggle('on', k === i); el.querySelector('.svc-btn').setAttribute('aria-selected', k === i); });
    svcTiles.forEach((el, k) => el.classList.toggle('on', k === i));
    svcIdx = i;
  }
  svcItems[i].querySelector('.svc-bar i').style.setProperty('--p', p.toFixed(3));
};
const onSvcScroll = () => {
  if (!svcTrack) return;
  const r = svcTrack.getBoundingClientRect();
  const span = svcTrack.offsetHeight - innerHeight;
  const prog = Math.min(0.9999, Math.max(0, -r.top / span));
  const n = svcItems.length, f = prog * n, i = Math.floor(f);
  setSvc(i, f - i);
  const vis = r.top < innerHeight && r.bottom > 0;
  svcTiles.forEach((el, k) => el.classList.toggle('live', vis && k === i));
};
addEventListener('scroll', onSvcScroll, { passive: true });
addEventListener('resize', onSvcScroll);
onSvcScroll();
document.querySelectorAll('.svc-btn').forEach(btn => btn.addEventListener('click', () => {
  const span = svcTrack.offsetHeight - innerHeight, n = svcItems.length;
  const top = svcTrack.getBoundingClientRect().top + scrollY + span * ((+btn.dataset.i + 0.5) / n);
  scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
}));
const live = sel => { const t = document.querySelector(sel); return t && t.classList.contains('live') && !reduce; };

// Product: count up with the chart draw (5s cycle)
const num = document.querySelector('.app-num');
if (num) {
  const to = +num.dataset.to;
  const run = () => {
    if (!live('.s-product')) return;
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / 2600), e = 1 - Math.pow(1 - p, 3);
      num.textContent = '$' + Math.round(to * (0.6 + 0.4 * e)).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  run(); setInterval(run, 5000);
}

// Social: a new post lands every 2.2s, followers tick up
const feed = document.querySelectorAll('.feed i');
if (feed.length) {
  const looks = [['t-white','NEW'],['t-dots',''],['t-dark',''],['',''],['t-grey','K'],['t-dots',''],['t-dark',''],['t-dots',''],['t-white','02'],['t-grey','03'],['t-white','K']];
  let off = 0, fol = 12400;
  const paint = fresh => feed.forEach((el, i) => {
    const [cls, txt] = looks[(i - off + looks.length * 10) % looks.length];
    el.className = cls + (fresh && i === 0 ? ' fresh' : ''); el.textContent = txt;
  });
  const fEl = document.querySelector('.followers');
  paint(false);
  setInterval(() => {
    if (!live('.s-social')) return;
    off++; paint(true);
    fol += 37 + ((Math.random() * 40) | 0);
    fEl.textContent = (fol / 1000).toFixed(1) + 'k';
  }, 2200);
}

// Branding: specimen cycles glyphs
const glyph = document.querySelector('.glyph');
if (glyph) {
  const gl = ['Aa', 'Kk', 'Rr', 'Ee', 'Ii'];
  let g = 0;
  setInterval(() => { if (live('.s-brand')) glyph.textContent = gl[++g % gl.length]; }, 1400);
}

// Case cards: 3D tilt toward the pointer, layers drift with scroll, assemble on entry
const stages = [...document.querySelectorAll('[data-stage]')];
if (stages.length) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.25 });
  stages.forEach(s => io.observe(s));
  if (!reduce) {
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine) stages.forEach(s => {
      s.addEventListener('pointermove', e => {
        const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        s.classList.add('hot');
        s.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg'); s.style.setProperty('--mx', x.toFixed(3));
        s.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
      });
      s.addEventListener('pointerleave', () => { s.classList.remove('hot'); s.style.setProperty('--ry', '0deg'); s.style.setProperty('--rx', '0deg'); s.style.setProperty('--mx', 0); });
    });
    let raf = 0;
    const par = () => { raf = 0; stages.forEach(s => {
      const r = s.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = ((r.top + r.height / 2) - innerHeight / 2) / innerHeight; // -1..1 around centre
      s.style.setProperty('--sp', Math.max(-1, Math.min(1, p)).toFixed(3));
    }); };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(par); }, { passive: true });
    par();
  }
}

// Laptop stages: lid shares the base's viewpoint; layers fly out of the screen centre
const setFly = () => document.querySelectorAll('.stage-lap').forEach(flyStage => {
  const sr = flyStage.getBoundingClientRect();
  const lap = flyStage.querySelector('.laptop');
  lap.style.perspective = (lap.offsetHeight * 7.6).toFixed(0) + 'px'; // matches the drawn base: front edge 1.15x, depth 0.14 lid heights
  const cx = sr.left + lap.offsetLeft + lap.offsetWidth / 2, cy = sr.top + lap.offsetTop + lap.offsetHeight * .45;
  flyStage.querySelectorAll('.fly').forEach(el => {
    const ex = sr.left + el.offsetLeft + el.offsetWidth / 2, ey = sr.top + el.offsetTop + el.offsetHeight / 2;
    el.style.setProperty('--fx', (cx - ex).toFixed(0) + 'px');
    el.style.setProperty('--fy', (cy - ey).toFixed(0) + 'px');
  });
});
setFly(); addEventListener('resize', setFly);
