(function () {
  'use strict';

  var currentPage = window.location.pathname.split('/').pop() || 'index.html';
  var isLoggedIn = Boolean(localStorage.getItem('veraCurrentUser'));

  if (currentPage === 'login.html') {
    if (isLoggedIn) window.location.replace('index.html');
    return;
  }

  if (!isLoggedIn) window.location.replace('login.html');
})();
