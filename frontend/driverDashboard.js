(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const token = localStorage.getItem('veraToken');

  let driverId = null;
  let myUserId = null;
  let online = false;
  let allRides = []; // cached after first load, reused by the history tabs

  // Banner earnings button opens the Earnings screen
  document.getElementById('bannerEarningsBtn').addEventListener('click', () => { window.location.href = 'earnings.html'; });

  // ============================================================
  // Logout
  // ============================================================
  document.getElementById('logoutNavBtn').addEventListener('click', () => {
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.href = 'login.html';
  });

  // ============================================================
  // GPS tracking (FR9) - unchanged real logic from before this reskin.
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
  // Driver status - display only. The toggle moved to driverProfile.html
  // ============================================================
  function updateStatusUI(isOnline, rawStatus) {
    online = isOnline;
    const label = rawStatus === 'ON_TRIP' ? 'On trip' : (isOnline ? 'Online' : 'Offline');
    document.getElementById('current-status').textContent = `Current status: ${label}`;
  }

  // ============================================================
  // Ride requests + active trip (REAL).
  //  - "Check for ride requests"  -> GET  /api/rides/status/PENDING
  //  - Accept                     -> PUT  /api/rides/{id}/accept?driverId=
  //  - then the trip steps        -> PUT  /arriving, /start, /complete?finalPrice=
  // The backend only lets an APPROVED + ONLINE driver accept a ride.
  // ============================================================
  const panel = document.getElementById('rideRequestsPanel');
  const rideMsg = document.getElementById('rideRequestsMsg');
  const authHeader = { 'Authorization': `Bearer ${token}` };

  function say(text, bad) {
    rideMsg.textContent = text;
    rideMsg.style.color = bad ? '#b00020' : '';
  }

  // PUT helper: returns the updated ride, or throws with the server's message.
  async function rideAction(path) {
    const r = await fetch(`${API_BASE_URL}/api/rides/${path}`, { method: 'PUT', headers: authHeader });
    let data = {};
    try { data = await r.json(); } catch (e) { /* no body */ }
    if (!r.ok) throw new Error(data.message || 'Action failed (' + r.status + ')');
    return data;
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function line(text, strong) {
    const el = document.createElement(strong ? 'strong' : 'div');
    el.textContent = text;
    return el;
  }

  function makeBtn(label, onClick, secondary) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + (secondary ? 'btn-secondary' : 'btn-primary');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  // Controls for the trip the driver is currently on.
  function showActiveRide(ride) {
    panel.replaceChildren();
    if (!ride || ride.status === 'COMPLETED' || ride.status === 'CANCELLED') {
      say(ride && ride.status === 'COMPLETED' ? 'Trip completed. You are back online.' : 'Trip ended.');
      updateStatusUI(true, 'ONLINE');
      return;
    }
    const card = document.createElement('div');
    card.className = 'content-card';
    card.append(line('Current trip: ' + ride.status.replace('_', ' '), true),
      line('Pickup: ' + (ride.pickupAddress || '-')),
      line('Drop-off: ' + (ride.dropoffAddress || '-')),
      line('Estimated fare: R' + Number(ride.estimatedPrice || 0).toFixed(2)));

    const step = async (path) => {
      try { showActiveRide(await rideAction(path)); }
      catch (e) { say(e.message, true); }
    };
    const id = ride.id;
    if (ride.status === 'ACCEPTED') card.append(makeBtn("I'm on my way / arriving", () => step(id + '/arriving')));
    if (ride.status === 'ACCEPTED' || ride.status === 'DRIVER_ARRIVING') card.append(makeBtn('Start ride', () => step(id + '/start')));
    if (ride.status === 'IN_PROGRESS') card.append(makeBtn('Complete ride', () => step(id + '/complete?finalPrice=' + encodeURIComponent(ride.estimatedPrice || 0))));
    if (ride.status !== 'IN_PROGRESS') card.append(makeBtn('Cancel trip', () => step(id + '/cancel'), true));
    card.append(makeBtn('SOS', async () => {
      if (!confirm('Send an emergency SOS alert to the VERA team?')) return;
      try {
        const pos = await new Promise((res) => {
          if (!navigator.geolocation) { res(null); return; }
          navigator.geolocation.getCurrentPosition((p) => res(p.coords), () => res(null), { timeout: 4000 });
        });
        const r = await fetch(`${API_BASE_URL}/api/sos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader },
          body: JSON.stringify({ userId: myUserId, rideId: ride.id,
            latitude: pos ? pos.latitude : null, longitude: pos ? pos.longitude : null,
            notes: 'SOS triggered by driver during a trip' })
        });
        if (!r.ok) throw new Error('Could not send the SOS alert.');
        say('SOS sent to the VERA team. If you are in danger, also call 112 or 10111.');
      } catch (e) { say(e.message, true); }
    }, true));
    panel.append(card);
    updateStatusUI(true, 'ON_TRIP');
    startLocationWatch(); // keep sending GPS so the passenger sees the driver move
  }

  async function acceptRide(ride) {
    if (!driverId) { say('Set up your driver profile first.', true); return; }
    try {
      showActiveRide(await rideAction(ride.id + '/accept?driverId=' + encodeURIComponent(driverId)));
      say('Ride accepted.');
    } catch (e) { say(e.message, true); }
  }

  async function checkRequests() {
    if (!driverId) { say('Set up your driver profile first.', true); return; }
    say('Checking...');
    panel.replaceChildren();
    try {
      const r = await fetch(`${API_BASE_URL}/api/rides/status/PENDING`, { headers: authHeader });
      if (!r.ok) {
        let m = {};
        try { m = await r.json(); } catch (e) { /* no body */ }
        throw new Error(m.message || 'Could not load requests (' + r.status + ')');
      }
      const rides = await r.json();
      if (!rides.length) { say('No ride requests right now. Try again in a moment.'); return; }
      say(rides.length + ' request(s) waiting. You must be ONLINE and admin-approved to accept.');
      rides.forEach((ride) => {
        const card = document.createElement('div');
        card.className = 'content-card';
        card.append(line('Pickup: ' + (ride.pickupAddress || '-'), true),
          line('Drop-off: ' + (ride.dropoffAddress || '-')),
          line('Estimated fare: R' + Number(ride.estimatedPrice || 0).toFixed(2)),
          makeBtn('Accept', () => acceptRide(ride)));
        panel.append(card);
      });
    } catch (e) { say(e.message, true); }
  }
  document.getElementById('checkRidesBtn').addEventListener('click', checkRequests);

  // ============================================================
  // Ride History + real earnings, computed from GET /api/rides/driver/{id}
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
    const completedRides = allRides.filter((r) => r.status === 'COMPLETED' && withinPeriod(r, period));
    const dropdown = document.getElementById('history-dropdown');
    const hint = document.getElementById('historyHint');

    hint.textContent = period === 'Daily' ? "Showing today's completed rides."
      : period === 'Weekly' ? 'Showing the last 7 days of completed rides.'
      : 'Showing the last 31 days of completed rides.';

    if (completedRides.length === 0) {
      dropdown.innerHTML = '<p class="muted">No completed rides in this period yet.</p>';
    } else {
      dropdown.innerHTML = completedRides.slice(0, 10).map((r) => `
        <div class="history-row">
          <div><strong>${esc(r.pickupAddress)}</strong> &rarr; <strong>${esc(r.dropoffAddress)}</strong></div>
          <div class="muted">${new Date(r.completedAt).toLocaleString()} &middot; R${(r.finalPrice ?? r.estimatedPrice ?? 0).toFixed(2)}</div>
        </div>
      `).join('');
    }

    const total = completedRides.reduce((sum, r) => sum + (r.finalPrice ?? r.estimatedPrice ?? 0), 0);
    if (period === 'Daily') document.getElementById('driverDailyEarnings').textContent = `R${total.toFixed(2)}`;
  }

  document.querySelectorAll('.history-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.history-tab').forEach((t) => t.classList.remove('selected'));
      tab.classList.add('selected');
      renderHistory(tab.dataset.historyPeriod);
    });
  });

  // ============================================================
  // Load the real logged-in driver's profile, status, and ride history
  // ============================================================
  async function loadDriver() {
    if (!token) { window.location.href = 'login.html'; return; }
    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!meResponse.ok) throw new Error('Session expired');
      const me = await meResponse.json();
      myUserId = me.id;
      const displayName = me.fullName || me.name || me.email;
      document.getElementById('driverWelcomeName').textContent = displayName;
      const initialsEl = document.getElementById('driverInitials');
      if (initialsEl) initialsEl.textContent = displayName.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '?';

      const driverResponse = await fetch(`${API_BASE_URL}/api/drivers/user/${me.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!driverResponse.ok) {
        document.getElementById('driverProfileWarning').hidden = false;
        return;
      }
      const driver = await driverResponse.json();
      driverId = driver.id;
      updateStatusUI(driver.status === 'ONLINE' || driver.status === 'ON_TRIP', driver.status);
      if (driver.status === 'ONLINE' || driver.status === 'ON_TRIP') startLocationWatch();

      const ridesResponse = await fetch(`${API_BASE_URL}/api/rides/driver/${driverId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (ridesResponse.ok) {
        allRides = await ridesResponse.json();
        renderHistory('Daily');
        // Resume the trip controls if the driver reloads mid-trip.
        const active = allRides.find((x) => ['ACCEPTED', 'DRIVER_ARRIVING', 'IN_PROGRESS'].includes(x.status));
        if (active) showActiveRide(active);
      }
    } catch (err) {
      // Non-fatal - page still shows, just without live driver data
    }
  }
  loadDriver();
})();
