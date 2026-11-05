// Shared header/nav wiring for the rebuilt prototype-style pages (faq, legal,
// safety, verification). Fills in real data if these elements exist:
//   #bannerName, #bannerInitials   - name + initials from GET /api/users/me
//   #navHome                       - Home link by role (driver / passenger)
//   #bannerEarningsBtn, #bannerToday - drivers only: today's real earnings
//   #logoutNavBtn                  - logs out
// No-op for any element that isn't on the page.
(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const token = localStorage.getItem('veraToken');
  const $ = (id) => document.getElementById(id);
  const auth = { headers: { 'Authorization': `Bearer ${token}` } };

  const logout = $('logoutNavBtn');
  if (logout) logout.addEventListener('click', () => {
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.href = 'login.html';
  });
  const earningsBtn = $('bannerEarningsBtn');
  if (earningsBtn) earningsBtn.addEventListener('click', () => { window.location.href = 'earnings.html'; });

  async function load() {
    if (!token) return;
    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, auth);
      if (!meResponse.ok) return;
      const me = await meResponse.json();
      const name = me.fullName || me.name || me.email || 'VERA user';
      if ($('bannerName')) $('bannerName').textContent = name;
      if ($('bannerInitials')) {
        $('bannerInitials').textContent =
          name.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '?';
      }
      const isDriver = String(me.role || '').replace('ROLE_', '') === 'DRIVER';
      if ($('navHome')) $('navHome').href = isDriver ? 'driverDashboard.html' : 'bookRide.html';
      if (!isDriver || !earningsBtn) return;

      const driverResponse = await fetch(`${API_BASE_URL}/api/drivers/user/${me.id}`, auth);
      if (!driverResponse.ok) return;
      const driver = await driverResponse.json();
      earningsBtn.hidden = false;
      const ridesResponse = await fetch(`${API_BASE_URL}/api/rides/driver/${driver.id}`, auth);
      if (!ridesResponse.ok) return;
      const now = new Date();
      const total = (await ridesResponse.json())
        .filter((r) => r.status === 'COMPLETED' && r.completedAt &&
          new Date(r.completedAt).toDateString() === now.toDateString())
        .reduce((s, r) => s + (r.finalPrice ?? r.estimatedPrice ?? 0), 0);
      if ($('bannerToday')) $('bannerToday').textContent = `R${total.toFixed(2)}`;
    } catch (err) { /* non-fatal - the page works without banner data */ }
  }
  load();
})();
