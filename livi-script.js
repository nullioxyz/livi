/* ==========================================================================
   LiVi — Lidiana & Vincenzo · shared interactions
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function () {

  /* ---- Nav: scrolled state + mobile burger ---- */
  var nav = document.querySelector('.site-nav');
  var burger = document.querySelector('.nav-burger');

  function onScroll() {
    if (!nav) return;
    if (window.scrollY > 40) {
      nav.classList.add('is-scrolled');
    } else {
      nav.classList.remove('is-scrolled');
    }
    toggleScrollTop();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (burger) {
    burger.addEventListener('click', function () {
      document.body.classList.toggle('nav-open');
    });
  }

  document.querySelectorAll('.nav-links a').forEach(function (link) {
    link.addEventListener('click', function () {
      document.body.classList.remove('nav-open');
    });
  });

  /* ---- Scroll to top ---- */
  var scrollTopBtn = document.querySelector('.scroll-top');
  function toggleScrollTop() {
    if (!scrollTopBtn) return;
    if (window.scrollY > 500) {
      scrollTopBtn.classList.add('is-visible');
    } else {
      scrollTopBtn.classList.remove('is-visible');
    }
  }
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---- Hero background crossfade slider ---- */
  var heroEl = document.querySelector('.hero');
  var slides = document.querySelectorAll('.hero-slide');
  if (heroEl && slides.length > 1) {
    var isManual = heroEl.classList.contains('hero--manual');
    var current = 0;
    var slideDuration = 5500;
    var dots = document.querySelectorAll('.hero-dots button');
    var counterEl = document.querySelector('.hero-counter .current');
    var progressEl = document.querySelector('.hero-progress span');
    var prevArrow = document.querySelector('.hero-arrow.prev');
    var nextArrow = document.querySelector('.hero-arrow.next');
    var linkBtn = document.querySelector('.hero-meta [data-slide-link]');
    var timer = null;

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    function updateSlideLink() {
      if (!linkBtn) return;
      var href = slides[current].getAttribute('data-link');
      var label = slides[current].getAttribute('data-link-label');
      if (href) linkBtn.setAttribute('href', href);
      if (label) linkBtn.textContent = label;
    }

    function goToSlide(i) {
      slides[current].classList.remove('is-active');
      if (dots[current]) dots[current].classList.remove('is-active');
      current = (i + slides.length) % slides.length;
      slides[current].classList.add('is-active');
      if (dots[current]) dots[current].classList.add('is-active');
      if (counterEl) counterEl.textContent = pad(current + 1);
      updateSlideLink();
      restartProgress();
    }

    function restartProgress() {
      if (!progressEl) return;
      progressEl.style.transition = 'none';
      progressEl.style.width = '0%';
      // force reflow so the transition restarts cleanly
      void progressEl.offsetWidth;
      progressEl.style.transition = 'width ' + slideDuration + 'ms linear';
      progressEl.style.width = '100%';
    }

    function nextSlide() { goToSlide(current + 1); }

    function manualGo(i) {
      clearInterval(timer);
      goToSlide(i);
      if (!isManual) timer = setInterval(nextSlide, slideDuration);
    }

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () { manualGo(i); });
    });

    if (nextArrow) nextArrow.addEventListener('click', function () { manualGo(current + 1); });
    if (prevArrow) prevArrow.addEventListener('click', function () { manualGo(current - 1); });

    document.addEventListener('keydown', function (e) {
      if (document.body.classList.contains('lightbox-open')) return;
      if (e.key === 'ArrowRight') manualGo(current + 1);
      if (e.key === 'ArrowLeft') manualGo(current - 1);
    });

    updateSlideLink();

    /* If the active slide has its own scrollable text block
       (.screen-panel-inner, used on Biografia), only treat a wheel/swipe
       gesture as "change slide" once that text is already scrolled to the
       edge in that direction — otherwise let it scroll the text normally. */
    function atScrollBoundary(dir) {
      var scrollEl = slides[current].querySelector('.screen-panel-inner');
      if (!scrollEl) return true;
      if (dir > 0) return scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 2;
      return scrollEl.scrollTop <= 2;
    }

    if (isManual) {
      /* Wheel/trackpad: one notch = one slide, with a cooldown so a single
         scroll gesture doesn't fire through several slides at once. */
      var wheelLocked = false;
      heroEl.addEventListener('wheel', function (e) {
        var dir = e.deltaY > 0 ? 1 : -1;
        if (!atScrollBoundary(dir)) return; // let inner text scroll instead
        e.preventDefault();
        if (wheelLocked || Math.abs(e.deltaY) < 6) return;
        wheelLocked = true;
        manualGo(current + dir);
        setTimeout(function () { wheelLocked = false; }, 850);
      }, { passive: false });
    } else {
      restartProgress();
      timer = setInterval(nextSlide, slideDuration);
    }

    /* Touch swipe for mobile — works on every hero slider (autoplay pages
       included), and on manual pages it respects inner text scrolling.
       touchmove is registered non-passive so we can preventDefault() once a
       vertical drag is clearly underway — otherwise some mobile browsers
       hijack the gesture for pull-to-refresh / rubber-band overscroll and
       touchend never gets a chance to fire the slide change. */
    var touchStartY = null;
    var touchStartX = null;
    var touchClaimed = false;
    heroEl.addEventListener('touchstart', function (e) {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      touchClaimed = false;
    }, { passive: true });
    heroEl.addEventListener('touchmove', function (e) {
      if (touchStartY === null) return;
      var dy = touchStartY - e.touches[0].clientY;
      var dx = touchStartX - e.touches[0].clientX;
      if (!touchClaimed && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        touchClaimed = true;
      }
      if (touchClaimed) e.preventDefault();
    }, { passive: false });
    heroEl.addEventListener('touchend', function (e) {
      if (touchStartY === null) return;
      var dy = touchStartY - e.changedTouches[0].clientY;
      var dir = dy > 0 ? 1 : -1;
      if (Math.abs(dy) > 40 && atScrollBoundary(dir)) manualGo(current + dir);
      touchStartY = null;
      touchStartX = null;
      touchClaimed = false;
    }, { passive: true });
  }

  /* ---- Hero zoom: opens the current slide's photo in the light gallery
     modal (background-image slides have no real <img>, so this reads the
     slide's data-zoom-src instead). Prev/next cycle through every slide's
     photo, independent of the background slider underneath. ---- */
  var zoomBtn = document.querySelector('.hero-zoom');
  var zoomBox = document.querySelector('.lightbox');
  if (zoomBtn && zoomBox && slides.length) {
    var zoomImg = zoomBox.querySelector('img');
    var zoomCount = zoomBox.querySelector('.lightbox-count');
    var zoomClose = zoomBox.querySelector('.lightbox-close');
    var zoomPrev = zoomBox.querySelector('.lightbox-prev');
    var zoomNext = zoomBox.querySelector('.lightbox-next');
    var zoomIndex = 0;

    function updateZoom() {
      var s = slides[zoomIndex];
      zoomImg.src = s.getAttribute('data-zoom-src') || '';
      zoomImg.alt = s.getAttribute('data-zoom-title') || '';
      if (zoomCount) zoomCount.textContent = (zoomIndex + 1) + ' / ' + slides.length;
    }

    function openZoom(i) {
      zoomIndex = i;
      updateZoom();
      zoomBox.classList.add('is-open');
      document.body.classList.add('lightbox-open');
      document.documentElement.style.overflow = 'hidden';
    }

    function closeZoom() {
      zoomBox.classList.remove('is-open');
      document.body.classList.remove('lightbox-open');
      document.documentElement.style.overflow = '';
    }

    zoomBtn.addEventListener('click', function () {
      var activeIndex = 0;
      for (var i = 0; i < slides.length; i++) {
        if (slides[i].classList.contains('is-active')) { activeIndex = i; break; }
      }
      openZoom(activeIndex);
    });

    if (zoomClose) zoomClose.addEventListener('click', closeZoom);
    zoomBox.addEventListener('click', function (e) {
      if (e.target === zoomBox) closeZoom();
    });
    if (zoomPrev) {
      zoomPrev.addEventListener('click', function () {
        zoomIndex = (zoomIndex - 1 + slides.length) % slides.length;
        updateZoom();
      });
    }
    if (zoomNext) {
      zoomNext.addEventListener('click', function () {
        zoomIndex = (zoomIndex + 1) % slides.length;
        updateZoom();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (!zoomBox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeZoom();
      if (e.key === 'ArrowLeft' && zoomPrev) zoomPrev.click();
      if (e.key === 'ArrowRight' && zoomNext) zoomNext.click();
    });

    /* Swipe left/right inside the modal on mobile — the on-screen arrows
       are desktop-only (hidden under 768px), so touch is the only way to
       move between photos there. Non-passive touchmove claims the gesture
       once a horizontal drag is clear, so the browser doesn't try to treat
       it as a back/forward navigation swipe or let it fall through. */
    var zoomTouchStartX = null;
    var zoomTouchStartY = null;
    var zoomTouchClaimed = false;
    zoomBox.addEventListener('touchstart', function (e) {
      zoomTouchStartX = e.touches[0].clientX;
      zoomTouchStartY = e.touches[0].clientY;
      zoomTouchClaimed = false;
    }, { passive: true });
    zoomBox.addEventListener('touchmove', function (e) {
      if (zoomTouchStartX === null) return;
      var dx = zoomTouchStartX - e.touches[0].clientX;
      var dy = zoomTouchStartY - e.touches[0].clientY;
      if (!zoomTouchClaimed && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        zoomTouchClaimed = true;
      }
      if (zoomTouchClaimed) e.preventDefault();
    }, { passive: false });
    zoomBox.addEventListener('touchend', function (e) {
      if (zoomTouchStartX === null) return;
      var dx = zoomTouchStartX - e.changedTouches[0].clientX;
      if (Math.abs(dx) > 40) {
        if (dx > 0) { zoomIndex = (zoomIndex + 1) % slides.length; } else { zoomIndex = (zoomIndex - 1 + slides.length) % slides.length; }
        updateZoom();
      }
      zoomTouchStartX = null;
      zoomTouchStartY = null;
      zoomTouchClaimed = false;
    }, { passive: true });
  }

  /* ---- Language toggle (IT / EN panels) ---- */
  document.querySelectorAll('.lang-toggle').forEach(function (toggle) {
    var buttons = toggle.querySelectorAll('button');
    var group = toggle.getAttribute('data-lang-group');
    var panels = document.querySelectorAll('[data-lang-panel="' + group + '"]');

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = btn.getAttribute('data-lang');
        buttons.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        panels.forEach(function (p) {
          p.classList.toggle('is-active', p.getAttribute('data-lang') === lang);
        });
      });
    });
  });

  /* ---- Lightbox gallery ---- */
  var galleryLinks = Array.prototype.slice.call(document.querySelectorAll('.gallery-link'));
  var lightbox = document.querySelector('.lightbox');

  if (galleryLinks.length && lightbox) {
    var lightboxImg = lightbox.querySelector('img');
    var countEl = lightbox.querySelector('.lightbox-count');
    var closeBtn = lightbox.querySelector('.lightbox-close');
    var prevBtn = lightbox.querySelector('.lightbox-prev');
    var nextBtn = lightbox.querySelector('.lightbox-next');
    var index = 0;

    function openLightbox(i) {
      index = i;
      updateLightbox();
      lightbox.classList.add('is-open');
      document.body.classList.add('lightbox-open');
      document.documentElement.style.overflow = 'hidden';
    }

    function updateLightbox() {
      var link = galleryLinks[index];
      lightboxImg.src = link.getAttribute('href');
      lightboxImg.alt = link.getAttribute('data-title') || '';
      if (countEl) {
        countEl.textContent = (index + 1) + ' / ' + galleryLinks.length;
      }
    }

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      document.body.classList.remove('lightbox-open');
      document.documentElement.style.overflow = '';
    }

    galleryLinks.forEach(function (link, i) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        openLightbox(i);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        index = (index - 1 + galleryLinks.length) % galleryLinks.length;
        updateLightbox();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        index = (index + 1) % galleryLinks.length;
        updateLightbox();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft' && prevBtn) prevBtn.click();
      if (e.key === 'ArrowRight' && nextBtn) nextBtn.click();
    });
  }

  /* ---- Contact form (front-end only demo) ---- */
  var form = document.querySelector('.contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.form-note');
      if (note) {
        note.classList.add('is-visible');
      }
      form.reset();
    });
  }

  /* ---- Reveal on scroll ---- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { io.observe(el); });
  }
});
