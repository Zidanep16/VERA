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

  // Device location. PCs work out their position from Wi-Fi, which can take
  // 10+ seconds, so allow 20 s and accept a position up to 2 minutes old.
  // lastGpsError says why it failed: 'denied', 'unavailable' or 'timeout'.
  let lastGpsError = null;
  function currentGps() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) { lastGpsError = 'unavailable'; resolve(null); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => { lastGpsError = null; resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }); },
        (err) => {
          lastGpsError = err && err.code === 1 ? 'denied' : err && err.code === 3 ? 'timeout' : 'unavailable';
          resolve(null);
        },
        { enableHighAccuracy: false, timeout: 20000, maximumAge: 120000 }
      );
    });
  }

  function gpsErrorMessage() {
    if (lastGpsError === 'denied') {
      return 'Location access is blocked for this site. Allow it in your browser settings, or type your pickup address.';
    }
    if (lastGpsError === 'timeout') {
      return "Your device took too long to find its location. Try again, or type your pickup address.";
    }
    return "Your device couldn't find its location (on a PC, check that Windows location services are on). Type your pickup address instead.";
  }

  // Turns a GPS point into a street address the driver can find
  // (OpenStreetMap reverse lookup, no API key). Null if it can't.
  async function reverseGeocode(point, attempt = 1) {
    try {
      const url = 'https://nominatim.openstreetmap.org/reverse?format=json&zoom=18&addressdetails=1&accept-language=en'
        + '&lat=' + point.lat + '&lon=' + point.lng;
      const r = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!r.ok) {
        // OpenStreetMap allows about one request per second; wait and try once more
        if (attempt === 1) { await new Promise((ok) => setTimeout(ok, 1500)); return reverseGeocode(point, 2); }
        return null;
      }
      const data = await r.json();
      const a = data.address || {};
      const street = [a.house_number, a.road || a.pedestrian || a.footway].filter(Boolean).join(' ');
      const area = a.suburb || a.neighbourhood || a.quarter || a.village || a.town || '';
      const city = a.city || a.town || a.municipality || '';
      const parts = [street, area, city].filter(Boolean)
        .filter((p, i, all) => all.indexOf(p) === i);       // drop repeats such as town = area
      if (parts.length) return parts.join(', ');
      return data.display_name ? data.display_name.split(',').slice(0, 3).join(',').trim() : null;
    } catch (e) { return null; }
  }

  // "Current location": find the device's position once, turn it into a street
  // address and put that address in the pickup box, so the passenger (and later
  // the driver) sees a real place. The exact GPS point is kept for the booking.
  const CURRENT_LOCATION = /^(current location|my location)$/i;
  let gpsPickup = null; // { text, lat, lng } - text = what is shown in the pickup box
  async function resolveCurrentLocation() {
    const feedback = document.getElementById('booking-feedback');
    if (feedback) feedback.textContent = 'Finding your location...';
    const point = await currentGps();
    if (!point) {
      gpsPickup = null;
      if (feedback) feedback.textContent = gpsErrorMessage();
      return null;
    }
    const address = await reverseGeocode(point);
    if (address) pickupInput.value = address;
    gpsPickup = { text: pickupInput.value.trim(), lat: point.lat, lng: point.lng };
    if (feedback) {
      feedback.textContent = address ? '' : "Location found, but we couldn't name the street. Your exact position will be sent to the driver.";
    }
    return gpsPickup;
  }

  // Looks up both addresses (cached while the text is unchanged).
  async function ensureRoute() {
    const pickupText = pickupInput.value.trim();
    const destText = destinationInput.value.trim();
    const key = pickupText + '|' + destText;
    if (route && route.key === key) return route;
    if (!pickupText || !destText) return null;

    // A pickup that came from "Current location" uses its saved GPS point;
    // anything typed is looked up on OpenStreetMap.
    let pickup = null;
    if (gpsPickup && gpsPickup.text === pickupText) {
      pickup = { lat: gpsPickup.lat, lng: gpsPickup.lng };
    } else if (CURRENT_LOCATION.test(pickupText)) {
      const fix = await resolveCurrentLocation();
      if (fix) return ensureRoute();              // the box now holds the street address
      route = null;                               // no position: nothing cached, so a retry asks again
      return { key, pickup: null, dropoff: await geocode(destText), km: null, mins: null };
    } else {
      pickup = await geocode(pickupText);
    }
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
    // Choosing "Current location" looks the address up straight away, even before a destination
    if (el === pickupInput && CURRENT_LOCATION.test(pickupInput.value.trim())) await resolveCurrentLocation();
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
        throw new Error(CURRENT_LOCATION.test(pickupInput.value.trim())
          ? gpsErrorMessage()
          : "We couldn't find that pickup address. Try a fuller address (e.g. 'Umhlanga Ridge, Umhlanga'), or choose Current location.");
      }
      const pickupPoint = found.pickup;
      feedback.textContent = 'Confirming your booking...';

      const rideResponse = await fetch(`${API_BASE_URL}/api/rides`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          passengerId: me.id,
          // Street address from the pickup box ("Current location" has been replaced by the
          // real address); the exact point is sent as pickupLatitude/pickupLongitude.
          pickupAddress: estimate.pickup,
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
