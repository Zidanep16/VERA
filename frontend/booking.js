// === booking.js ===
(function () {
  "use strict";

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
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const ride = selectedRide();
    if (!pickup.value.trim() || !destination.value.trim() || !ride) {
      setFeedback("Please enter both locations and choose a ride.", "error");
      return;
    }
    const booking = { id: `VERA-${Date.now().toString(36).toUpperCase()}`, pickup: pickup.value.trim(), destination: destination.value.trim(), rideType: ride.value, fare: priceAmount.textContent.trim(), status: "confirmed", createdAt: new Date().toISOString() };
    const bookings = JSON.parse(localStorage.getItem("veraBookings") || "[]");
    bookings.unshift(booking);
    localStorage.setItem("veraBookings", JSON.stringify(bookings));
    setFeedback(`Booking ${booking.id} confirmed. Your ride is requested.`, "success");
    acceptBtn.textContent = "Booking confirmed";
    acceptBtn.disabled = true;
    form.querySelectorAll("input").forEach((input) => { input.disabled = true; });
  });
  pickup.addEventListener("input", updateEstimate);
  destination.addEventListener("input", updateEstimate);
  form.querySelectorAll('input[name="rideType"]').forEach((ride) => ride.addEventListener("change", updateEstimate));
  updateEstimate();
})();