/* ==========================================================
   Mojo Marketing — interaction layer
   Vanilla. One shared observer. The page is complete
   and readable if this file never loads.
   ========================================================== */
(function () {
  'use strict';
  /* From here on the page may hide things to animate them. Never before: if this file
     does not load, every word stays visible. */
  document.documentElement.classList.remove('no-js');
  /* Keep the address bar clean: /services.html shows as /services,
     /index.html as /. Old links and bookmarks still open. */
  (function () {
    var p = location.pathname, c = p.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
    if (c !== p && window.history && history.replaceState) {
      try { history.replaceState(null, '', c + location.search + location.hash); } catch (e) {}
    }
  })();
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.16,1,0.3,1)';
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };

  /* The First Ten. spots.txt holds one number, 0 to 10. At 0 the promo ends.
     If the file can't be read, the offer shows without a count. */
  var me = document.currentScript;
  if (me && window.fetch && $('.promo-on')) {
    fetch(me.src.split('js/site.js')[0] + 'spots.txt', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('no count'); return r.text(); })
      .then(function (t) {
        var n = Number(t.trim() || 'x');
        if (!(n >= 0 && n <= 10) || n % 1) return;
        if (n === 0) { document.documentElement.classList.add('promo-over'); return; }
        var words = n + (n === 1 ? ' spot left' : ' spots left');
        $$('[data-spots]').forEach(function (box) {
          $$('i', box).forEach(function (h, i) { h.classList.toggle('is-taken', i >= n); });
          $('b', box).textContent = words;
          box.hidden = false;
        });
        $$('[data-spots-text]').forEach(function (e) { e.textContent = words; });
      }).catch(function () {});
  }

  var scrollFns = [], ticking = false;
  function onScroll(fn) { scrollFns.push(fn); fn(); }
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      for (var i = 0; i < scrollFns.length; i++) scrollFns[i]();
      ticking = false;
    });
  }, { passive: true });

  /* --- 1. Scroll reveals, 80ms stagger, once only --- */
  var rvs = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    rvs.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var seen = new WeakMap(), told = false;
    var obs = new IntersectionObserver(function (es) {
      told = true;
      es.forEach(function (e) {
        if (!e.isIntersecting || seen.has(e.target)) return;
        seen.set(e.target, 1);
        var sibs = e.target.parentNode ? $$('.rv', e.target.parentNode) : [];
        e.target.style.transitionDelay = Math.min(Math.max(0, sibs.indexOf(e.target)), 6) * 80 + 'ms';
        e.target.classList.add('is-in');
        obs.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
    rvs.forEach(function (el) { obs.observe(el); });
    /* If the browser never reports back, show everything. */
    setTimeout(function () { if (!told) rvs.forEach(function (el) { el.classList.add('is-in'); }); }, 1500);
  }

  /* --- 2. Header, mobile menu, Resources dropdown --- */
  var header = $('#header');
  if (header) onScroll(function () { header.classList.toggle('is-stuck', window.scrollY > 8); });

  var burger = $('#burger'), nav = $('#nav');
  if (burger && nav) {
    var menu = function (open) {
      nav.classList.toggle('is-open', open);
      document.documentElement.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    };
    burger.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { menu(false); burger.focus(); }
    });
  }

  var drop = $('#drop'), dropBtn = $('#dropBtn');
  if (drop && dropBtn) {
    dropBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = drop.classList.toggle('is-open');
      dropBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (!drop.contains(e.target)) { drop.classList.remove('is-open'); dropBtn.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { drop.classList.remove('is-open'); dropBtn.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* --- 3. Videos: show only once the file actually loads, so a
         missing clip leaves the designed fallback in place --- */
  function useVideoWhenReady(video, hideOnSuccess) {
    if (!video) return;
    var src = video.querySelector('source');
    if (!src || !src.getAttribute('src')) return;
    video.addEventListener('loadeddata', function () {
      if (video.videoWidth > 0) {
        video.style.display = 'block';
        if (hideOnSuccess) hideOnSuccess.style.display = 'none';
        var p = video.play(); if (p && p.catch) p.catch(function () {});
      }
    });
    video.addEventListener('error', function () { video.style.display = 'none'; });
    video.load();
  }
  // Hero video plays on every screen size; phones get a lighter 960px file.
  // Only skipped for people who have asked their device to reduce motion.
  if (!reduce) useVideoWhenReady($('#heroVideo'), null);
  useVideoWhenReady($('#lvideo'), $('#limg'));

  /* --- 4. Stat counters --- */
  var counters = $$('.count');
  if (counters.length && !reduce && 'IntersectionObserver' in window) {
    var cObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        cObs.unobserve(e.target);
        var to = parseFloat(e.target.getAttribute('data-to')) || 0, t0 = null;
        (function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min(1, (ts - t0) / 900);
          e.target.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step); else e.target.textContent = to;
        })(performance.now());
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { c.textContent = '0'; cObs.observe(c); });
  }

  /* --- 5. Rotating word --- */
  var rot = $('#rot');
  if (rot && !reduce) {
    var words = $$('span', rot), wi = 0;
    setInterval(function () {
      words[wi].classList.remove('is-on');
      wi = (wi + 1) % words.length;
      words[wi].classList.add('is-on');
    }, 2600);
  }

  /* --- 6. The listing that builds itself --- */
  var lcard = $('#lcard');
  if (lcard && reduce) {
    $('#ltitle').textContent = '3 rooms, 60 m², Even Yisrael, Jerusalem';
    $('#ldesc').textContent = 'Furnished and bright, a short walk from Jaffa Street and the light rail.';
    $('#lcount').textContent = '₪3,600,000';
    lcard.classList.add('is-good'); $('#lbadge').classList.add('is-on');
  }
  if (lcard && !reduce) {
    var ltitle = $('#ltitle'), ldesc = $('#ldesc'), lbadge = $('#lbadge'),
        lcount = $('#lcount'), chips = $$('.chip', $('#lchips')),
        lfootLab = $('#lfootLab');
    // Mojo's current campaigns. Only real properties with the owner's own
    // details and our own photos go in here. To add one, put a photo in
    // assets/campaigns/ and copy an entry; to take one down, delete its entry.
    var LISTINGS = [
      { img:'assets/campaigns/even-yisrael.webp', kind:'apartment for sale', deal:'For sale', price:'₪3,600,000',
        t:'3 rooms, 60 m², Even Yisrael, Jerusalem',
        d:'Furnished and bright, a short walk from Jaffa Street and the light rail.' },
      { img:'assets/campaigns/givat-sharet.webp', kind:'apartment for sale', deal:'For sale', price:'₪2,790,000',
        t:'5 rooms, 130 m², Givat Sharet, Beit Shemesh',
        d:'Upgraded kitchen, parents\u2019 suite, mamad and a Shabbat elevator.' },
      { img:'assets/campaigns/abu-tor.webp', kind:'penthouse for rent', deal:'For rent', price:'₪19,000 / month',
        t:'6 rooms, 150 m², Abu Tor, Jerusalem',
        d:'Fully furnished, with a 50 m² roof terrace and sunset views.' }
    ];
    var li = -1, lcur = LISTINGS[0];
    var timers = [], visible = true, running = false;
    function clearAll() { timers.forEach(clearTimeout); timers = []; }
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function type(el, text, speed, done) {
      var i = 0; el.innerHTML = '<span class="lcard__caret"></span>';
      (function tick() {
        if (!visible) { el.textContent = text; if (done) done(); return; }
        i++;
        el.innerHTML = text.slice(0, i) + (i < text.length ? '<span class="lcard__caret"></span>' : '');
        if (i < text.length) timers.push(setTimeout(tick, speed)); else if (done) done();
      })();
    }
    function reset() {
      lcard.classList.remove('is-good'); lbadge.classList.remove('is-on');
      chips.forEach(function (c) { c.classList.remove('is-on'); });
      li = (li + 1) % LISTINGS.length; lcur = LISTINGS[li];
      ltitle.textContent = lcur.kind; ltitle.style.color = '#4f5c57';
      ldesc.textContent = ''; lcount.textContent = '';
      if (lfootLab) lfootLab.textContent = lcur.deal;
      var im = $('#limg'); if (im) im.src = lcur.img;
    }
    function run() {
      if (running) return;
      running = true; reset();
      at(1400, function () { lcard.classList.add('is-good'); });
      at(2300, function () { lbadge.classList.add('is-on'); });
      at(3000, function () {
        ltitle.style.color = '';
        type(ltitle, lcur.t, 34, function () { at(250, function () { type(ldesc, lcur.d, 18); }); });
      });
      at(6400, function () { chips.forEach(function (c, i) { at(i * 320, function () { c.classList.add('is-on'); }); }); });
      at(8000, function () { lcount.textContent = lcur.price; });
      at(11000, function () { running = false; if (visible) run(); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) { if (!running) run(); } else { clearAll(); running = false; }
      }, { threshold: 0.25 }).observe(lcard);
    } else { run(); }
  }

  /* --- 7. The commission figure climbs with scroll --- */
  var drainFig = $('#drainFig'), cmp = $('#commission');
  if (drainFig) {
    var TARGET = 70800;
    if (reduce || !cmp) { drainFig.textContent = shekel(TARGET); }
    else onScroll(function () {
      var r = cmp.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height * 0.45)));
      drainFig.textContent = shekel(TARGET * p);
    });
  }

  /* --- 8. Campaign path draws itself --- */
  var prog = $('#tlProg') || $('#pathProg'), pathWrap = $('#tl') || $('#path');
  if (prog && pathWrap) {
    var len = prog.getTotalLength();
    prog.style.strokeDasharray = len;
    if (reduce) prog.style.strokeDashoffset = 0;
    else {
      prog.style.strokeDashoffset = len;
      onScroll(function () {
        var r = pathWrap.getBoundingClientRect(), vh = window.innerHeight;
        var p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.6)));
        prog.style.strokeDashoffset = len * (1 - p);
      });
    }
  }

  /* --- 10. The M fills with teal as the page scrolls --- */
  var mfill = $('#mfill');
  if (mfill && !reduce) {
    onScroll(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      mfill.style.clipPath = 'inset(' + (100 - p * 100).toFixed(1) + '% 0 0 0)';
    });
  }

  /* Swipe rows on phones: reachable and scrollable from a keyboard too */
  $$('.wp-row, .ao-grid').forEach(function (r) {
    if (r.scrollWidth <= r.clientWidth + 1) return;
    r.tabIndex = 0; r.setAttribute('role', 'group');
    r.setAttribute('aria-label', 'Swipe or use the arrow keys to see more');
  });

  /* --- 11. Sticky consultation bar on mobile --- */
  var bar = $('#stickybar');
  /* Steps aside while a form is on screen, so it never covers a field. */
  var forms = $$('form.form');
  function atForm() {
    return forms.some(function (f) { var r = f.getBoundingClientRect(); return r.top < window.innerHeight * 0.8 && r.bottom > 80; });
  }
  var waBtn = $('.wa');
  if (waBtn) onScroll(function () { waBtn.classList.toggle('is-away', atForm()); });

  /* Home search forms: budgets follow the choice of buy, rent or short-term, and
     "Somewhere else" opens a box to type the area. Without this file every choice shows. */
  forms.forEach(function (f) {
    var type = $('[name=looking_to]', f), budget = $('select[name=budget]', f);
    if (type && budget) {
      var groups = $$('optgroup', budget);
      var syncBudget = function () {
        var had = budget.value;
        groups.forEach(function (g) {
          var k = g.getAttribute('data-for');
          if (k === type.value || (type.value === 'Either' && k !== 'Short-term rental')) budget.appendChild(g);
          else if (g.parentNode) budget.removeChild(g);
        });
        budget.value = had; if (budget.selectedIndex < 0) budget.selectedIndex = 0;
      };
      type.addEventListener('change', syncBudget); syncBudget();
    }
    var area = $('select[name=area]', f), other = $('[data-other]', f);
    if (area && other) {
      var syncArea = function () {
        var on = area.value === 'Somewhere else';
        other.hidden = !on; other.disabled = !on; other.required = on;
      };
      area.addEventListener('change', syncArea); syncArea();
      window.addEventListener('pageshow', function () { syncArea(); if (syncBudget) syncBudget(); });
    }
  });

  /* On phones it stays out of the way while you read, and comes back when you scroll up. */
  var phone = window.matchMedia('(max-width:760px)').matches, lastY = 0, goingUp = false, end = $('.closing, .footer');
  if (bar) onScroll(function () {
    var y = window.scrollY, on = y > window.innerHeight * 0.6 && !atForm();
    if (phone) {
      if (Math.abs(y - lastY) > 6) { goingUp = y < lastY; lastY = y; }
      on = on && goingUp && !(end && end.offsetParent && end.getBoundingClientRect().top < window.innerHeight);
    }
    bar.classList.toggle('is-on', on);
  });

  /* --- 11b. Phones: long lists open when you tap them. Without this file everything is simply open. --- */
  var foldN = 0;
  function foldButton(btn, parts, open) {
    var id = 'fold-' + (++foldN); parts[0].id = parts[0].id || id;
    btn.type = 'button'; btn.setAttribute('aria-controls', parts[0].id);
    btn.set = function (o) {
      btn.setAttribute('aria-expanded', o ? 'true' : 'false');
      parts.forEach(function (p) { p.classList.toggle('is-shut', !o); });
    };
    btn.addEventListener('click', function () { btn.set(btn.getAttribute('aria-expanded') !== 'true'); });
    btn.set(!!open);
  }
  function foldHead(h, parts, open) {
    var btn = document.createElement('button'); btn.className = 'foldh';
    while (h.firstChild) btn.appendChild(h.firstChild);
    h.appendChild(btn); foldButton(btn, parts, open); return btn;
  }
  function foldMore(label, before, parts) {
    var btn = document.createElement('button'); btn.className = 'foldm'; btn.textContent = label;
    before.parentNode.insertBefore(btn, before); foldButton(btn, parts, false);
  }
  if (phone) {
    $$('.faq-grp').forEach(function (h) {
      var list = h.nextElementSibling; if (!list) return;
      var btn = foldHead(h, [list], location.hash === '#' + h.id);
      window.addEventListener('hashchange', function () { if (location.hash === '#' + h.id) btn.set(true); });
    });
    $$('.ncard').forEach(function (c) {
      var h = $('h3', c), rest = $$('p, ul', c); if (h && rest.length) foldHead(h, rest, false);
    });
    $$('#two-ways .price-inc').forEach(function (u) { foldMore('What’s included', u, [u]); });
    forms.forEach(function (f) {
      var extra = $$('.field', f).filter(function (d) { return $('.opt', d); });
      if (extra.length < 2) return;
      var last = $$('.field', f).filter(function (d) { return $('.agree, [type=submit]', d); })[0];
      extra.forEach(function (d) { last.parentNode.insertBefore(d, last); }); /* the must-haves first */
      foldMore('Add more details', extra[0], extra);
    });
  }

  /* --- 12. Closing band spotlight --- */
  var spot = $('#spot'), closing = $('.closing');
  if (spot && closing && !reduce && window.matchMedia('(pointer:fine)').matches) {
    closing.addEventListener('pointermove', function (e) {
      var r = closing.getBoundingClientRect();
      spot.style.left = (e.clientX - r.left) + 'px';
      spot.style.top  = (e.clientY - r.top) + 'px';
    });
  }

  /* --- 13. FAQ open animation. details works natively without this. --- */
  if (!reduce) {
    $$('.faq details').forEach(function (d) {
      var body = $('.ans', d);
      if (!body) return;
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        body.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }],
                     { duration: 250, easing: EASE });
      });
    });
  }

  /* --- 14. Send people to the form's own thank-you page on whichever host the site
         is actually running on, so the form works on the temporary
         .pages.dev address as well as the live domain. --- */
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    $$('input[name="redirect"]').forEach(function (el) {
      el.value = location.origin + new URL(el.value).pathname;
    });
  }

  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
})();

