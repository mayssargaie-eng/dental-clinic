/* =========================================================
   Dr. Alaa Haggag — Portfolio Prototype
   Interactions: language toggle (AR/EN), header, mobile nav,
   hero slider, scroll reveal, before/after slider, works filter,
   form guard.
   ========================================================= */
(function () {
  'use strict';

  var STORAGE_KEY = 'da-lang';

  function readStoredLang() {
    try { return window.localStorage.getItem(STORAGE_KEY); }
    catch (e) { return null; }
  }

  function saveStoredLang(lang) {
    try { window.localStorage.setItem(STORAGE_KEY, lang); }
    catch (e) { /* Storage may be unavailable in restricted browser contexts. */ }
  }


  function syncInternalLinks(lang) {
    document.querySelectorAll('a[href]').forEach(function (link) {
      var href = link.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(?:https?:|mailto:|tel:|javascript:|\/\/)/i.test(href)) return;

      var hashIndex = href.indexOf('#');
      var hash = hashIndex >= 0 ? href.slice(hashIndex) : '';
      var pathAndQuery = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
      var queryIndex = pathAndQuery.indexOf('?');
      var path = queryIndex >= 0 ? pathAndQuery.slice(0, queryIndex) : pathAndQuery;
      var query = queryIndex >= 0 ? pathAndQuery.slice(queryIndex + 1) : '';
      if (!/\.html$/i.test(path)) return;

      var params = new URLSearchParams(query);
      if (lang === 'en') params.set('lang', 'en');
      else params.delete('lang');

      var nextQuery = params.toString();
      link.setAttribute('href', path + (nextQuery ? '?' + nextQuery : '') + hash);
    });
  }

  /* ---------- Language ---------- */
  function getInitialLang() {
    var url = new URLSearchParams(window.location.search).get('lang');
    if (url === 'ar' || url === 'en') return url;
    var saved = readStoredLang();
    if (saved === 'ar' || saved === 'en') return saved;
    return 'ar'; // Arabic is the default / primary language
  }

  function applyLang(lang) {
    var html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    saveStoredLang(lang);

    // Swap text content for elements carrying both languages
    document.querySelectorAll('[data-ar]').forEach(function (el) {
      var val = el.getAttribute('data-' + lang);
      if (val === null) return;
      if (el.hasAttribute('data-attr')) {
        el.setAttribute(el.getAttribute('data-attr'), val);
      } else if (!el.children.length) {
        el.textContent = val;
      } else {
        // Preserve nested icons and decorative elements inside translated links/buttons.
        var textNode = Array.prototype.find.call(el.childNodes, function (node) {
          return node.nodeType === Node.TEXT_NODE && node.textContent.trim();
        });
        if (textNode) textNode.nodeValue = val + ' ';
        else el.insertBefore(document.createTextNode(val + ' '), el.firstChild);
      }
    });

    // Placeholders / inputs
    document.querySelectorAll('[data-ph-ar]').forEach(function (el) {
      var val = el.getAttribute('data-ph-' + lang);
      if (val !== null) el.setAttribute('placeholder', val);
    });

    // Toggle label shows the language you can switch TO
    document.querySelectorAll('[data-lang-label]').forEach(function (el) {
      el.textContent = lang === 'ar' ? 'EN' : 'عربي';
    });

    // Keep internal navigation in the selected language, even if storage is blocked.
    syncInternalLinks(lang);

    // Update document title if provided
    var titleEl = document.querySelector('title[data-ar]');
    if (titleEl) {
      var t = titleEl.getAttribute('data-' + lang);
      if (t) document.title = t;
    }

    // Reveal the page only after the persisted language has been fully applied.
    html.classList.remove('lang-initializing');
  }

  function toggleLang() {
    var current = document.documentElement.getAttribute('lang');
    applyLang(current === 'ar' ? 'en' : 'ar');
  }

  /* ---------- Header scroll state ---------- */
  function initHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle('scrolled', window.scrollY > 20);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Mobile navigation ---------- */
  function initNav() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.querySelector('.nav');
    var backdrop = document.querySelector('.nav-backdrop');
    if (!toggle || !nav) return;

    function close() {
      nav.classList.remove('open');
      toggle.classList.remove('open');
      if (backdrop) backdrop.classList.remove('show');
      document.body.style.overflow = '';
    }
    function open() {
      nav.classList.add('open');
      toggle.classList.add('open');
      if (backdrop) backdrop.classList.add('show');
      document.body.style.overflow = 'hidden';
    }
    toggle.addEventListener('click', function () {
      nav.classList.contains('open') ? close() : open();
    });
    if (backdrop) backdrop.addEventListener('click', close);
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', close);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) close();
    });
  }

  /* ---------- Hero slider ---------- */
  function initHeroSlider() {
    var slider = document.querySelector('[data-hero-slider]');
    if (!slider) return;

    var slides = Array.prototype.slice.call(slider.querySelectorAll('[data-hero-slide]'));
    var prev = slider.querySelector('[data-hero-prev]');
    var next = slider.querySelector('[data-hero-next]');
    var dotsWrap = slider.querySelector('.hero-slider__dots');
    var controls = slider.querySelector('.hero-slider__controls');
    if (!slides.length) return;

    var current = Math.max(0, slides.findIndex(function (slide) {
      return slide.classList.contains('is-active');
    }));
    var timer = null;

    // Keep navigation dots synchronized when slides are added or removed in HTML.
    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      slides.forEach(function (_, index) {
        var dot = document.createElement('button');
        dot.className = 'hero-slider__dot' + (index === current ? ' is-active' : '');
        dot.type = 'button';
        dot.setAttribute('data-hero-dot', String(index));
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-selected', index === current ? 'true' : 'false');
        dot.setAttribute('aria-label', 'Slide ' + (index + 1));
        dotsWrap.appendChild(dot);
      });
    }

    var dots = Array.prototype.slice.call(slider.querySelectorAll('[data-hero-dot]'));

    function show(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach(function (slide, slideIndex) {
        var active = slideIndex === current;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
        if (active) {
          slide.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
        }
      });
      dots.forEach(function (dot, dotIndex) {
        var active = dotIndex === current;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    function stopAuto() {
      if (timer) window.clearInterval(timer);
      timer = null;
    }

    function startAuto() {
      stopAuto();
      if (slides.length > 1) {
        timer = window.setInterval(function () { show(current + 1); }, 7000);
      }
    }

    if (prev) prev.addEventListener('click', function () { show(current - 1); startAuto(); });
    if (next) next.addEventListener('click', function () { show(current + 1); startAuto(); });
    dots.forEach(function (dot, index) {
      dot.addEventListener('click', function () { show(index); startAuto(); });
    });

    slider.addEventListener('mouseenter', stopAuto);
    slider.addEventListener('mouseleave', startAuto);
    slider.addEventListener('focusin', stopAuto);
    slider.addEventListener('focusout', startAuto);
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(current - 1); startAuto(); }
      if (e.key === 'ArrowRight') { show(current + 1); startAuto(); }
    });
    document.addEventListener('visibilitychange', function () {
      document.hidden ? stopAuto() : startAuto();
    });

    if (controls && slides.length < 2) controls.hidden = true;
    show(current);
    startAuto();
  }

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || !els.length) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Before / After slider ---------- */
  function initBeforeAfter() {
    document.querySelectorAll('.ba-slider').forEach(function (slider) {
      var afterImg = slider.querySelector('.ba-slider__img.after');
      var handle = slider.querySelector('.ba-slider__handle');
      if (!afterImg || !handle) return;
      var dragging = false;
      var value = 50;

      // Left-based positioning keeps the comparison behavior consistent in RTL and LTR.
      function setPercent(percent) {
        value = Math.max(0, Math.min(100, percent));
        handle.style.insetInlineStart = 'auto';
        handle.style.insetInlineEnd = 'auto';
        handle.style.left = value + '%';
        afterImg.style.clipPath = 'inset(0 0 0 ' + value + '%)';
        handle.setAttribute('aria-valuenow', String(Math.round(value)));
      }

      function setFromPointer(e) {
        var rect = slider.getBoundingClientRect();
        if (!rect.width) return;
        setPercent(((e.clientX - rect.left) / rect.width) * 100);
      }

      slider.addEventListener('pointerdown', function (e) {
        dragging = true;
        slider.setPointerCapture(e.pointerId);
        setFromPointer(e);
      });
      slider.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        setFromPointer(e);
        e.preventDefault();
      });
      slider.addEventListener('pointerup', function (e) {
        dragging = false;
        if (slider.hasPointerCapture(e.pointerId)) slider.releasePointerCapture(e.pointerId);
      });
      slider.addEventListener('pointercancel', function () { dragging = false; });
      handle.addEventListener('keydown', function (e) {
        var step = e.shiftKey ? 10 : 2;
        if (e.key === 'ArrowLeft') { setPercent(value - step); e.preventDefault(); }
        if (e.key === 'ArrowRight') { setPercent(value + step); e.preventDefault(); }
        if (e.key === 'Home') { setPercent(0); e.preventDefault(); }
        if (e.key === 'End') { setPercent(100); e.preventDefault(); }
      });

      setPercent(value);
    });
  }

  /* ---------- Works filter ---------- */
  function initFilter() {
    var buttons = document.querySelectorAll('[data-filter]');
    var cards = document.querySelectorAll('[data-category]');
    if (!buttons.length || !cards.length) return;

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter');
        buttons.forEach(function (button) {
          var active = button === btn;
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        cards.forEach(function (card) {
          var show = filter === 'all' || card.getAttribute('data-category') === filter;
          card.style.display = show ? '' : 'none';
          card.setAttribute('aria-hidden', show ? 'false' : 'true');
        });
      });
    });
  }

  /* ---------- Contact form (prototype guard) ---------- */
  function initForm() {
    var form = document.querySelector('.contact-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.form-note');
      if (note) {
        note.hidden = false;
        note.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      form.reset();
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    applyLang(getInitialLang());
    document.querySelectorAll('[data-lang-toggle]').forEach(function (btn) {
      btn.addEventListener('click', toggleLang);
    });
    initHeader();
    initNav();
    initHeroSlider();
    initReveal();
    initBeforeAfter();
    initFilter();
    initForm();
  });
})();
