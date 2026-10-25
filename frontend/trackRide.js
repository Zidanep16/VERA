document.addEventListener('DOMContentLoaded', function () {
  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';

  const params = new URLSearchParams(window.location.search);
  const rideId = params.get('rideId');

  const statusText = document.getElementById('ride-status-text');
  const waitingMsg = document.getElementById('waitingMsg');
  const trackMap = document.getElementById('track-map');
  const pickupEl = document.getElementById('track-pickup');
  const destinationEl = document.getElementById('track-destination');
  const cancelBtn = document.getElementById('cancel-ride');
  const shareBtn = document.getElementById('track-share');

  if (!rideId) {
    statusText.textContent = 'No ride selected.';
    trackMap.style.display = 'none';
    return;
  }

  const token = localStorage.getItem('veraToken');
  if (!token) { window.location.href = 'login.html'; return; }

  // Friendlier labels than the raw backend enum values
  const STATUS_LABELS = {
    PENDING: 'Waiting for driver',
    ACCEPTED: 'Driver assigned',
    DRIVER_ARRIVING: 'Driver is arriving',
    IN_PROGRESS: 'On the way',
    COMPLETED: 'Ride completed',
    CANCELLED: 'Ride cancelled'
  };

  // ============================================================
  // Real welcome name
  // ============================================================
  fetch(`${API_BASE_URL}/api/users/me`, { headers: { 'Authorization': `Bearer ${token}` } })
    .then((r) => r.ok ? r.json() : null)
    .then((me) => { if (me) { meId = me.id; document.getElementById('trackWelcomeName').textContent = me.fullName || me.name || me.email; } })
    .catch(() => {});

  // ============================================================
  // Real Leaflet map - unchanged logic from before this reskin
  // ============================================================
  let map = null;
  let marker = null;
  function ensureMap(lat, lng) {
    if (map) return;
    map = L.map('track-map').setView([lat, lng], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
    marker = L.marker([lat, lng]).addTo(map).bindPopup('Your driver');
  }
  function updateMarker(lat, lng) {
    ensureMap(lat, lng);
    marker.setLatLng([lat, lng]);
    map.panTo([lat, lng]);
  }

  let currentRide = null;
  let meId = null;

  async function pollRide() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/rides/${rideId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) { statusText.textContent = 'Could not load ride.'; return; }

      const ride = await response.json();
      currentRide = ride;
      statusText.textContent = STATUS_LABELS[ride.status] || ride.status;
      pickupEl.textContent = ride.pickupAddress || 'Not set';
      destinationEl.textContent = ride.dropoffAddress || 'Not set';

      const driver = ride.driver;
      if (driver && driver.currentLatitude != null && driver.currentLongitude != null) {
        waitingMsg.style.display = 'none';
        trackMap.style.display = 'block';
        updateMarker(driver.currentLatitude, driver.currentLongitude);
      } else {
        waitingMsg.style.display = 'block';
        trackMap.style.display = 'none';
      }

      // Cancel only makes sense before the ride is already finished
      cancelBtn.disabled = (ride.status === 'COMPLETED' || ride.status === 'CANCELLED');

      if (ride.status === 'COMPLETED') {
        document.getElementById('postRidePanel').hidden = false;
        document.getElementById('fareLine').textContent =
          'Fare: R' + Number(ride.finalPrice != null ? ride.finalPrice : ride.estimatedPrice || 0).toFixed(2);
      }

      if (ride.status === 'COMPLETED' || ride.status === 'CANCELLED') {
        clearInterval(pollTimer);
      }
    } catch (err) {
      statusText.textContent = 'Connection error.';
    }
  }

  // ============================================================
  // Cancel ride - real PUT /api/rides/{id}/cancel (new - wasn't
  // wired on the previous version of this page)
  // ============================================================
  cancelBtn.addEventListener('click', async () => {
    if (!confirm('Cancel this ride?')) return;
    cancelBtn.disabled = true;
    try {
      const response = await fetch(`${API_BASE_URL}/api/rides/${rideId}/cancel`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        statusText.textContent = 'Ride cancelled';
      } else {
        const data = await response.json();
        alert(data.message || 'Could not cancel this ride.');
        cancelBtn.disabled = false;
      }
    } catch (err) {
      alert('Could not cancel this ride.');
      cancelBtn.disabled = false;
    }
  });

  // ============================================================
  // Share ride status - uses the real Web Share API where available
  // (mobile), falls back to copying the link. There's no backend
  // share-token endpoint wired up yet (the rides table has a
  // share_trip_token column, but nothing serves a public page from it
  // yet) - this shares the current authenticated tracking URL instead,
  // which only works for whoever is logged in on this device.
  // ============================================================
  shareBtn.addEventListener('click', async () => {
    const shareData = {
      title: 'VERA - Track my ride',
      text: currentRide ? `My VERA ride status: ${STATUS_LABELS[currentRide.status] || currentRide.status}` : 'Track my VERA ride',
      url: window.location.href
    };
    if (navigator.share) {
      navigator.share(shareData).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareData.url).then(() => alert('Link copied to clipboard.'));
    }
  });

  // ============================================================
  // SOS tied to THIS ride - POST /api/sos with the ride id + GPS.
  // ============================================================
  document.getElementById('track-sos').addEventListener('click', async () => {
    const msg = document.getElementById('sosMsg');
    if (!confirm('Send an emergency SOS alert to the VERA team?')) return;
    msg.textContent = 'Sending alert...';
    try {
      const pos = await new Promise((resolve) => {
        if (!navigator.geolocation) { resolve(null); return; }
        navigator.geolocation.getCurrentPosition((p) => resolve(p.coords), () => resolve(null), { timeout: 4000 });
      });
      const r = await fetch(`${API_BASE_URL}/api/sos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          userId: meId, rideId: rideId,
          latitude: pos ? pos.latitude : null, longitude: pos ? pos.longitude : null,
          notes: 'SOS triggered from the ride tracking page'
        })
      });
      let data = {};
      try { data = await r.json(); } catch (e) { /* no body */ }
      if (!r.ok) throw new Error(data.message || 'Could not send the SOS alert.');
      msg.textContent = 'Alert sent to the VERA team. If you are in danger, also call 112 or 10111.';
    } catch (e) { msg.textContent = e.message; }
  });

  // ============================================================
  // After the ride: simulated payment (POST /api/payments) and
  // driver rating (POST /api/ratings). Payment is recorded as SIMULATED -
  // no real card processing exists in this project.
  // ============================================================
  async function postJson(path, body) {
    const r = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(body)
    });
    let data = {};
    try { data = await r.json(); } catch (e) { /* no body */ }
    if (!r.ok) throw new Error(data.message || 'Request failed (' + r.status + ')');
    return data;
  }

  document.getElementById('payBtn').addEventListener('click', async () => {
    const msg = document.getElementById('payMsg');
    try {
      await postJson('/api/payments', {
        rideId: rideId, passengerId: meId,
        amount: currentRide ? (currentRide.finalPrice != null ? currentRide.finalPrice : currentRide.estimatedPrice) : null,
        paymentMethod: document.getElementById('payMethod').value
      });
      msg.textContent = 'Payment recorded. Thank you!';
      document.getElementById('payBtn').disabled = true;
    } catch (e) { msg.textContent = e.message; }
  });

  document.getElementById('rateBtn').addEventListener('click', async () => {
    const msg = document.getElementById('rateMsg');
    try {
      const driverUserId = currentRide && currentRide.driver && currentRide.driver.user && currentRide.driver.user.id;
      if (!driverUserId) throw new Error('This ride has no driver to rate.');
      await postJson('/api/ratings', {
        rideId: rideId, givenById: meId, givenToId: driverUserId,
        stars: Number(document.getElementById('ratingStars').value),
        feedback: document.getElementById('ratingFeedback').value.trim()
      });
      msg.textContent = 'Thanks for rating your driver!';
      document.getElementById('rateBtn').disabled = true;
    } catch (e) { msg.textContent = e.message; }
  });

  pollRide();
  const pollTimer = setInterval(pollRide, 5000);
});
