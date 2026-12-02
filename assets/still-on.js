/* STILL ON. theme behaviour: reveals, the box opening, product gallery, pack picker, sticky bar and the cart upsell. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* reveal on scroll + drawer opening */
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add(e.target.matches('[data-so-drawer]') ? 'is-open' : 'is-in');
          io.unobserve(e.target);
        });
      }, { rootMargin: '0px 0px -15% 0px', threshold: 0.15 })
    : null;
  const watch = (root) => {
    root.querySelectorAll('.so-rv, [data-so-drawer]').forEach((el) => {
      if (!io || reduce) el.classList.add(el.matches('[data-so-drawer]') ? 'is-open' : 'is-in');
      else io.observe(el);
    });
  };
  watch(document);
  document.addEventListener('shopify:section:load', (e) => watch(e.target));

  /* product gallery: thumbs on desktop, dots on phones, both follow the scroll */
  const gallery = (g) => {
    const main = g.querySelector('[data-so-gallery-main]');
    const slides = [...main.children];
    const thumbs = g.querySelector('[data-so-thumbs]');
    const dots = g.querySelector('[data-so-dots]');
    if (slides.length < 2) return;
    thumbs.innerHTML = ''; dots.innerHTML = '';
    slides.forEach((s, i) => {
      const img = s.querySelector('img');
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', `Photo ${i + 1}`);
      if (img) { const t = img.cloneNode(); t.removeAttribute('srcset'); t.alt = ''; t.loading = 'lazy'; b.append(t); }
      b.addEventListener('click', () => main.scrollTo({ left: s.offsetLeft, behavior: reduce ? 'auto' : 'smooth' }));
      thumbs.append(b);
      dots.append(document.createElement('span'));
    });
    const set = (i) => {
      [...thumbs.children].forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
      [...dots.children].forEach((d, j) => d.classList.toggle('is-on', i === j));
    };
    set(0);
    main.addEventListener('scroll', () => set(Math.round(main.scrollLeft / main.clientWidth)), { passive: true });
  };
  document.querySelectorAll('[data-so-gallery]').forEach(gallery);

  /* pack picker, quantity, sticky bar */
  const product = (root) => {
    const input = root.querySelector('[data-so-variant]');
    const priceEl = root.querySelector('[data-so-price-value]');
    const saveEl = root.querySelector('[data-so-save]');
    const add = root.querySelector('[data-so-add] span');
    const stickyPrice = document.querySelector('[data-so-sticky-price]');
    const label = add ? add.textContent : '';
    root.querySelectorAll('[data-so-bundles] .so-bundle').forEach((b, _, all) => {
      b.addEventListener('click', () => {
        all.forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        if (input) input.value = b.dataset.id;
        if (priceEl) priceEl.textContent = b.dataset.price;
        if (stickyPrice) stickyPrice.textContent = b.dataset.price;
        if (saveEl) { saveEl.hidden = !b.dataset.save; saveEl.textContent = b.dataset.save ? `You save ${b.dataset.save}` : ''; }
        if (add) add.textContent = label;
      });
      b.addEventListener('keydown', (e) => {
        const i = [...all].indexOf(b);
        const n = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!n) return;
        e.preventDefault();
        const next = all[(i + n + all.length) % all.length];
        next.focus(); next.click();
      });
    });
    root.querySelectorAll('[data-so-qty]').forEach((b) => b.addEventListener('click', () => {
      const q = root.querySelector('[data-so-qty-input]');
      q.value = Math.min(10, Math.max(1, (parseInt(q.value, 10) || 1) + Number(b.dataset.soQty)));
    }));
    const sticky = document.querySelector('[data-so-sticky]');
    const target = root.querySelector('[data-so-add]');
    if (sticky && target && io) {
      new IntersectionObserver(([e]) => {
        const past = !e.isIntersecting && e.boundingClientRect.top < 0;
        sticky.classList.toggle('is-on', past);
        sticky.setAttribute('aria-hidden', String(!past));
        sticky.querySelector('a').tabIndex = past ? 0 : -1;
      }).observe(target);
    }
  };
  document.querySelectorAll('[data-so-product]').forEach(product);

  /* cart drawer upsell: swap the 1-box line for the 2-box pack, then redraw the drawer */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-so-upgrade]');
    if (!b) return;
    e.preventDefault();
    const drawer = document.querySelector('cart-drawer');
    b.disabled = true;
    try {
      const sections = drawer ? drawer.getSectionsToRender().map((s) => s.id) : [];
      const res = await fetch(`${window.routes.cart_url}/update.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ updates: { [b.dataset.from]: 0, [b.dataset.to]: 1 }, sections, sections_url: window.location.pathname }),
      });
      const state = await res.json();
      if (!res.ok || state.status) throw new Error(state.description || 'Could not update the cart');
      if (drawer) drawer.renderContents(state);
      else window.location.reload();
    } catch (err) {
      console.error(err);
      b.disabled = false;
    }
  });
})();
