// ===================================================================
// VERA Navbar — mobile menu, scroll shadow, active link state
// ===================================================================

document.addEventListener('DOMContentLoaded', function () {

  // Grab all the elements the script needs to control
  var navbar   = document.getElementById('navbar');    // the fixed header bar (for scroll shadow)
  var toggle   = document.getElementById('navToggle');  // the hamburger button
  var menu     = document.getElementById('navMenu');    // the nav panel that slides in/out on mobile
  var overlay  = document.getElementById('navOverlay'); // the dark backdrop shown behind the open menu
  var links    = menu ? menu.querySelectorAll('.navbar__link') : []; // all nav <a> links, used for close-on-click + active state

  // If any required element is missing, abort gracefully (prevents errors
  // when the script loads before the navbar HTML has been injected).
  if (!navbar || !toggle || !menu || !overlay) return;

  // ---------------------------------------------------------------
  // Mobile menu open/close
  // ---------------------------------------------------------------

  // Slide the menu into view, show the overlay, and lock page scroll
  function openMenu() {
    menu.classList.add('is-open');
    overlay.classList.add('is-visible');
    toggle.setAttribute('aria-expanded', 'true'); // tells screen readers + triggers the X icon animation
    document.body.style.overflow = 'hidden';       // stop the page scrolling behind the open menu
  }

  // Slide the menu back off-screen, hide the overlay, restore scroll
  function closeMenu() {
    menu.classList.remove('is-open');
    overlay.classList.remove('is-visible');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = ''; // give scrolling back to the page
  }

  // Flip between open/closed depending on current state
  function toggleMenu() {
    var isOpen = menu.classList.contains('is-open');
    isOpen ? closeMenu() : openMenu();
  }

  // Hamburger icon click -> toggle the menu
  toggle.addEventListener('click', toggleMenu);

  // Clicking the dark backdrop counts as "close the menu"
  overlay.addEventListener('click', closeMenu);

  // Tapping any nav link closes the mobile menu (useful for single-page anchor links,
  // so the menu doesn't stay open after the user has already navigated)
  links.forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  // Pressing Escape closes the menu — standard accessibility expectation
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  // If the window is resized back up past the mobile breakpoint (900px)
  // while the menu is open, close it — prevents a stuck open panel
  // when someone rotates a tablet or resizes a desktop browser window
  window.addEventListener('resize', function () {
    if (window.innerWidth > 900) closeMenu();
  });

  // ---------------------------------------------------------------
  // Fixed navbar shadow on scroll
  // ---------------------------------------------------------------

  // Add a subtle drop shadow once the page has scrolled a little,
  // so the fixed navbar visually separates from the content beneath it
  function handleScroll() {
    if (window.scrollY > 8) {
      navbar.classList.add('is-scrolled');
    } else {
      navbar.classList.remove('is-scrolled');
    }
  }
  handleScroll(); // run once on load in case the page is already scrolled (e.g. anchor link on load)
  window.addEventListener('scroll', handleScroll, { passive: true }); // passive = smoother scroll performance

  // ---------------------------------------------------------------
  // Active link highlighting
  // ---------------------------------------------------------------

  // When a link is clicked, mark it as the active one and clear the
  // "active" state from every other link (simple single-page indicator)
  links.forEach(function (link) {
    link.addEventListener('click', function () {
      links.forEach(function (l) { l.classList.remove('is-active'); });
      link.classList.add('is-active');
    });
  });

});