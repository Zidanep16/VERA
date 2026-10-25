(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const token = localStorage.getItem('veraToken');
  const $ = (id) => document.getElementById(id);
  const money = (n) => `R ${Number(n || 0).toFixed(2)}`;
  const amountOf = (r) => r.finalPrice ?? r.estimatedPrice ?? 0;
  const plural = (n) => `${n} completed ride${n === 1 ? '' : 's'}`;
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  $('logoutNavBtn').addEventListener('click', () => {
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.href = 'login.html';
  });

  function showError(message) {
    $('earningsError').textContent = message;
    $('earningsError').hidden = false;
    $('recentEarnings').innerHTML = '';
  }

  const MS_DAY = 24 * 60 * 60 * 1000;

  function render(rides) {
    const completed = rides
      .filter((r) => r.status === 'COMPLETED' && r.completedAt)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    const now = new Date();

    const sumFor = (list) => list.reduce((s, r) => s + amountOf(r), 0);
    const today = completed.filter((r) => new Date(r.completedAt).toDateString() === now.toDateString());
    const week = completed.filter((r) => (now - new Date(r.completedAt)) <= 7 * MS_DAY);
    const month = completed.filter((r) => (now - new Date(r.completedAt)) <= 31 * MS_DAY);

    $('totalEarnings').textContent = money(sumFor(completed));
    $('totalRidesPill').textContent = plural(completed.length);
    $('earnToday').textContent = money(sumFor(today));
    $('countToday').textContent = plural(today.length);
    $('earnWeek').textContent = money(sumFor(week));
    $('countWeek').textContent = plural(week.length);
    $('earnMonth').textContent = money(sumFor(month));
    $('countMonth').textContent = plural(month.length);
    $('bannerToday').textContent = `R${sumFor(today).toFixed(2)}`;

    // Chart: one bar per calendar day for the last 7 days (today last)
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const total = sumFor(completed.filter((r) => new Date(r.completedAt).toDateString() === d.toDateString()));
      days.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), total });
    }
    const max = Math.max(...days.map((d) => d.total), 0);
    $('earningsChart').innerHTML = days.map((d) => {
      const height = max > 0 ? Math.max(d.total / max * 100, d.total > 0 ? 6 : 2) : 2;
      return `<div title="${money(d.total)}"><span style="height:${height}%"></span><small>${escapeHtml(d.label)}</small></div>`;
    }).join('');

    // Recent earnings: latest 8 completed rides
    $('recentEarnings').innerHTML = completed.length === 0
      ? '<p class="muted">No completed rides yet. Your earnings will appear here after your first ride.</p>'
      : completed.slice(0, 8).map((r) => `
        <div class="payout-detail-row">
          <span>${escapeHtml(r.pickupAddress)} &rarr; ${escapeHtml(r.dropoffAddress)} &middot; ${new Date(r.completedAt).toLocaleDateString()}</span>
          <strong>+ ${money(amountOf(r))}</strong>
        </div>`).join('');
  }

  async function load() {
    if (!token) { window.location.href = 'login.html'; return; }
    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!meResponse.ok) throw new Error('Session expired');
      const me = await meResponse.json();

      const name = me.fullName || me.name || me.email || 'VERA driver';
      $('earningsWelcomeName').textContent = name;
      $('earningsInitials').textContent =
        name.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '?';

      if (String(me.role || '').replace('ROLE_', '') !== 'DRIVER') {
        showError('Earnings are only available for driver accounts.');
        return;
      }

      const driverResponse = await fetch(`${API_BASE_URL}/api/drivers/user/${me.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!driverResponse.ok) {
        showError('No driver profile yet - complete your vehicle registration first.');
        return;
      }
      const driver = await driverResponse.json();

      const ridesResponse = await fetch(`${API_BASE_URL}/api/rides/driver/${driver.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!ridesResponse.ok) throw new Error('rides');
      render(await ridesResponse.json());
    } catch (err) {
      showError("Couldn't load your earnings. Check that the backend is running, or log in again.");
    }
  }
  load();
})();
