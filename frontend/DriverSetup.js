(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';

  // ============================================================
  // Screen navigation (same convention as login.html / bookRide.html)
  // ============================================================
  const screens = [...document.querySelectorAll('.screen')];
  function goTo(name) {
    screens.forEach((screen) => {
      screen.classList.toggle('active', screen.id === `screen-${name}`);
    });
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', (event) => {
    const goButton = event.target.closest('[data-go]');
    if (!goButton) return;
    goTo(goButton.dataset.go);
  });

  function showDone(title, message, linkText, linkHref) {
    document.getElementById('doneTitle').textContent = title;
    document.getElementById('doneMessage').textContent = message;
    const link = document.getElementById('doneLink');
    link.textContent = linkText;
    link.href = linkHref;
    goTo('done');
  }

  function setFeedback(message, type) {
    const el = document.getElementById('vehicleFeedback');
    el.textContent = message;
    el.className = 'field-feedback' + (type ? ' ' + type : '');
  }

  const token = localStorage.getItem('veraToken');
  const form = document.getElementById('vehicle-form');
  const submitBtn = document.getElementById('vehicleSubmitBtn');
  let me = null;

  // ============================================================
  // Show the chosen vehicle photo's file name (preview only - the
  // backend has no endpoint for vehicle photos yet, so it isn't sent).
  // ============================================================
  document.getElementById('vehicle-image').addEventListener('change', (event) => {
    const file = event.target.files[0];
    document.getElementById('vehicle-file-name').textContent = file ? file.name : 'No image selected';
  });

  // ============================================================
  // On load: make sure this is a DRIVER account and that no driver
  // profile exists yet (POST /api/drivers is DRIVER-only and rejects
  // duplicates, so catch both cases up-front with a clear message).
  // ============================================================
  async function init() {
    if (!token) return; // auth-guard.js already redirects to login
    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!meResponse.ok) throw new Error('session');
      me = await meResponse.json();

      let role = me.role;
      if (!role) {
        try { role = JSON.parse(localStorage.getItem('veraCurrentUser') || '{}').role; } catch (e) { /* ignore */ }
      }
      if (role && String(role).replace('ROLE_', '') !== 'DRIVER') {
        showDone(
          'Driver account needed',
          'This page is for driver accounts. Sign up again and choose "Driver" to register a vehicle.',
          'Back to home',
          'bookRide.html'
        );
        return;
      }

      const existing = await fetch(`${API_BASE_URL}/api/drivers/user/${me.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (existing.ok) {
        showDone(
          'Already registered',
          'You already have a driver profile. You can go online from your dashboard once an admin has approved it.',
          'Go to driver dashboard',
          'driverDashboard.html'
        );
      }
    } catch (err) {
      setFeedback('Could not check your account right now. You can still try submitting the form.', 'invalid');
    }
  }
  init();

  // ============================================================
  // Submit -> real POST /api/drivers (query params, not a JSON body)
  // ============================================================
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFeedback('', '');

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (!token) {
      window.location.href = 'login.html';
      return;
    }

    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = 'Signing you up...';

    try {
      if (!me) {
        const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!meResponse.ok) throw new Error('Your session has expired. Please log in again.');
        me = await meResponse.json();
      }

      const params = new URLSearchParams({
        userId: me.id,
        vehicleMake: document.getElementById('vehicle-make').value.trim(),
        vehicleModel: document.getElementById('vehicle-model').value.trim(),
        vehicleYear: document.getElementById('vehicle-year').value.trim(),
        vehicleColor: document.getElementById('vehicle-colour').value.trim(),
        registrationNumber: document.getElementById('license').value.trim(),
        licenseNumber: document.getElementById('driver-license').value.trim()
      });

      const response = await fetch(`${API_BASE_URL}/api/drivers?${params.toString()}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      let data = {};
      try { data = await response.json(); } catch (e) { /* non-JSON error body */ }

      if (!response.ok) {
        throw new Error(data.message || 'Could not create your driver profile.');
      }

      form.reset();
      document.getElementById('vehicle-file-name').textContent = 'No image selected';
      showDone(
        "You're signed up!",
        'Your driver profile has been created. An admin still needs to approve it before you can go online.',
        'Go to driver dashboard',
        'driverDashboard.html'
      );
    } catch (err) {
      setFeedback(err.message, 'invalid');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
})();
