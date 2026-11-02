(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';

  // ============================================================
  // Screen navigation (same convention as login.html / the prototype)
  // ============================================================
  const screens = [...document.querySelectorAll('.screen')];
  function goTo(name) {
    screens.forEach((screen) => {
      screen.classList.toggle('active', screen.id === `screen-${name}`);
    });
    document.querySelectorAll('.nav-item[data-go]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.go === name);
    });
  }
  document.addEventListener('click', (event) => {
    const goButton = event.target.closest('[data-go]');
    if (!goButton) return;
    goTo(goButton.dataset.go);
  });

  // ============================================================
  // Load the real logged-in passenger's name/initials for the banner
  // ============================================================
  const token = localStorage.getItem('veraToken');
  async function loadPassenger() {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) return;
      const me = await response.json();
      const name = me.fullName || me.name || me.email;
      const initials = name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
      document.getElementById('passengerWelcomeName').textContent = name;
      document.getElementById('passengerWelcomeName2').textContent = name;
      document.getElementById('passengerInitials').textContent = initials;

      // If the passenger already has a ride in progress, link back to it.
      const rr = await fetch(`${API_BASE_URL}/api/rides/passenger/${me.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (rr.ok) {
        const mine = await rr.json();
        const active = mine.find((x) => ['PENDING', 'ACCEPTED', 'DRIVER_ARRIVING', 'IN_PROGRESS'].includes(x.status));
        if (active) {
          const link = document.getElementById('activeRideLink');
          link.href = 'trackRide.html?rideId=' + active.id;
          link.hidden = false;
        }
      }
    } catch (err) {
      // Non-fatal - banner just shows "..." if this fails
    }
  }
  loadPassenger();

  // ============================================================
  // Logout
  // ============================================================
  document.getElementById('logoutNavBtn').addEventListener('click', () => {
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.href = 'login.html';
  });

  // ============================================================
  // Live fare/ETA estimate - REAL distance.
  // Addresses are turned into coordinates with OpenStreetMap's free
  // Nominatim search (no API key). Distance = straight-line (haversine)
  // x 1.3 to approximate roads; ETA assumes ~35 km/h city speed.
  // Fare = tier base price + R8 per km. If geocoding is unavailable we
  // fall back to the old text-length estimate so booking still works.
  // ============================================================
  const pickupInput = document.getElementById('pickup-location');
  const destinationInput = document.getElementById('destination-location');
  const rideTypeSelect = document.getElementById('ride-type');
  const PER_KM = 8;

  let route = null; // { key, pickup:{lat,lng}|null, dropoff:{lat,lng}|null, km, mins }

  async function geocode(text) {
    try {
      const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=za&q='
        + encodeURIComponent(text);
      const r = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!r.ok) return null;
      const list = await r.json();
      if (!list.length) return null;
      return { lat: parseFloat(list[0].lat), lng: parseFloat(list[0].lon) };
    } catch (e) { return null; }
  }

  function haversineKm(a, b) {
    const R = 6371, rad = (d) => d * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function currentGps() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) { resolve(null); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { timeout: 4000 }
      );
    });
  }

  // Looks up both addresses (cached while the text is unchanged).
  async function ensureRoute() {
    const pickupText = pickupInput.value.trim();
    const destText = destinationInput.value.trim();
    const key = pickupText + '|' + destText;
    if (route && route.key === key) return route;
    if (!pickupText || !destText) return null;

    // "Current location" uses the phone's GPS directly; anything else is looked up
    // on OpenStreetMap, with GPS as a fallback if the address can't be found.
    const wantsGps = /^(current location|my location)$/i.test(pickupText);
    let pickup = wantsGps ? await currentGps() : await geocode(pickupText);
    if (!pickup && !wantsGps) pickup = await currentGps();
    const dropoff = await geocode(destText);
    route = { key, pickup, dropoff, km: null, mins: null };
    if (pickup && dropoff) {
      route.km = Math.round(haversineKm(pickup, dropoff) * 1.3 * 10) / 10;
      route.mins = Math.max(3, Math.round(route.km / 35 * 60));
    }
    return route;
  }

  function updateBookingEstimate() {
    const pickup = pickupInput.value.trim();
    const destination = destinationInput.value.trim();
    const base = Number(rideTypeSelect.value || 55);
    const haveRoute = route && route.key === pickup + '|' + destination && route.km != null;

    let fare, eta;
    if (haveRoute) {
      fare = base + route.km * PER_KM;
      eta = route.mins;
    } else {
      // Fallback estimate (text length) until a real route is found.
      fare = base + Math.min(25, Math.max(0, Math.round((Math.max(pickup.length, destination.length) - 12) / 3)));
      eta = Math.max(5, Math.min(35, Math.round((pickup.length + destination.length) / 4)));
    }
    fare = Math.round(fare * 100) / 100;

    document.getElementById('booking-pickup-summary').textContent = pickup || 'Not entered';
    document.getElementById('booking-destination-summary').textContent = destination || 'Not entered';
    document.getElementById('booking-fare').textContent = `R ${fare.toFixed(2)}`;
    document.getElementById('booking-eta').textContent =
      haveRoute ? `${route.km} km | ETA ${eta} min` : `ETA ${eta} min`;

    return { pickup, destination, fare, eta };
  }
  // Typing updates the quick estimate; leaving a field (change) does the real lookup.
  [pickupInput, destinationInput, rideTypeSelect].forEach((el) => el.addEventListener('input', updateBookingEstimate));
  [pickupInput, destinationInput].forEach((el) => el.addEventListener('change', async () => {
    await ensureRoute();
    updateBookingEstimate();
  }));
  rideTypeSelect.addEventListener('change', updateBookingEstimate);
  updateBookingEstimate();

  // ============================================================
  // Confirm Booking - REAL: calls POST /api/rides, same logic that
  // was already working before this visual rebuild.
  // ============================================================
  document.getElementById('booking-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const feedback = document.getElementById('booking-feedback');
    const btn = document.getElementById('bookingSubmitBtn');

    const pickupText = pickupInput.value.trim();
    const destText = destinationInput.value.trim();
    if (!pickupText || !destText) {
      feedback.textContent = 'Please enter both pickup and destination locations.';
      return;
    }
    if (!token) {
      feedback.textContent = 'Your session has expired. Please log in again.';
      setTimeout(() => { window.location.href = 'login.html'; }, 1200);
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Booking...';
    feedback.textContent = 'Finding your route...';
    const found = await ensureRoute();
    const estimate = updateBookingEstimate();

    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!meResponse.ok) throw new Error('Your session has expired. Please log in again.');
      const me = await meResponse.json();

      // Real coordinates from the address lookup; if the drop-off can't be found,
      // ask for a more specific address instead of booking a wrong location.
      if (!found || !found.dropoff) {
        throw new Error("We couldn't find that destination. Try a fuller address (e.g. 'Gateway Theatre of Shopping, Umhlanga').");
      }
      // The pickup point must be real too. Never fall back to the drop-off location.
      if (!found.pickup) {
        throw new Error("We couldn't find your pickup location. Enter a fuller pickup address or allow location access in your browser.");
      }
      const pickupPoint = found.pickup;
      feedback.textContent = 'Confirming your booking...';

      const rideResponse = await fetch(`${API_BASE_URL}/api/rides`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          passengerId: me.id,
          // For "Current location", save the GPS point so the driver sees where to go
          pickupAddress: /^(current location|my location)$/i.test(estimate.pickup)
            ? `Current location (${pickupPoint.lat.toFixed(5)}, ${pickupPoint.lng.toFixed(5)})`
            : estimate.pickup,
          pickupLatitude: pickupPoint.lat,
          pickupLongitude: pickupPoint.lng,
          dropoffAddress: estimate.destination,
          dropoffLatitude: found.dropoff.lat,
          dropoffLongitude: found.dropoff.lng,
          rideType: 'NOW',
          estimatedPrice: estimate.fare,
          distanceKm: found.km,
          durationMinutes: found.mins
        })
      });
      const rideData = await rideResponse.json();
      if (!rideResponse.ok) throw new Error(rideData.message || 'Could not create your booking.');

      feedback.textContent = `Booking confirmed (ride ${rideData.id}). Redirecting to live tracking...`;
      setTimeout(() => {
        window.location.href = `trackRide.html?rideId=${rideData.id}`;
      }, 1200);

    } catch (err) {
      feedback.textContent = err.message;
      btn.disabled = false;
      btn.textContent = 'Confirm Booking';
    }
  });
})();
