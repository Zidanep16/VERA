// Shared session helper + page guard.
//
//  * Exposes window.VeraSession (token, role, home page for that role).
//  * Protected pages: logged-out visitors are sent to login.html.
//  * login.html: if already logged in, jump straight to the user's home page.
//  * index.html is the PUBLIC landing page - it is never redirected.
(function () {
  'use strict';

  var token = localStorage.getItem('veraToken');

  // The JWT payload carries the account role (see backend JwtService).
  function roleFromToken() {
    if (!token) return null;
    try {
      var payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return String(payload.role || '').replace('ROLE_', '') || null;
    } catch (e) {
      return null;
    }
  }

  // Where each kind of account starts after logging in.
  function homeFor(role) {
    var r = String(role || '').replace('ROLE_', '');
    if (r === 'ADMIN') return 'admin.html';
    return r === 'DRIVER' ? 'driverDashboard.html' : 'bookRide.html';
  }

  window.VeraSession = {
    token: token,
    isLoggedIn: Boolean(token),
    role: roleFromToken(),
    homeFor: homeFor,
    home: function () { return homeFor(roleFromToken()); }
  };

  var currentPage = window.location.pathname.split('/').pop() || 'index.html';

  if (currentPage === 'index.html') return;               // public landing page

  if (currentPage === 'login.html') {
    if (token) window.location.replace(homeFor(roleFromToken()));
    return;
  }

  if (!token) window.location.replace('login.html');
})();
