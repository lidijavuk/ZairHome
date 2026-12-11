document.addEventListener('DOMContentLoaded', () => {

  // Scroll reveal
  const reveals = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
  reveals.forEach(el => io.observe(el));

  // Mobile nav
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => nav.classList.toggle('open'));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
  }


    // Slajder kategorija
  const catTrack = document.querySelector('.cat-track');
  if (catTrack) {
    const slider = catTrack.closest('.cat-slider');
    const slides = [...catTrack.querySelectorAll('.cat-slide')];
    const dotsBox = document.querySelector('.cat-dots');
    const prev = document.querySelector('.cat-prev');
    const next = document.querySelector('.cat-next');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let timer = null;

    const dots = slides.map((_, i) => {
      const d = document.createElement('button');
      d.className = 'cat-dot';
      d.type = 'button';
      d.setAttribute('aria-label', `Kategorija ${i + 1}`);
      d.addEventListener('click', () => { goTo(i); });
      dotsBox.append(d);
      return d;
    });

    function setActive(i) {
      index = i;
      dots.forEach((d, n) => d.classList.toggle('active', n === i));
    }

    function goTo(i) {
      const n = slides.length;
      const target = (i + n) % n;
      setActive(target);
      catTrack.scrollTo({ left: slides[target].offsetLeft, behavior: 'smooth' });
    }

    function currentFromScroll() {
      const atEnd = catTrack.scrollLeft + catTrack.clientWidth >= catTrack.scrollWidth - 4;
      if (atEnd) return slides.length - 1;
      let best = 0, bestDist = Infinity;
      slides.forEach((s, i) => {
        const dist = Math.abs(s.offsetLeft - catTrack.scrollLeft);
        if (dist < bestDist) { bestDist = dist; best = i; }
      });
      return best;
    }

    catTrack.addEventListener('scroll', () => setActive(currentFromScroll()), { passive: true });

    if (prev) prev.addEventListener('click', () => { goTo(index - 1); restart(); });
    if (next) next.addEventListener('click', () => { goTo(index + 1); restart(); });

    function stop() { clearInterval(timer); }
    function start() {
      if (reduceMotion) return;
      stop();
      timer = setInterval(() => goTo(index + 1), 5000);
    }
    function restart() { stop(); setTimeout(start, 8000); }

    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    slider.addEventListener('touchstart', stop, { passive: true });
    slider.addEventListener('touchend', () => setTimeout(start, 8000), { passive: true });

    setActive(0);
    start();
  }


  // Auto broj modela u hero-u (tepisi.html / posudje.html / dekoracija.html)
  // — broji trenutne kartice, tako da se ne mora ručno mijenjati "X" svaki
  // put kad se doda/skloni proizvod.
  const pageTotal = document.getElementById('page-total');
  if (pageTotal) {
    const count = document.querySelectorAll('#product-grid .product-card').length;
    pageTotal.textContent = count;
  }

    // Dimenzije kao padajući meni; cijena ispod se mijenja sa izabranom dimenzijom
  document.querySelectorAll('.product-footer').forEach(footer => {
    const priceEl = footer.querySelector('.price');
    const sizesEl = footer.querySelector('.sizes');
    if (!sizesEl) return;

    const split = txt => txt.split('·').map(s => s.trim()).filter(Boolean);
    const sizes = split(sizesEl.textContent);
    if (!sizes.length) return;

    const prices = priceEl
      ? split(priceEl.textContent).filter(p => p.replace(/€/g, '').trim() !== '')
      : [];

    if (prices.length && prices.length !== sizes.length) {
      const naziv = footer.closest('.product-card')?.querySelector('h3')?.textContent;
      console.warn(`Ne poklapa se: "${naziv}" – ${prices.length} cijena, ${sizes.length} dimenzija`);
    }

    const formatPrice = p => /^[\d.,\s]+€?$/.test(p) ? p.replace('€', '').trim() + ' €' : p;
    const formatSize = s => {
      if (/^\d+\s*x\s*\d+(\s*cm)?$/i.test(s)) {
        return s.replace(/\s*cm$/i, '').replace(/\s*x\s*/i, ' × ') + ' cm';
      }
      if (/^fi\s*\d+(\s*cm)?$/i.test(s)) {
        return s.replace(/^fi\s*/i, 'Ø ').replace(/\s*cm$/i, '') + ' cm';
      }
      return s;
    };

    const picker = document.createElement('div');
    picker.className = 'size-picker';

    const label = document.createElement('span');
    label.className = 'size-label';
    label.textContent = 'Dimenzije:';
    picker.append(label);

    let select = null;
    if (sizes.length > 1) {
      select = document.createElement('select');
      select.className = 'size-select';
      select.setAttribute('aria-label', 'Izaberite dimenziju');
      sizes.forEach((s, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = formatSize(s);
        select.append(opt);
      });
      picker.append(select);
    } else {
      const only = document.createElement('span');
      only.className = 'size-only';
      only.textContent = formatSize(sizes[0]);
      picker.append(only);
    }

    footer.replaceChildren(picker);

    if (prices.length) {
      const priceOut = document.createElement('div');
      priceOut.className = 'size-price';
      const update = () => {
        const i = select ? Number(select.value) : 0;
        priceOut.textContent = prices[i] ? formatPrice(prices[i]) : 'Na upit';
      };
      update();
      if (select) select.addEventListener('change', update);
      footer.append(priceOut);
    }

    footer.classList.add('has-picker');
  });

  // Category filter — only present on katalog.html (the combined "sve kategorije" view).
  // Cards are queried fresh on every click, so this works even if the cards
  // were added dynamically (after katalog-loader.js fetches them in).
  const filterBtns = document.querySelectorAll('.filter-btn');
  if (filterBtns.length) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        document.querySelectorAll('.product-card[data-category]').forEach(card => {
          card.style.display = (filter === 'sve' || card.dataset.category === filter) ? '' : 'none';
        });
      });
    });
  }

  // Missing-photo fallback — applies to any product/category image slot,
  // including ones added later (e.g. by katalog-loader.js). Image "error"
  // events don't bubble, so this listens in the capture phase on document,
  // which catches them regardless of when/where the <img> was added.
  document.addEventListener('error', e => {
    const img = e.target;
    if (img.tagName !== 'IMG') return;
    const tile = img.closest('.product-img, .category-card-img, .cat-slide-img');
    if (tile) tile.classList.add('img-missing');
  }, true);

  // Lightbox — only wires up if the page has a #lightbox element
  // (tepisi.html / posudje.html / dekoracija.html / katalog.html). Uses
  // event delegation so it also works for product photos added dynamically
  // after the page has already loaded.
  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    const lbImg = document.getElementById('lb-img');
    const lbCounter = document.getElementById('lb-counter');
    let loaded = [];
    let current = 0;

    // Sve pojedinačne slike (svaka od dvije po tepihu), ne samo prva po
    // kartici — tako lightbox lista prolazi kroz obje slike svakog proizvoda.
    function loadedImages() {
      return [...document.querySelectorAll('.product-img:not(.img-missing) img')].filter(img => {
        const tile = img.closest('.product-img');
        return img.complete && img.naturalWidth > 0 && tile && tile.offsetParent !== null;
      });
    }

    function show(i) {
      if (!loaded.length) return;
      current = (i + loaded.length) % loaded.length;
      const img = loaded[current];
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCounter.textContent = `${current + 1} / ${loaded.length}`;
    }

    function openFromTile(tile, clickedImg) {
      loaded = loadedImages();
      // Otvori tačno onu sliku na koju je kliknuto (ako je vidljiva/hover
      // slika kliknuta, kreće se od nje); u suprotnom od prve slike kartice.
      const tileImgs = [...tile.querySelectorAll('img')];
      let idx = -1;
      if (clickedImg) idx = loaded.indexOf(clickedImg);
      if (idx === -1) {
        idx = loaded.findIndex(img => tileImgs.includes(img));
      }
      if (idx === -1) idx = 0;
      show(idx);
      lightbox.classList.add('active');
      document.body.style.overflow = 'hidden';
    }

    function close() {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
    }

    document.addEventListener('click', e => {
      const tile = e.target.closest('.product-img');
      if (tile && !tile.classList.contains('img-missing')) {
        const clickedImg = e.target.tagName === 'IMG' ? e.target : null;
        openFromTile(tile, clickedImg);
      }
    });

    const btnClose = document.getElementById('lb-close');
    const btnPrev = document.getElementById('lb-prev');
    const btnNext = document.getElementById('lb-next');
    if (btnClose) btnClose.addEventListener('click', close);
    if (btnPrev) btnPrev.addEventListener('click', () => show(current - 1));
    if (btnNext) btnNext.addEventListener('click', () => show(current + 1));

    lightbox.addEventListener('click', e => { if (e.target === lightbox) close(); });

    document.addEventListener('keydown', e => {
      if (!lightbox.classList.contains('active')) return;
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
      if (e.key === 'Escape') close();
    });
  }
});