/* --- Cookie consent. Analytics only runs after "Accept". Choice is remembered. --- */
(function () {
  var KEY = 'mj_consent';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var priv = '/privacy';
  var box;
  function close() { if (box) { box.classList.remove('is-on'); setTimeout(function () { if (box) { box.remove(); box = null; } }, 300); } }
  function open() {
    if (box) return;
    box = document.createElement('div');
    box.className = 'consent'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Cookie settings');
    box.innerHTML = '<p><strong>Cookies</strong> We use Google Analytics cookies to count visits and see which pages are read. Nothing for ads, nothing sold. <a href="' + priv + '#cookies">Privacy policy</a></p>' +
      '<div class="consent__btns"><button type="button" class="btn btn--primary" data-c="yes">Accept</button><button type="button" class="btn btn--secondary" data-c="no">No thanks</button></div>';
    document.body.appendChild(box);
    requestAnimationFrame(function () { box.classList.add('is-on'); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      var v = b.getAttribute('data-c'); set(v);
      if (v === 'yes' && window.mjLoadGA) window.mjLoadGA();
      if (v === 'no') { document.cookie.split(';').forEach(function (c) { var n = c.split('=')[0].trim(); if (/^_ga/.test(n)) { document.cookie = n + '=; Max-Age=0; path=/; domain=.' + location.hostname.replace(/^www\./, ''); document.cookie = n + '=; Max-Age=0; path=/'; } }); }
      close();
    });
  }
  /* "Cookie settings" link in the footer reopens the choice */
  var fb = document.querySelector('.footer__bottom span');
  if (fb) {
    var a = document.createElement('button'); a.type = 'button'; a.className = 'linklike'; a.textContent = 'Cookie settings';
    a.addEventListener('click', open);
    fb.appendChild(document.createTextNode(' · ')); fb.appendChild(a);
  }
  if (!get()) open();
})();
