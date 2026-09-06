// navbar-loader.js
(function() {
  'use strict';

  function loadNavbar() {
    // Check if navbar already exists
    if (document.getElementById('navbar')) return;

    const navbarHTML = `
      <header class="navbar" id="navbar">
        <div class="navbar__inner">
          <a href="../frontend/index.html" class="navbar__logo" aria-label="VERA home">
            <span class="navbar__logo-img navbar__logo-img--text">VERA</span>
          </a>

          <nav class="navbar__nav" id="navMenu" aria-label="Primary">
            <ul class="navbar__links">
              <li><a href="../frontend/index.html" class="navbar__link" data-page="home">Home</a></li>
              <li><a href="driverDashboard.html" class="navbar__link" data-page="dashboard">Dashboard</a></li>
              <li><a href="bookRide.html" class="navbar__link" data-page="book-ride">Book Ride</a></li>
              <li><a href="safety.html" class="navbar__link" data-page="safety">Safety</a></li>
              <li><a href="../frontend/faq.html" class="navbar__link" data-page="faq">FAQ</a></li>
              <li><a href="terms.html" class="navbar__link" data-page="terms">Terms</a></li>
            </ul>
          </nav>

          <button class="navbar__toggle" id="navToggle" aria-label="Toggle menu" aria-expanded="false" aria-controls="navMenu">
            <span class="navbar__bar"></span>
            <span class="navbar__bar"></span>
            <span class="navbar__bar"></span>
          </button>
          <a href="driverProfile.html" class="navbar__profile" aria-label="Profile" title="Profile">
            <svg class="navbar__profile-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="8" r="4"></circle>
              <path d="M4 21a8 8 0 0 1 16 0"></path>
            </svg>
          </a>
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