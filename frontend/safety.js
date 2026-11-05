(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const btn = document.getElementById('sosBtn');
  const feedback = document.getElementById('sosFeedback');

  function setFeedback(message, type) {
    feedback.textContent = message;
    feedback.className = 'field-feedback' + (type ? ' ' + type : '');
  }

  function getLocation() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) { resolve({ latitude: null, longitude: null }); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve({ latitude: null, longitude: null }),
        { timeout: 4000 }
      );
    });
  }

  // ============================================================
  // Emergency SOS - real POST /api/sos (unchanged logic)
  // ============================================================
  btn.addEventListener('click', async () => {
    const token = localStorage.getItem('veraToken');
    if (!token) { window.location.href = 'login.html'; return; }

    const originalLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Sending alert...';
    setFeedback('', '');

    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!meResponse.ok) throw new Error('Your session has expired. Please log in again.');
      const me = await meResponse.json();

      const location = await getLocation();

      const sosResponse = await fetch(`${API_BASE_URL}/api/sos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          userId: me.id,
          rideId: null,
          latitude: location.latitude,
          longitude: location.longitude,
          notes: 'SOS triggered from the Safety page'
        })
      });
      let data = {};
      try { data = await sosResponse.json(); } catch (e) { /* non-JSON error body */ }
      if (!sosResponse.ok) throw new Error(data.message || 'Could not send the SOS alert.');

      setFeedback('✅ Alert sent to the VERA team. If you are in danger, also call 112 or 10111.', 'valid');
    } catch (err) {
      setFeedback('🚨 ' + err.message + ' If you are in danger, call 112 or 10111 now.', 'invalid');
    } finally {
      btn.disabled = false;
      btn.textContent = originalLabel;
    }
  });
})();
