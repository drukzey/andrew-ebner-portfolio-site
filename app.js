// Progressive enhancement only: every page reads and works with this file blocked. Motion rules: DESIGN.md.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => calmQ.matches;

  /* mobile menu */
  const tg = $('.nav-toggle'), nav = $('#nav');
  if (tg) {
    const set = o => { nav.classList.toggle('open', o); tg.setAttribute('aria-expanded', o); tg.textContent = o ? 'Close' : 'Menu'; };
    tg.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.addEventListener('click', e => e.target.closest('a') && set(false));
    addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); tg.focus(); } });
    document.addEventListener('pointerdown', e => { if (nav.classList.contains('open') && !nav.contains(e.target) && !tg.contains(e.target)) set(false); });
    nav.addEventListener('focusout', e => { if (nav.classList.contains('open') && !nav.contains(e.relatedTarget) && e.relatedTarget !== tg) set(false); });
  }

  /* workbench: the copy row's real height feeds the CSS that centres the desk (styles.css --copy-h; 330 px without JS) */
  const bench = $('.bench'), benchCopy = $('.bench-copy');
  if (bench && benchCopy) new ResizeObserver(() => bench.style.setProperty('--copy-h', benchCopy.offsetHeight + 'px')).observe(benchCopy);

  /* signature 2: one RPG pointer per menu, following hover, focus or the current item */
  const pointers = $$('.menu').filter(m => $('.ptr', m)).map(menu => {
    const p = $('.ptr', menu);
    const place = el => {
      if (!el || !el.offsetParent) { menu.classList.remove('ptr-on'); return; }
      const m = menu.getBoundingClientRect(), r = el.getBoundingClientRect();
      const line = el.querySelector('.skill-name') || el, lr = line.getBoundingClientRect();
      const x = r.left - m.left + 3, y = lr.top - m.top + Math.min(lr.height, 30) / 2 - 10;
      p.style.setProperty('--ptr-x', x + 'px'); p.style.setProperty('--ptr-y', y + 'px'); menu.classList.add('ptr-on');
    };
    // at rest the pointer marks only a selection (skill menu); nav menus show it only while in use
    const rest = () => place($('.is-current > summary', menu));
    const target = e => e.target.closest('a, summary');
    menu.addEventListener('pointerover', e => target(e) && place(target(e)));
    menu.addEventListener('focusin', e => target(e) && place(target(e)));
    menu.addEventListener('pointerleave', rest);
    menu.addEventListener('focusout', () => setTimeout(() => menu.contains(document.activeElement) || rest(), 0));
    menu.addEventListener('scroll', rest, true);
    return rest;
  });
  const restAll = () => pointers.forEach(f => f());
  addEventListener('resize', restAll);

  /* scroll spy: marks the section in view in the main nav (home) or sub-nav (projects) */
  const spy = $$('#nav a, .subnav a').filter(a => a.hash && $(a.hash) && a.pathname === location.pathname);
  // Never call scrollIntoView here: it cancels an in-progress page scroll (broke every sub-nav jump and deep link).
  const subList = $('.subnav ul');
  const mark = id => {
    spy.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.getAttribute('aria-current') === 'true' && a.removeAttribute('aria-current'));
    const cur = subList && $('a[aria-current]', subList);
    if (subList) subList.scrollTo({ left: cur ? cur.parentElement.offsetLeft - 20 : 0, behavior: 'instant' });
  };
  if (spy.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && mark(e.target.id)), { rootMargin: '-40% 0px -55% 0px' });
    const first = $(spy[0].hash); [...new Set(spy.map(a => $(a.hash)))].forEach(s => io.observe(s));
    addEventListener('scroll', () => { if (first.getBoundingClientRect().top > innerHeight * .45) mark(null); }, { passive: true });
  }
  restAll();

  /* signature 1: the seam */
  $$('.seam').forEach(fig => {
    const r = $('input', fig), name = el => ($('a', el) || el).textContent.trim();
    const la = name($('.seam-la', fig)), lb = name($('.seam-lb', fig));
    const set = v => { fig.style.setProperty('--x', v + '%'); fig.style.setProperty('--xv', v); r.setAttribute('aria-valuetext', `${la} ${Math.round(v)}%, ${lb} ${100 - Math.round(v)}%`); };
    r.addEventListener('input', () => set(+r.value));
    // one orchestrated moment: the home seam opens from the right edge on first view
    if (fig.closest('.hero') && !calm()) {
      let t0; const from = 100, to = 50, dur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t-seam-intro'));
      // t0 = when the first callback actually runs (a rAF timestamp can predate it by a long load frame), so frame 1 renders at progress 0
      const step = () => { const t = performance.now(); t0 ??= t; const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); set(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
      set(from); requestAnimationFrame(step);
    }
  });

  /* signature 3: margin notes. Hairlines from each pin to its note (wide screens only); pin n, note n and hairline n pair on hover (hover devices), focus or click.
     Pins and note badges are plain anchor links without this file. */
  const hoverQ = matchMedia('(hover: hover)');
  $$('.annotated').forEach(fig => {
    const svg = $('.hairlines', fig), pins = $$('.pin', fig), notes = $$('.notes li', fig), wide = matchMedia('(min-width: 1081px)');
    let hov = null, foc = null, sel = null;
    const paint = () => { const k = hov ?? foc ?? sel, on = (e, i) => e.classList.toggle('is-linked', i === k);
      fig.classList.toggle('has-linked', k !== null); pins.forEach(on); notes.forEach(on); [...svg.children].forEach(on); };
    const draw = () => {
      svg.style.display = wide.matches ? 'block' : 'none'; if (!wide.matches) return;
      const f = fig.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${f.width} ${f.height}`);
      // one <g> per pin, in pin order, so paint() pairs group k with pin k
      svg.innerHTML = pins.map((p, k) => { const a = p.getBoundingClientRect(), b = notes[k].getBoundingClientRect();
        const x1 = a.right - f.left, y1 = a.top + a.height / 2 - f.top, x2 = b.left - f.left - 6, y2 = b.top + 13 - f.top, xm = x2 - 18;
        return `<g data-n="${k}"><line x1="${x1}" y1="${y1}" x2="${xm}" y2="${y1}"/><line x1="${xm}" y1="${y1}" x2="${xm}" y2="${y2}"/><line x1="${xm}" y1="${y2}" x2="${x2}" y2="${y2}"/><circle cx="${x2}" cy="${y2}" r="2"/></g>`; }).join('');
      paint();
    };
    draw(); addEventListener('resize', draw); wide.addEventListener('change', draw); $$('img', fig).forEach(i => i.complete || i.addEventListener('load', draw));
    if (document.fonts) document.fonts.ready.then(draw);
    // arriving on #<slug>-note-n or #<slug>-pin-n selects that pair
    const fromHash = () => { const k = [...pins, ...notes].findIndex(e => '#' + e.id === location.hash); if (k > -1) { sel = k % pins.length; paint(); } };
    addEventListener('hashchange', fromHash); fromHash();
    [pins, notes].forEach(list => list.forEach((el, k) => {
      el.addEventListener('pointerenter', () => { if (hoverQ.matches) { hov = k; paint(); } });
      el.addEventListener('pointerleave', () => { if (hov === k) { hov = null; paint(); } });
      el.addEventListener('focusin', () => { foc = k; paint(); });
      el.addEventListener('focusout', () => { if (foc === k) { foc = null; paint(); } });
      const link = el.matches('a') ? el : $('.note-n', el);
      link.addEventListener('click', e => {
        sel = k; paint();
        // wide: notes sit beside the image, so link in place. Narrow: show pin and note together if they fit, else keep the native jump.
        if (wide.matches) { e.preventDefault(); return; }
        const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0, m = parseFloat(getComputedStyle(pins[k]).scrollMarginTop) || 0;
        const a = pins[k].getBoundingClientRect(), b = notes[k].getBoundingClientRect(), top = Math.min(a.top, b.top) - m, bottom = Math.max(a.bottom, b.bottom) + m;
        if (bottom - top > innerHeight - pad) return;
        e.preventDefault(); history.pushState(null, '', link.hash);
        // smallest scroll that brings the whole pair into view (none if already visible)
        const d = top < pad ? top - pad : bottom > innerHeight ? bottom - innerHeight : 0;
        if (d) scrollTo({ top: scrollY + d, behavior: calm() ? 'instant' : 'smooth' });
      });
    }));
  });

  /* skill menu: two panes on wide screens; native <details> elsewhere and without JS */
  const sm = $('[data-skills]');
  if (sm) {
    const panel = $('.skill-panel', sm), all = $$('details.skill', sm), wide = matchMedia('(min-width: 1081px)');
    const show = d => {
      all.forEach(x => x.classList.toggle('is-current', x === d));
      panel.innerHTML = `<p class="br">${d.closest('.branch').querySelector('h3').textContent.trim()}</p><h4>${d.querySelector('.skill-name').textContent}</h4>${d.querySelector('.skill-body').innerHTML}`;
      panel.classList.remove('swap'); void panel.offsetWidth; if (!calm()) panel.classList.add('swap'); restAll();
    };
    const mode = () => {
      const on = wide.matches; sm.classList.toggle('two-pane', on); panel.hidden = !on;
      all.forEach(d => { d.open = false; d.classList.remove('is-current'); });
      if (on) show(all[0]);
    };
    all.forEach(d => d.querySelector('summary').addEventListener('click', e => { if (wide.matches) { e.preventDefault(); show(d); } }));
    wide.addEventListener('change', mode); mode();
  }

  /* long galleries: first 8 images, then a button (all images remain without JS) */
  $$('[data-gallery]').forEach(g => {
    // collapse whole groups (heading + grid) so no heading is ever left empty
    const total = $$('.plate', g).length; if (total <= 10) return;
    const hide = []; let n = 0;
    $$('.gallery', g).forEach(gal => { if (n >= 8) hide.push(gal, gal.previousElementSibling); n += $$('.plate', gal).length; });
    if (!hide.length) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
    const set = open => { hide.forEach(e => e.hidden = !open); b.setAttribute('aria-expanded', open); b.textContent = open ? 'Show fewer images' : `Show all ${total} images`; };
    b.onclick = () => set(b.getAttribute('aria-expanded') !== 'true'); set(false); g.append(b);
  });

  /* lightbox: keyboard, swipe, crossfade after decode, focus returns to opener */
  const lb = $('#lightbox'), zooms = $$('a.zoom');
  if (lb && lb.showModal && zooms.length) {
    const im = $('img', lb), cap = $('.lb-cap', lb), count = $('.lb-count', lb); let i = 0, opener;
    // the set is the opener's whole gallery, collapsed groups included, so "1 of N" matches "Show all N images" (non-gallery images form their own set)
    let set = zooms; const pool = a => { const g = a.closest('[data-gallery]'); return zooms.filter(z => z.closest('[data-gallery]') === g); };
    const show = async n => {
      i = (n + set.length) % set.length; const a = set[i], next = new Image(); next.src = a.href;
      im.classList.add('loading'); try { await next.decode(); } catch {}
      im.src = a.href; im.alt = $('img', a).alt; cap.textContent = a.dataset.cap; count.textContent = `${i + 1} of ${set.length}`; im.classList.remove('loading');
    };
    zooms.forEach(a => a.addEventListener('click', e => { e.preventDefault(); opener = a; set = pool(a); show(set.indexOf(a)); lb.showModal(); }));
    $('.lb-prev', lb).onclick = () => show(i - 1); $('.lb-next', lb).onclick = () => show(i + 1); $('.lb-close', lb).onclick = () => lb.close();
    lb.addEventListener('click', e => e.target === lb && lb.close());
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    im.draggable = false; let sx = null;
    im.addEventListener('pointerdown', e => { sx = e.clientX; im.setPointerCapture(e.pointerId); });
    im.addEventListener('pointerup', e => { im.releasePointerCapture?.(e.pointerId); if (sx !== null && Math.abs(e.clientX - sx) > 40) show(i + (e.clientX < sx ? 1 : -1)); sx = null; });
    im.addEventListener('pointercancel', () => sx = null);
    lb.addEventListener('close', () => opener && opener.focus());
  }
})();
