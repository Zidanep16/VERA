// === booking.js ===
(function() {
  "use strict";

  // DOM refs
  const acceptBtn = document.getElementById('acceptBtn');
  const declineBtn = document.getElementById('declineBtn');
  const feedback = document.getElementById('actionFeedback');
  const driverAvatar = document.getElementById('driverAvatar');
  const etaBadge = document.querySelector('.eta-badge');
  const rideSelect = document.getElementById('rideSelect');
  const rideDetails = document.getElementById('rideDetails');
  const earningsPlaceholder = document.querySelector('.earnings-placeholder');

  // state
  let bookingStatus = 'idle'; // idle | accepted | declined

  // Helper: set feedback message
  function setFeedback(message, type = 'info') {
    feedback.textContent = message;
    feedback.style.opacity = '0.7';
    setTimeout(() => { feedback.style.opacity = '1'; }, 20);

    if (type === 'success') {
      feedback.style.color = '#15803d';
    } else if (type === 'error') {
      feedback.style.color = '#b91c1c';
    } else {
      feedback.style.color = '#475569';
    }

    // auto-clear after 5s if idle
    if (type === 'success' || type === 'error') {
      setTimeout(() => {
        if (bookingStatus === 'idle') {
          feedback.textContent = '';
        }
      }, 5000);
    }
  }

  // Accept ride
  function acceptRide() {
    if (bookingStatus === 'accepted') {
      setFeedback('Ride already accepted ✓', 'info');
      return;
    }
    if (bookingStatus === 'declined') {
      setFeedback('This ride was declined. Refresh to try again.', 'error');
      return;
    }

    bookingStatus = 'accepted';
    acceptBtn.textContent = '✓ Accepted';
    acceptBtn.style.background = '#22c55e';
    acceptBtn.style.borderColor = '#16a34a';
    acceptBtn.style.color = 'white';
    declineBtn.disabled = true;

    driverAvatar.style.background = '#22c55e';
    driverAvatar.textContent = '✓';

    if (etaBadge) {
      etaBadge.textContent = '⏱️ ETA 4 min';
      etaBadge.style.background = '#bbf7d0';
      etaBadge.style.color = '#14532d';
    }

    setFeedback('✅ Booking confirmed! Driver is on the way.', 'success');
  }

  // Decline ride
  function declineRide() {
    if (bookingStatus === 'declined') {
      setFeedback('Ride already declined.', 'info');
      return;
    }
    if (bookingStatus === 'accepted') {
      setFeedback('Ride already accepted. Cannot decline.', 'error');
      return;
    }

    bookingStatus = 'declined';
    declineBtn.textContent = '✕ Declined';
    declineBtn.style.background = '#ef4444';
    declineBtn.style.borderColor = '#dc2626';
    declineBtn.style.color = 'white';
    acceptBtn.disabled = true;

    driverAvatar.style.background = '#b91c1c';
    driverAvatar.textContent = '✕';

    if (etaBadge) {
      etaBadge.textContent = '⏱️ Cancelled';
      etaBadge.style.background = '#fee2e2';
      etaBadge.style.color = '#991b1b';
    }

    setFeedback('❌ Ride declined. You can accept other rides.', 'error');
  }

  // Reset card state (double-click on card)
  function resetCard() {
    if (bookingStatus === 'idle') return;

    bookingStatus = 'idle';
    acceptBtn.textContent = '✓ Accept ride';
    acceptBtn.style.background = '#000';
    acceptBtn.style.borderColor = '#000';
    acceptBtn.style.color = 'white';
    acceptBtn.disabled = false;

    declineBtn.textContent = '✕ Decline';
    declineBtn.style.background = '#ffffff';
    declineBtn.style.borderColor = '#d1d9e6';
    declineBtn.style.color = '#1e293b';
    declineBtn.disabled = false;

    driverAvatar.style.background = 'radial-gradient(circle at 30% 30%, #334155, #0f172a)';
    driverAvatar.textContent = 'JD';

    if (etaBadge) {
      etaBadge.textContent = '⏱️ ETA 6 min';
      etaBadge.style.background = '#dbeafe';
      etaBadge.style.color = '#1e3a8a';
    }

    feedback.textContent = '';
    feedback.style.color = '#475569';
    // reset selection UI as well
    if (rideSelect) {
      rideSelect.value = '';
    }
    if (rideDetails) {
      rideDetails.classList.add('hidden');
    }
    if (earningsPlaceholder) {
      earningsPlaceholder.textContent = '';
    }
    setFeedback('🔄 Card reset. Choose a ride to continue.', 'info');
  }

  // Event listeners
  acceptBtn.addEventListener('click', acceptRide);
  declineBtn.addEventListener('click', declineRide);

  // Enable/disable actions based on ride selection
  function updateForSelection() {
    if (!rideSelect) return;
    const val = rideSelect.value;
    if (!val) {
      acceptBtn.disabled = true;
      declineBtn.disabled = true;
      if (earningsPlaceholder) earningsPlaceholder.textContent = '';
      if (etaBadge) etaBadge.textContent = '';
      if (rideDetails) {
        rideDetails.classList.add('hidden');
      }
      setFeedback('Please choose a ride option to continue.', 'info');
      return;
    }

    const opt = rideSelect.selectedOptions[0];
    const price = opt ? opt.dataset.price : '';
    const eta = opt ? opt.dataset.eta : '';

    acceptBtn.disabled = false;
    declineBtn.disabled = false;
    if (earningsPlaceholder) earningsPlaceholder.textContent = price;
    if (etaBadge) etaBadge.textContent = `⏱️ ETA ${eta} min`;
    if (rideDetails) rideDetails.classList.remove('hidden');
    setFeedback(`Selected ${opt.textContent}. Tap Accept to book.`, 'info');
  }

  if (rideSelect) {
    rideSelect.addEventListener('change', updateForSelection);
  }

  // Double-click on card resets state (convenience for demo)
  document.getElementById('bookingCard').addEventListener('dblclick', function(e) {
    if (e.target.closest('button')) return;
    resetCard();
  });

  // Initial message and disabled actions until selection
  acceptBtn.disabled = true;
  declineBtn.disabled = true;
  setFeedback('Choose a ride option to continue.', 'info');

  // Expose reset for console debugging
  window.__resetBooking = resetCard;

  console.log('✅ booking.js loaded · Uber driver card ready');
})();