// navbar-loader.js
(function() {
  'use strict';

  function loadNavbar() {
    // Check if navbar already exists
    if (document.getElementById('navbar')) return;

    const navbarHTML = `
      <header class="navbar" id="navbar">
        <div class="navbar__inner">
          <a href="../index.html" class="navbar__logo" aria-label="VERA home">
            <span style="font-weight:700; font-size:1.6rem; color:#6C3FC5;">VERA</span>
          </a>

          <nav class="navbar__nav" id="navMenu" aria-label="Primary">
            <ul class="navbar__links">
              <li><a href="../index.html" class="navbar__link" data-page="home">Home</a></li>
              <li><a href="driverDashboard.html" class="navbar__link" data-page="dashboard">Dashboard</a></li>
              <li><a href="bookRide.html" class="navbar__link" data-page="book-ride">Book Ride</a></li>
              <li><a href="safety.html" class="navbar__link" data-page="safety">Safety</a></li>
              <li><a href="faq.html" class="navbar__link" data-page="faq">FAQ</a></li>
              <li><a href="terms.html" class="navbar__link" data-page="terms">Terms</a></li>
            </ul>

            <div class="navbar__auth navbar__auth--mobile">
              <a href="login.html" class="btn btn--ghost">Login</a>
              <a href="signup.html" class="btn btn--solid">Sign Up</a>
            </div>
          </nav>

          <div class="navbar__auth navbar__auth--desktop">
            <a href="login.html" class="btn btn--ghost">Login</a>
            <a href="signup.html" class="btn btn--solid">Sign Up</a>
          </div>

          <button class="navbar__toggle" id="navToggle" aria-label="Toggle menu" aria-expanded="false" aria-controls="navMenu">
            <span class="navbar__bar"></span>
            <span class="navbar__bar"></span>
            <span class="navbar__bar"></span>
          </button>
        </div>
      </header>
      <div class="navbar__overlay" id="navOverlay"></div>
    `;

    // Insert at the top of body
    document.body.insertAdjacentHTML('afterbegin', navbarHTML);

    // Set active link based on current page
    const currentPage = window.location.pathname.split('/').pop().replace('.html', '') || 'index';
    const pageMap = {
      'index': 'home',
      'driverDashboard': 'dashboard',
      'bookRide': 'book-ride',
      'safety': 'safety',
      'faq': 'faq',
      'terms': 'terms',
      'privacyPolicy': 'privacy',
      'earnings': 'earnings'
    };

    const activePage = pageMap[currentPage] || 'home';
    document.querySelectorAll('.navbar__link').forEach(link => {
      link.classList.remove('is-active');
      if (link.dataset.page === activePage) {
        link.classList.add('is-active');
      }
    });

    // Initialize navbar functionality
    initNavbar();
  }

  function initNavbar() {
    const navbar = document.getElementById('navbar');
    const toggle = document.getElementById('navToggle');
    const menu = document.getElementById('navMenu');
    const overlay = document.getElementById('navOverlay');

    if (!navbar || !toggle || !menu || !overlay) return;

    function openMenu() {
      menu.classList.add('is-open');
      overlay.classList.add('is-visible');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }

    function closeMenu() {
      menu.classList.remove('is-open');
      overlay.classList.remove('is-visible');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    toggle.addEventListener('click', function() {
      menu.classList.contains('is-open') ? closeMenu() : openMenu();
    });

    overlay.addEventListener('click', closeMenu);

    document.querySelectorAll('.navbar__link').forEach(function(link) {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', function() {
      if (window.innerWidth > 900) closeMenu();
    });

    // Scroll shadow
    function handleScroll() {
      navbar.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
  }

  // Load navbar when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadNavbar);
  } else {
    loadNavbar();
  }

})();