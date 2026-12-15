(() => {
  const root = document.documentElement;
  // Set here, not inline, so a script that fails to load leaves every block visible.
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hasIO = 'IntersectionObserver' in window;
  const last = (entries) => entries[entries.length - 1];

  // The hero loop: runs only on screen, pauses while the pointer is over the stations,
  // has a visible Play/Pause control, and holds still under reduced motion until Play is pressed.
  document.querySelectorAll('[data-loop]').forEach((el) => {
    const btn = el.querySelector('[data-loop-toggle]');
    const zone = el.querySelector('.loop__stations') || el;
    const s = { seen: !hasIO, hover: false, held: reduce.matches };
    const sync = () => {
      const run = s.seen && !s.hover && !s.held;
      el.classList.toggle('is-running', run);
      if (btn) {
        btn.textContent = s.held ? 'Play' : 'Pause';
        btn.setAttribute('aria-label', s.held ? 'Play the diagram animation' : 'Pause the diagram animation');
      }
    };
    btn?.addEventListener('click', () => { s.held = !s.held; sync(); });
    zone.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { s.hover = true; sync(); } });
    zone.addEventListener('pointerleave', () => { s.hover = false; sync(); });
    reduce.addEventListener?.('change', (e) => { s.held = e.matches; sync(); });
    if (hasIO) new IntersectionObserver((entries) => { s.seen = last(entries).isIntersecting; sync(); }).observe(el);
    sync();
  });

  // The one reveal: once, as each block enters.
  const reveals = document.querySelectorAll('[data-reveal]');
  if (hasIO && !reduce.matches) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  // The research chapter. Browsers with CSS scroll timelines scrub it in CSS; the rest
  // (Safari before 26, for one) get the same states here, from the scroll position.
  const chapter = document.querySelector('.chapter__track');
  if (chapter && !(window.CSS && CSS.supports('animation-timeline: view()'))) {
    root.classList.add('chapter-js');
    const pinned = matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 64rem) and (min-height: 37.5rem)');
    const steps = [...chapter.querySelectorAll('.chapter__step')];
    const counts = [...chapter.querySelectorAll('.chapter__count span')];
    const lightAt = [0, 0.2, 0.44, 0.68]; // the same points as the CSS animation ranges
    let queued = false;
    const update = () => {
      queued = false;
      if (!pinned.matches) return;
      const r = chapter.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      steps.forEach((s, i) => s.classList.toggle('is-lit', p >= lightAt[i]));
      const on = p < 0.44 ? 0 : p < 0.68 ? 1 : 2;
      counts.forEach((c, i) => c.classList.toggle('is-on', i === on));
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    pinned.addEventListener?.('change', queue);
    update();
  }

  // Wayfinding: the bar marks which project is on screen.
  const navLinks = [...document.querySelectorAll('.bar__links a[href^="#"]')];
  const bySection = new Map(navLinks.map((a) => [document.querySelector(a.hash), a]).filter(([s]) => s));
  if (hasIO && bySection.size) {
    const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
      const link = bySection.get(e.target);
      if (e.isIntersecting) {
        navLinks.forEach((a) => a.removeAttribute('aria-current'));
        link.setAttribute('aria-current', 'location');
      } else if (link.getAttribute('aria-current')) {
        link.removeAttribute('aria-current');
      }
    }), { rootMargin: '-45% 0px -54% 0px' });
    bySection.forEach((_, section) => spy.observe(section));
  }

  // The launch bar: its Email action turns red once the hero has scrolled away.
  const hero = document.querySelector('[data-hero]');
  if (hero && hasIO) {
    new IntersectionObserver((entries) => {
      const e = last(entries);
      root.classList.toggle('is-past-hero', !e.isIntersecting && e.boundingClientRect.top < 0);
    }, { rootMargin: '-64px 0px 0px 0px' }).observe(hero);
  }
})();
