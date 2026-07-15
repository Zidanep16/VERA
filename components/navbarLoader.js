// navbar-loader.js
(function() {
  // Configuration - customize these values
  const config = {
    logo: 'image.jpg',
    activePage: document.body.dataset.page || 'home',
    loginUrl: '#login',
    signupUrl: '#signup',
    links: [
      { id: 'home', label: 'Home', href: '#home' },
      { id: 'book-ride', label: 'Book Ride', href: '#book-ride' },
      { id: 'safety', label: 'Safety', href: '#safety' },
      { id: 'about', label: 'About', href: '#about' },
      { id: 'faq', label: 'FAQ', href: '#faq' },
      { id: 'contact', label: 'Contact', href: '#contact' }
    ]
  };

  // Build the navbar HTML
  function buildNavbar(config) {
    const linksHTML = config.links.map(link => `
      <li>
        <a href="${link.href}" class="navbar__link ${config.activePage === link.id ? 'is-active' : ''}">
          ${link.label}
        </a>
      </li>
    `).join('');

    return `
      <header class="navbar" id="navbar">
        <div class="navbar__inner">
          <a href="/" class="navbar__logo" aria-label="VERA home">
            <img src="${config.logo}" alt="VERA" class="navbar__logo-img">
          </a>
          <nav class="navbar__nav" id="navMenu" aria-label="Primary">
            <ul class="navbar__links">
              ${linksHTML}
            </ul>
            <div class="navbar__auth navbar__auth--mobile">
              <a href="${config.loginUrl}" class="btn btn--ghost">Login</a>
              <a href="${config.signupUrl}" class="btn btn--solid">Sign Up</a>
            </div>
          </nav>
          <div class="navbar__auth navbar__auth--desktop">
            <a href="${config.loginUrl}" class="btn btn--ghost">Login</a>
            <a href="${config.signupUrl}" class="btn btn--solid">Sign Up</a>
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
  }

  // Insert navbar at the start of body
  const navbarPlaceholder = document.getElementById('navbar-placeholder') || document.body;
  navbarPlaceholder.insertAdjacentHTML('afterbegin', buildNavbar(config));
})();