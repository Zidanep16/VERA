// VERA public landing page: carousel + login-aware buttons.
(function () {
  'use strict';

  // ---------- Login-aware UI ----------
  // auth-guard.js (loaded first) provides window.VeraSession.
  var session = window.VeraSession || { isLoggedIn: false, home: function () { return 'login.html'; } };

  document.querySelectorAll('[data-auth="in"]').forEach(function (el) { el.hidden = !session.isLoggedIn; });
  document.querySelectorAll('[data-auth="out"]').forEach(function (el) { el.hidden = session.isLoggedIn; });
  document.querySelectorAll('[data-open-app]').forEach(function (el) { el.href = session.home(); });

  function logout(event) {
    if (event) event.preventDefault();
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.reload();
  }
  var navLogout = document.getElementById('landingLogout');
  var footerLogout = document.getElementById('footerLogout');
  if (navLogout) navLogout.addEventListener('click', logout);
  if (footerLogout) footerLogout.addEventListener('click', logout);

  // ---------- Carousel ----------
  var slidesEl = document.getElementById('slides');
  if (!slidesEl) return;

  var slides = Array.prototype.slice.call(slidesEl.querySelectorAll('.slide'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('#dots .dot'));
  var current = 0;
  var timer = null;

  // If an image ever fails to load, hide the broken-image icon and keep a tidy placeholder.
  slides.forEach(function (slide) {
    var img = slide.querySelector('img');
    if (!img) return;
    function failed() { img.classList.add('img-failed'); slide.classList.add('no-img'); }
    img.addEventListener('error', failed);
    if (img.complete && img.naturalWidth === 0) failed();
  });

  function show(index) {
    current = (index + slides.length) % slides.length;
    slidesEl.style.transform = 'translateX(-' + (current * 100) + '%)';
    dots.forEach(function (dot, i) { dot.classList.toggle('active', i === current); });
  }

  function restartTimer() {
    clearInterval(timer);
    // Respect people who prefer reduced motion: no auto-advance.
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(function () { show(current + 1); }, 5000);
  }

  document.getElementById('prevSlide').addEventListener('click', function () { show(current - 1); restartTimer(); });
  document.getElementById('nextSlide').addEventListener('click', function () { show(current + 1); restartTimer(); });
  dots.forEach(function (dot) {
    dot.addEventListener('click', function () { show(Number(dot.dataset.slide)); restartTimer(); });
  });

  // Swipe on phones
  var touchStartX = 0;
  slidesEl.addEventListener('touchstart', function (e) { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
  slidesEl.addEventListener('touchend', function (e) {
    var delta = e.changedTouches[0].screenX - touchStartX;
    if (delta < -50) { show(current + 1); restartTimer(); }
    if (delta > 50) { show(current - 1); restartTimer(); }
  }, { passive: true });

  show(0);
  restartTimer();
})();
