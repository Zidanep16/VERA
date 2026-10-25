// Admin review page logic. Loads the pending-verification queue from the backend
// and lets an ADMIN approve/reject each account after comparing the photos by hand.
(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const token = localStorage.getItem('veraToken');
  const list = document.getElementById('pendingList');
  const msg = document.getElementById('adminMsg');

  if (!token) { window.location.href = 'login.html'; return; }

  function say(text, bad) {
    msg.textContent = text;
    msg.style.color = bad ? '#b00020' : '';
  }

  // ID photos are NOT public files: they are only returned to an authenticated admin.
  // An <img src> cannot send the Authorization header, so fetch the image with the
  // token and show it from a temporary blob: URL.
  async function loadProtectedImage(img, path) {
    try {
      const r = await fetch(API_BASE_URL + path, { headers: { 'Authorization': `Bearer ${token}` } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      img.src = URL.createObjectURL(await r.blob());
    } catch (e) {
      img.alt = 'Could not load this photo (' + e.message + ')';
    }
  }

  async function errorText(r, fallback) {
    try { const d = await r.json(); if (d && d.message) return d.message; } catch (e) { /* no body */ }
    return fallback + ' (' + r.status + ')';
  }

  // Build a card with textContent only (names/emails are user input - never innerHTML).
  function card(user) {
    const div = document.createElement('div');
    div.className = 'admin-card';

    const head = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = user.fullName + ' ';
    const badge = document.createElement('span');
    badge.className = 'admin-badge';
    badge.textContent = user.role;
    head.append(name, badge);
    const email = document.createElement('div');
    email.className = 'muted';
    email.textContent = user.email;

    const photos = document.createElement('div');
    photos.className = 'admin-photos';
    [['ID document', user.idDocumentUrl], ['Selfie', user.selfieUrl]].forEach(([label, url]) => {
      const fig = document.createElement('figure');
      const cap = document.createElement('figcaption');
      cap.textContent = label;
      const img = document.createElement('img');
      img.alt = label;
      loadProtectedImage(img, url);
      img.addEventListener('click', () => { if (img.src.startsWith('blob:')) window.open(img.src, '_blank'); });
      fig.append(cap, img);
      photos.append(fig);
    });

    const actions = document.createElement('div');
    actions.className = 'admin-actions';
    const approve = document.createElement('button');
    approve.className = 'btn btn-primary';
    approve.textContent = 'Approve';
    const reject = document.createElement('button');
    reject.className = 'btn btn-secondary';
    reject.textContent = 'Reject';
    approve.addEventListener('click', () => decide(user, true, div));
    reject.addEventListener('click', () => decide(user, false, div));
    actions.append(approve, reject);

    div.append(head, email, photos, actions);
    return div;
  }

  async function decide(user, approveIt, cardEl) {
    let url = `${API_BASE_URL}/api/users/${user.id}/verify?approve=${approveIt}`;
    if (!approveIt) {
      if (!confirm('Reject ' + user.fullName + '? They will need to upload new photos.')) return;
      const reason = prompt('Optional: tell the user why (shown on their verification page). Leave empty to skip.', '');
      if (reason === null) return;   // cancelled
      if (reason.trim()) url += '&reason=' + encodeURIComponent(reason.trim());
    }
    try {
      const r = await fetch(url, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!r.ok) throw new Error(await errorText(r, 'Request failed'));
      cardEl.remove();
      say((approveIt ? 'Approved ' : 'Rejected ') + user.fullName + '.');
      if (!list.children.length) say('No accounts waiting for review.');
    } catch (e) {
      say(e.message, true);
    }
  }

  async function load() {
    list.replaceChildren();
    say('Loading...');
    try {
      const r = await fetch(`${API_BASE_URL}/api/users/pending-verification`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (r.status === 401 || r.status === 403) {
        say('This page is for admin accounts only.', true);
        return;
      }
      if (!r.ok) throw new Error(await errorText(r, 'Could not load the queue'));
      const users = await r.json();
      users.forEach((u) => list.append(card(u)));
      say(users.length ? users.length + ' account(s) waiting for review.' : 'No accounts waiting for review.');
    } catch (e) {
      say(e.message + ' - is the backend running?', true);
    }
  }

  // ---- Driver approval (PUT /api/drivers/{id}/approve, admin only) ----
  const driverList = document.getElementById('driverList');
  const driverMsg = document.getElementById('driverMsg');

  async function loadDrivers() {
    driverList.replaceChildren();
    try {
      const r = await fetch(`${API_BASE_URL}/api/drivers`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (!r.ok) throw new Error(await errorText(r, 'Could not load drivers'));
      const pending = (await r.json()).filter((d) => !d.approved);
      driverMsg.textContent = pending.length ? pending.length + ' driver(s) waiting for approval.' : 'No drivers waiting for approval.';
      pending.forEach((d) => {
        const div = document.createElement('div');
        div.className = 'admin-card';
        const who = (d.user && d.user.fullName) || 'Driver';
        const car = [d.vehicleColor, d.vehicleMake, d.vehicleModel, d.vehicleYear].filter(Boolean).join(' ');
        const t = document.createElement('div');
        const b = document.createElement('strong');
        b.textContent = who;
        t.append(b);
        const info = document.createElement('div');
        info.className = 'muted';
        info.textContent = car + ' | Reg: ' + (d.registrationNumber || '-') + ' | Licence: ' + (d.licenseNumber || '-')
          + ' | Verified: ' + ((d.user && d.user.verified) ? 'yes' : 'NO');
        const btn = document.createElement('button');
        btn.className = 'btn btn-primary';
        btn.textContent = 'Approve driver';
        btn.addEventListener('click', async () => {
          const res = await fetch(`${API_BASE_URL}/api/drivers/${d.id}/approve`, { method: 'PUT', headers: { 'Authorization': `Bearer ${token}` } });
          if (res.ok) { div.remove(); driverMsg.textContent = 'Approved ' + who + '.'; }
          else driverMsg.textContent = await errorText(res, 'Approve failed');
        });
        div.append(t, info, btn);
        driverList.append(div);
      });
    } catch (e) { driverMsg.textContent = e.message; }
  }

  // ---- SOS alerts (GET /api/sos?resolved=false, PUT /api/sos/{id}/resolve) ----
  const sosList = document.getElementById('sosList');
  const sosMsg = document.getElementById('sosMsg');

  async function loadSos() {
    sosList.replaceChildren();
    try {
      const r = await fetch(`${API_BASE_URL}/api/sos?resolved=false`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (!r.ok) throw new Error(await errorText(r, 'Could not load SOS alerts'));
      const alerts = await r.json();
      sosMsg.textContent = alerts.length ? alerts.length + ' open alert(s)!' : 'No open SOS alerts.';
      sosMsg.style.color = alerts.length ? '#b00020' : '';
      alerts.forEach((a) => {
        const div = document.createElement('div');
        div.className = 'admin-card';
        const t = document.createElement('strong');
        t.textContent = (a.user && a.user.fullName ? a.user.fullName : 'User') + (a.user && a.user.email ? ' (' + a.user.email + ')' : '');
        const info = document.createElement('div');
        info.className = 'muted';
        info.textContent = (a.createdAt || '') + (a.ride ? ' | ride ' + a.ride.id : '') + (a.notes ? ' | ' + a.notes : '');
        div.append(t, info);
        if (a.latitude != null && a.longitude != null) {
          const link = document.createElement('a');
          link.href = 'https://www.openstreetmap.org/?mlat=' + a.latitude + '&mlon=' + a.longitude + '#map=16/' + a.latitude + '/' + a.longitude;
          link.target = '_blank';
          link.rel = 'noopener';
          link.textContent = 'View location on map';
          div.append(link);
        }
        const btn = document.createElement('button');
        btn.className = 'btn btn-primary';
        btn.textContent = 'Mark resolved';
        btn.addEventListener('click', async () => {
          const res = await fetch(`${API_BASE_URL}/api/sos/${a.id}/resolve`, { method: 'PUT', headers: { 'Authorization': `Bearer ${token}` } });
          if (res.ok) { div.remove(); sosMsg.textContent = 'Alert resolved.'; sosMsg.style.color = ''; }
          else sosMsg.textContent = await errorText(res, 'Resolve failed');
        });
        div.append(btn);
        sosList.append(div);
      });
    } catch (e) { sosMsg.textContent = e.message; }
  }

  document.getElementById('refreshBtn').addEventListener('click', () => { load(); loadDrivers(); loadSos(); });
  document.getElementById('adminLogout').addEventListener('click', () => {
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.href = 'login.html';
  });
  load();
  loadDrivers();
  loadSos();
})();
