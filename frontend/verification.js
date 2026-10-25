(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const $ = (id) => document.getElementById(id);

  const form = $('verification-form');
  const idInput = $('verification-id');
  const selfieInput = $('verification-selfie');
  const statusMsg = $('verification-status');
  const submitBtn = $('verification-submit');

  // Local preview of each photo so the user can check it isn't blurry.
  function wirePreview(input, previewImg) {
    input.addEventListener('change', () => {
      const file = input.files[0];
      if (!file) { previewImg.hidden = true; return; }
      previewImg.src = URL.createObjectURL(file);
      previewImg.hidden = false;
    });
  }
  wirePreview(idInput, $('verification-id-preview'));
  wirePreview(selfieInput, $('verification-selfie-preview'));

  function setStatus(message, type) {
    statusMsg.textContent = message;
    statusMsg.className = 'form-feedback ' + (type || 'muted');
  }

  // Show the user's current verification state (from GET /api/users/me):
  // NOT_SUBMITTED | PENDING | VERIFIED | REJECTED
  (async function showCurrentStatus() {
    const token = localStorage.getItem('veraToken');
    if (!token) return;
    try {
      const r = await fetch(`${API_BASE_URL}/api/users/me`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (!r.ok) return;
      const me = await r.json();
      if (me.verificationStatus === 'VERIFIED') {
        setStatus('✅ Your account is verified. You can book rides / go online.', 'verification-success');
        // Nothing left to submit: the backend also refuses a new submission for a verified account.
        submitBtn.disabled = true;
        submitBtn.textContent = 'Already verified';
        idInput.disabled = true;
        selfieInput.disabled = true;
      } else if (me.verificationStatus === 'PENDING') {
        setStatus('⏳ Your photos are waiting for admin review. You can book / go online once approved. You may upload new photos to replace them.', 'muted');
        submitBtn.textContent = 'Replace photos';
      } else if (me.verificationStatus === 'REJECTED') {
        const why = me.verificationRejectionReason ? ' Reason: ' + me.verificationRejectionReason : '';
        setStatus('❌ Your last submission was rejected.' + why + ' Please upload new photos.', 'verification-error');
        submitBtn.textContent = 'Submit new photos';
      }
    } catch (e) { /* offline - leave default text */ }
  })();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const token = localStorage.getItem('veraToken');
    if (!token) { window.location.href = 'login.html'; return; }
    if (!idInput.files[0] || !selfieInput.files[0]) {
      setStatus('Please choose both photos.', 'verification-error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Uploading...';

    // multipart/form-data - do NOT set Content-Type manually; the browser adds
    // the correct boundary when the body is a FormData object.
    const formData = new FormData();
    formData.append('idDocument', idInput.files[0]);
    formData.append('selfie', selfieInput.files[0]);

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/me/verification`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      let data = {};
      try { data = await response.json(); } catch (e) { /* non-JSON error body */ }
      if (!response.ok) throw new Error(data.message || 'Upload failed.');

      setStatus('✅ ' + (data.message || 'Submitted. An admin will review your photos.'), 'verification-success');
      submitBtn.textContent = 'Submitted';
    } catch (err) {
      setStatus('❌ ' + err.message, 'verification-error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit for verification';
    }
  });
})();
