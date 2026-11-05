(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const token = localStorage.getItem('veraToken');
  const $ = (id) => document.getElementById(id);
  const money = (n) => `R${Number(n || 0).toFixed(2)}`;
  const amountOf = (r) => r.finalPrice ?? r.estimatedPrice ?? 0;
  const MS_DAY = 24 * 60 * 60 * 1000;
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const auth = { headers: { 'Authorization': `Bearer ${token}` } };

  document.querySelectorAll('.menu-logout').forEach((btn) => btn.addEventListener('click', () => {
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.href = 'login.html';
  }));
  $('bannerEarningsBtn').addEventListener('click', () => { window.location.href = 'earnings.html'; });

  function showError(message) {
    $('menuError').textContent = message;
    $('menuError').hidden = false;
  }

  // ============================================================
  // DRIVER layout
  // ============================================================
  async function loadDriver(me, name, initials) {
    $('driverMenuBanner').hidden = false;
    $('driverMenu').hidden = false;
    $('driverMenuName').textContent = name;
    $('driverMenuInitials').textContent = initials;

    const driverResponse = await fetch(`${API_BASE_URL}/api/drivers/user/${me.id}`, auth);
    if (!driverResponse.ok) {
      $('menuRatingSummary').textContent = 'No driver profile yet - complete your vehicle registration first.';
      return;
    }
    const driver = await driverResponse.json();

    // Earnings summary - same maths as earnings.js / driverDashboard.js
    const ridesResponse = await fetch(`${API_BASE_URL}/api/rides/driver/${driver.id}`, auth);
    if (ridesResponse.ok) {
      const completed = (await ridesResponse.json()).filter((r) => r.status === 'COMPLETED' && r.completedAt);
      const now = new Date();
      const sum = (list) => list.reduce((s, r) => s + amountOf(r), 0);
      const today = sum(completed.filter((r) => new Date(r.completedAt).toDateString() === now.toDateString()));
      $('menuDaily').textContent = money(today);
      $('bannerToday').textContent = money(today);
      $('menuWeekly').textContent = money(sum(completed.filter((r) => (now - new Date(r.completedAt)) <= 7 * MS_DAY)));
      $('menuMonthly').textContent = money(sum(completed.filter((r) => (now - new Date(r.completedAt)) <= 31 * MS_DAY)));
    }

    // Ratings & reviews - real ratings other users gave this driver
    const ratingResponse = await fetch(`${API_BASE_URL}/api/ratings/received-by/${me.id}`, auth);
    if (!ratingResponse.ok) {
      $('menuRatingSummary').textContent = driver.rating != null ? `Rating: ${Number(driver.rating).toFixed(1)} ★` : 'Ratings unavailable right now.';
      return;
    }
    const ratings = await ratingResponse.json();
    if (ratings.length === 0) {
      $('menuRatingSummary').textContent = 'No reviews yet. Ratings from your passengers will appear here.';
      return;
    }
    const avg = ratings.reduce((s, r) => s + (r.stars || 0), 0) / ratings.length;
    $('menuRatingSummary').textContent = `Average ${avg.toFixed(1)} ★ from ${ratings.length} review${ratings.length === 1 ? '' : 's'}`;
    $('menuReviews').innerHTML = ratings.slice().reverse().slice(0, 5).map((r) => {
      const who = (r.givenBy && r.givenBy.fullName) || 'Passenger';
      return `<div class="review-row">
        <div class="avatar avatar-small">${escapeHtml(who[0].toUpperCase())}</div>
        <strong>${escapeHtml(who)}</strong>
        <span>Rating: ${r.stars} ⭐</span>
      </div>${r.feedback ? `<p class="muted">${escapeHtml(r.feedback)}</p>` : ''}`;
    }).join('');
  }

  // ============================================================
  // PASSENGER layout
  // ============================================================
  // Shows a readable place name (e.g. "Umhlanga, Durban") for the device's GPS position.
  // Uses OpenStreetMap Nominatim reverse lookup (free, no key - same service bookRide.js uses).
  // Falls back to the raw coordinates if the lookup fails or the device is offline, and
  // caches the answer for the browser session so the service is not called on every page view.
  async function placeNameFor(lat, lng) {
    const key = 'veraPlace:' + lat.toFixed(3) + ',' + lng.toFixed(3);
    try {
      const cached = sessionStorage.getItem(key);
      if (cached) return cached;
    } catch (e) { /* storage unavailable - just skip the cache */ }

    const url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&addressdetails=1'
      + '&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng);
    const r = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    if (!r.ok) throw new Error('lookup failed');
    const a = (await r.json()).address || {};
    const area = a.suburb || a.neighbourhood || a.village || a.town || a.city_district || '';
    const city = a.city || a.town || a.municipality || a.county || '';
    const parts = [area, city].filter((v, i, arr) => v && arr.indexOf(v) === i);
    const name = parts.join(', ');
    if (!name) throw new Error('no name');
    try { sessionStorage.setItem(key, name); } catch (e) { /* ignore */ }
    return name;
  }

  function showLocation() {
    const el = $('passenger-menu-location-text');
    if (!navigator.geolocation) { el.textContent = 'Location unavailable'; return; }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const coords = lat.toFixed(4) + ', ' + lng.toFixed(4);
        el.title = coords;              // exact position on hover
        el.textContent = coords;        // shown immediately, replaced if a name is found
        try {
          el.textContent = await placeNameFor(lat, lng);
        } catch (e) { /* keep the coordinates */ }
      },
      () => { el.textContent = 'Location unavailable'; },
      { timeout: 8000 }
    );
  }

  async function loadPassenger(me, name, initials) {
    document.body.classList.add('passenger-mode');
    $('passengerMenu').hidden = false;
    $('passengerMenuName').textContent = name;
    $('passengerMenuInitials').textContent = initials;
    $('navHome').href = 'bookRide.html';
    showLocation();

    const response = await fetch(`${API_BASE_URL}/api/rides/passenger/${me.id}`, auth);
    const box = $('passengerReceipts');
    if (!response.ok) { box.innerHTML = '<p class="muted">Couldn\'t load your receipts.</p>'; return; }
    const completed = (await response.json())
      .filter((r) => r.status === 'COMPLETED')
      .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))
      .slice(0, 8);

    if (completed.length === 0) {
      box.innerHTML = '<p class="muted">No receipts yet. Completed trips will appear here.</p>';
      return;
    }
    box.innerHTML = completed.map((r, i) => `
      <button class="passenger-trip-row" data-index="${i}" type="button">
        <strong>${escapeHtml(r.pickupAddress)} → ${escapeHtml(r.dropoffAddress)}</strong>
        <span>${money(amountOf(r))}</span><span class="trip-chevron">›</span>
      </button>`).join('');

    const detail = $('passenger-receipt-detail');
    box.addEventListener('click', (event) => {
      const row = event.target.closest('.passenger-trip-row');
      if (!row) return;
      const r = completed[Number(row.dataset.index)];
      detail.hidden = false;
      detail.innerHTML = `
        <strong>${escapeHtml(r.pickupAddress)} → ${escapeHtml(r.dropoffAddress)}</strong>
        <span>Completed: ${r.completedAt ? new Date(r.completedAt).toLocaleString() : '--'}</span>
        <span>Distance: ${r.distanceKm != null ? Number(r.distanceKm).toFixed(1) + ' km' : '--'}</span>
        <span>Total: ${money(amountOf(r))}</span>`;
    });
  }

  // ============================================================
  async function load() {
    if (!token) { window.location.href = 'login.html'; return; }
    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, auth);
      if (!meResponse.ok) throw new Error('Session expired');
      const me = await meResponse.json();
      const name = me.fullName || me.name || me.email || 'VERA user';
      const initials = name.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '?';
      const role = String(me.role || '').replace('ROLE_', '');
      if (role === 'DRIVER') await loadDriver(me, name, initials);
      else await loadPassenger(me, name, initials);
    } catch (err) {
      showError("Couldn't load your menu. Check that the backend is running, or log in again.");
    }
  }
  load();
})();
