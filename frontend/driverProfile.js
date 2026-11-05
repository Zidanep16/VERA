(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const token = localStorage.getItem('veraToken');

  let driverId = null;
  let online = false;
  let allRides = [];

  const $ = (id) => document.getElementById(id);
  const show = (selector, visible) =>
    document.querySelectorAll(selector).forEach((el) => { el.hidden = !visible; });
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => `R${Number(n || 0).toFixed(2)}`;

  $('bannerEarningsBtn').addEventListener('click', () => { window.location.href = 'earnings.html'; });
  $('logoutNavBtn').addEventListener('click', () => {
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.href = 'login.html';
  });

  // ============================================================
  // GPS tracking - same real logic as driverDashboard.js. It only runs
  // while a driver page is open, so this page keeps it going while ONLINE.
  // ============================================================
  let watchId = null;
  let lastSentAt = 0;
  function startLocationWatch() {
    if (!navigator.geolocation || watchId !== null) return;
    watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const now = Date.now();
        if (now - lastSentAt < 10000) return;
        lastSentAt = now;
        if (!token || !driverId) return;
        await fetch(
          `${API_BASE_URL}/api/drivers/${driverId}/location?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}`,
          { method: 'PUT', headers: { 'Authorization': `Bearer ${token}` } }
        );
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  }
  function stopLocationWatch() {
    if (watchId !== null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
  }

  // ============================================================
  // Driver status - real PUT /api/drivers/{id}/status
  // ============================================================
  function updateStatusUI(isOnline, rawStatus) {
    online = isOnline;
    $('statusOnlineMark').textContent = isOnline ? '✓' : '';
    $('statusOfflineMark').textContent = isOnline ? '' : '✓';
    $('statusOnlineBtn').classList.toggle('selected', isOnline);
    $('statusOfflineBtn').classList.toggle('selected', !isOnline);
    const label = rawStatus === 'ON_TRIP' ? 'On trip' : (isOnline ? 'Online' : 'Offline');
    $('current-status').textContent = `Current status: ${label}`;
  }

  async function setDriverStatus(status) {
    $('statusFeedback').textContent = '';
    try {
      const response = await fetch(`${API_BASE_URL}/api/drivers/${driverId}/status?status=${status}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        // 403 = account not verified yet: show the server's explanation.
        let data = {};
        try { data = await response.json(); } catch (e) { /* ignore */ }
        throw new Error(response.status === 403 && data.message ? data.message : 'failed');
      }
      return true;
    } catch (err) {
      $('statusFeedback').textContent = err.message !== 'failed' ? err.message : "Couldn't change your status. Please try again.";
      $('statusFeedback').className = 'field-feedback invalid';
      return false;
    }
  }
  $('statusOnlineBtn').addEventListener('click', async () => {
    if (!driverId || online) return;
    if (await setDriverStatus('ONLINE')) { updateStatusUI(true, 'ONLINE'); startLocationWatch(); }
  });
  $('statusOfflineBtn').addEventListener('click', async () => {
    if (!driverId || !online) return;
    if (await setDriverStatus('OFFLINE')) { updateStatusUI(false, 'OFFLINE'); stopLocationWatch(); }
  });

  // ============================================================
  // Ride history - real data from GET /api/rides/driver/{id}
  // ============================================================
  function withinPeriod(ride, period) {
    if (!ride.completedAt) return false;
    const completed = new Date(ride.completedAt);
    const now = new Date();
    const msPerDay = 24 * 60 * 60 * 1000;
    if (period === 'Daily') return completed.toDateString() === now.toDateString();
    if (period === 'Weekly') return (now - completed) <= 7 * msPerDay;
    if (period === 'Monthly') return (now - completed) <= 31 * msPerDay;
    return false;
  }

  function renderHistory(period) {
    const rides = allRides.filter((r) => r.status === 'COMPLETED' && withinPeriod(r, period));
    $('historyHint').textContent = period === 'Daily' ? "Showing today's completed rides."
      : period === 'Weekly' ? 'Showing the last 7 days of completed rides.'
      : 'Showing the last 31 days of completed rides.';
    $('profile-history-dropdown').innerHTML = rides.length === 0
      ? '<p class="muted">No completed rides in this period yet.</p>'
      : rides.slice(0, 10).map((r) => `
        <div class="history-row">
          <div><strong>${escapeHtml(r.pickupAddress)}</strong> &rarr; <strong>${escapeHtml(r.dropoffAddress)}</strong></div>
          <div class="muted">${new Date(r.completedAt).toLocaleString()} &middot; ${money(r.finalPrice ?? r.estimatedPrice)}</div>
        </div>`).join('');
  }

  document.querySelectorAll('.history-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.history-tab').forEach((t) => t.classList.remove('selected'));
      tab.classList.add('selected');
      renderHistory(tab.dataset.historyPeriod);
    });
  });

  // ============================================================
  // Load the real profile
  // ============================================================
  async function load() {
    if (!token) { window.location.href = 'login.html'; return; }
    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!meResponse.ok) throw new Error('Session expired');
      const me = await meResponse.json();

      const name = me.fullName || me.name || me.email || 'VERA user';
      const initials = name.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '?';
      const role = String(me.role || '').replace('ROLE_', '');
      const isDriver = role === 'DRIVER';

      $('profileWelcomeName').textContent = name;
      $('profile-fullname').textContent = name;
      $('profile-email').textContent = me.email || '--';
      $('bannerInitials').textContent = initials;
      $('profileInitials').textContent = initials;
      $('profileRoleLabel').textContent = isDriver ? 'VERA Driver' : (role === 'ADMIN' ? 'VERA Admin' : 'VERA Passenger');
      $('navHome').href = isDriver ? 'driverDashboard.html' : 'bookRide.html';

      if (!isDriver) {
        // prototype.css hides .driver-only and shows .passenger-only via this class
        $('screen-profile').classList.add('passenger-profile');
        show('.passenger-only', role === 'PASSENGER');
        show('.banner-earnings', false);
        return;
      }

      const driverResponse = await fetch(`${API_BASE_URL}/api/drivers/user/${me.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!driverResponse.ok) {
        $('profileLoadError').textContent = 'No driver profile yet - complete your vehicle registration first.';
        $('profileLoadError').hidden = false;
        return;
      }
      const driver = await driverResponse.json();
      driverId = driver.id;
      show('.driver-only', true);

      const verified = driver.user && driver.user.verified;
      document.querySelector('.profile-row.driver-only').hidden = false;
      $('profile-verified').textContent = verified ? 'Verified' : 'Not verified yet';
      $('profile-approval').textContent = driver.approved ? 'Approved' : 'Pending admin approval';
      $('profile-phone').textContent = (driver.user && driver.user.phone) || 'Not added';
      $('profile-driver-license').textContent = driver.licenseNumber || 'Not added';
      $('profile-license').textContent = driver.registrationNumber || '--';
      $('profile-colour').textContent = driver.vehicleColor || '--';
      $('profile-model').textContent =
        [driver.vehicleMake, driver.vehicleModel, driver.vehicleYear].filter(Boolean).join(' ') || '--';
      if (driver.rating != null) $('statRating').textContent = Number(driver.rating).toFixed(1);

      updateStatusUI(driver.status === 'ONLINE' || driver.status === 'ON_TRIP', driver.status);
      if (driver.status === 'ONLINE' || driver.status === 'ON_TRIP') startLocationWatch();

      const ridesResponse = await fetch(`${API_BASE_URL}/api/rides/driver/${driverId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (ridesResponse.ok) {
        allRides = await ridesResponse.json();
        const completed = allRides.filter((r) => r.status === 'COMPLETED');
        const totalKm = completed.reduce((sum, r) => sum + (r.distanceKm || 0), 0);
        const totalEarned = completed.reduce((sum, r) => sum + (r.finalPrice ?? r.estimatedPrice ?? 0), 0);
        $('statTrips').textContent = completed.length;
        $('statDistance').textContent = totalKm > 0 ? `${totalKm.toFixed(1)} km` : '--';
        $('profileTotalEarnings').textContent = money(totalEarned);
        renderHistory('Daily');
      }
    } catch (err) {
      $('profileLoadError').hidden = false;
    }
  }
  load();
})();
