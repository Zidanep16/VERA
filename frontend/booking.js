// === booking.js ===
(function () {
  "use strict";

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';

  const form = document.getElementById("bookingForm");
  if (!form) return;
  const pickup = document.getElementById("pickup");
  const destination = document.getElementById("destination");
  const pickupSummary = document.getElementById("pickupSummary");
  const destinationSummary = document.getElementById("destinationSummary");
  const priceAmount = document.getElementById("priceAmount");
  const etaBadge = document.getElementById("etaBadge");
  const feedback = document.getElementById("actionFeedback");
  const acceptBtn = document.getElementById("acceptBtn");

  function selectedRide() { return form.querySelector('input[name="rideType"]:checked'); }
  function setFeedback(message, type) {
    feedback.textContent = message;
    feedback.style.color = type === "error" ? "#b91c1c" : type === "success" ? "#15803d" : "#475569";
  }
  function updateEstimate() {
    const ride = selectedRide();
    pickupSummary.textContent = pickup.value.trim() || "Not entered";
    destinationSummary.textContent = destination.value.trim() || "Not entered";
    if (!ride) {
      priceAmount.innerHTML = "R 0<small>.00</small>";
      etaBadge.textContent = "Select a ride";
      acceptBtn.disabled = true;
      return;
    }
    const routeSize = Math.max(pickup.value.trim().length, destination.value.trim().length);
    const distanceCharge = Math.min(25, Math.max(0, Math.round((routeSize - 12) / 3)));
    const fare = Number(ride.dataset.price) + distanceCharge;
    priceAmount.innerHTML = `R ${fare}<small>.00</small>`;
    etaBadge.textContent = `ETA ${ride.dataset.eta || 5} min`;
    acceptBtn.disabled = false;
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const ride = selectedRide();
    if (!pickup.value.trim() || !destination.value.trim() || !ride) {
      setFeedback("Please enter both locations and choose a ride.", "error");
      return;
    }

    const token = localStorage.getItem("veraToken");
    if (!token) {
      setFeedback("Your session has expired. Please log in again.", "error");
      window.location.href = "login.html";
      return;
    }

    const fareNumber = Number(priceAmount.textContent.replace(/[^\d.]/g, "")) || 0;

    acceptBtn.disabled = true;
    acceptBtn.textContent = "Booking...";

    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { "Authorization": `Bearer ${token}` }
      });

      if (!meResponse.ok) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const me = await meResponse.json();

      // The backend now requires real lat/lng (Suresha's validation) - there's
      // no geocoding service in this project to convert a typed address into
      // coordinates, so we use the browser's real GPS position for pickup.
      // Dropoff has no equivalent source, so it's set to the same coordinates
      // as pickup for now - the dropoffAddress text is still accurate, only
      // the dropoff pin's exact position is a known placeholder. Worth a
      // team conversation if accurate dropoff coordinates matter later
      // (would need a geocoding API, e.g. a free one like Nominatim).
      const coords = await new Promise((resolve) => {
        if (!navigator.geolocation) { resolve({ latitude: -29.8587, longitude: 31.0218 }); return; }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
          () => resolve({ latitude: -29.8587, longitude: 31.0218 }), // Durban fallback if denied
          { timeout: 4000 }
        );
      });

      const rideResponse = await fetch(`${API_BASE_URL}/api/rides`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          passengerId: me.id,
          pickupAddress: pickup.value.trim(),
          pickupLatitude: coords.latitude,
          pickupLongitude: coords.longitude,
          dropoffAddress: destination.value.trim(),
          dropoffLatitude: coords.latitude,
          dropoffLongitude: coords.longitude,
          rideType: "NOW",
          estimatedPrice: fareNumber
        })
      });

      const rideData = await rideResponse.json();

      if (!rideResponse.ok) {
        throw new Error(rideData.message || "Could not create your booking.");
      }

      setFeedback(`Booking confirmed (ride ${rideData.id}). Your ride is requested.`, "success");
      acceptBtn.textContent = "Booking confirmed";
      form.querySelectorAll("input").forEach((input) => { input.disabled = true; });

      setTimeout(() => {
        window.location.href = `trackRide.html?rideId=${rideData.id}`;
      }, 1500);

    } catch (err) {
      setFeedback(err.message, "error");
      acceptBtn.disabled = false;
      acceptBtn.textContent = "Confirm booking";
    }
  });
  pickup.addEventListener("input", updateEstimate);
  destination.addEventListener("input", updateEstimate);
  form.querySelectorAll('input[name="rideType"]').forEach((ride) => ride.addEventListener("change", updateEstimate));
  updateEstimate();
})();