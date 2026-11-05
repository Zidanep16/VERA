(function () {
  'use strict';

  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';
  const token = localStorage.getItem('veraToken');
  const $ = (id) => document.getElementById(id);
  const auth = { headers: { 'Authorization': `Bearer ${token}` } };

  $('logoutNavBtn').addEventListener('click', () => {
    localStorage.removeItem('veraToken');
    localStorage.removeItem('veraCurrentUser');
    window.location.href = 'login.html';
  });
  $('bannerEarningsBtn').addEventListener('click', () => { window.location.href = 'earnings.html'; });

  // ============================================================
  // Local keyword assistant (no backend). Order matters - first match
  // wins. Answers only describe features that really exist today.
  // ============================================================
  const responses = [
    {
      match: /emergency|unsafe|danger|sos|accident|help now/,
      text: 'If you are in immediate danger, contact local emergency services first. You can also review VERA safety information and use the SOS option.',
      link: 'safety.html', label: 'Open safety information'
    },
    {
      match: /support|contact|phone|email|talk to|human|person/,
      text: 'The FAQ lists support at support@vera.co.za, and phone support at +27 800 123 456, Monday to Friday, 8am–8pm.',
      link: 'faq.html', label: 'View support details'
    },
    {
      match: /password|forgot|log ?in|sign ?in/,
      text: 'Password reset is not available yet. If you cannot log in, please contact support using the details in the FAQ.',
      link: 'faq.html', label: 'View support details'
    },
    {
      match: /verify|verification|identity|\bid\b|selfie/,
      text: 'You can upload an ID photo and a selfie on the verification page. An admin reviews them manually - there is no automatic check.',
      link: 'verification.html', label: 'Open identity verification'
    },
    {
      match: /earning|payout|payment|paid|withdraw|bonus/,
      text: 'Driver earnings are calculated from your completed rides and shown on the Earnings page. Payouts and withdrawals are not available in the app yet.',
      link: 'earnings.html', label: 'Open earnings'
    },
    {
      match: /accept|request/,
      text: 'Accepting ride requests is not available in the app yet. For now, drivers can go online from their Profile and view completed rides on their dashboard.',
      link: 'driverProfile.html', label: 'Open profile'
    },
    {
      match: /profile|update|edit|photo/,
      text: 'Your profile shows your details, vehicle and ride history. Editing profile details and photos is not available yet.',
      link: 'driverProfile.html', label: 'Open profile'
    },
    {
      match: /driver|sign.?up|apply|license|licence|vehicle|insurance/,
      text: 'To drive with VERA, sign up with a Driver account, then complete the vehicle registration form with your licence and vehicle details. An admin approves driver profiles.',
      link: 'DriverSetUp.html', label: 'Open vehicle registration'
    },
    {
      match: /book|ride|pickup|pick.?up|destination|passenger|trip|fare|price|cost/,
      text: 'On the booking page, enter your pickup and destination, choose a ride option, review the estimate, then confirm. You can then follow your ride on the live map.',
      link: 'bookRide.html', label: 'Book a ride'
    },
    {
      match: /women|woman|female|who can use|who is vera|what is vera|about vera/,
      text: 'VERA is a women-only ride-sharing community. Drivers and passengers complete identity verification.',
      link: 'faq.html', label: 'Read the FAQ'
    },
    {
      match: /hello|\bhi\b|hey|good morning|good afternoon/,
      text: 'Hello! I can help with booking rides, driver sign-up, earnings, verification and safety. Pick a question or type your own.'
    }
  ];

  function getResponse(message) {
    const normalized = message.toLowerCase();
    return responses.find((r) => r.match.test(normalized)) || {
      text: 'I can help with ride bookings, driver sign-up, earnings, verification and safety. For more topics, browse the VERA FAQ.',
      link: 'faq.html', label: 'Browse the FAQ'
    };
  }

  const messagesEl = $('chat-messages');

  function addMessage(text, className, link, linkLabel) {
    const message = document.createElement('div');
    message.className = `bot-message ${className || ''}`.trim();
    message.textContent = text;
    if (link) {
      message.appendChild(document.createElement('br'));
      const a = document.createElement('a');
      a.href = link;
      a.textContent = linkLabel;
      message.appendChild(a);
    }
    messagesEl.appendChild(message);
    message.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function sendMessage(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    addMessage(clean, 'user-message');
    const reply = getResponse(clean);
    window.setTimeout(() => addMessage(reply.text, '', reply.link, reply.label), 220);
  }

  $('chat-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('chat-input');
    sendMessage(input.value);
    input.value = '';
    input.focus();
  });
  document.addEventListener('click', (event) => {
    const option = event.target.closest('[data-faq]');
    if (option) sendMessage(option.dataset.faq);
  });

  // ============================================================
  // Banner: real name/initials, and (drivers only) today's earnings
  // ============================================================
  async function loadBanner() {
    if (!token) return;
    try {
      const meResponse = await fetch(`${API_BASE_URL}/api/users/me`, auth);
      if (!meResponse.ok) return;
      const me = await meResponse.json();
      const name = me.fullName || me.name || me.email || 'VERA user';
      $('chatWelcomeName').textContent = name;
      $('chatInitials').textContent =
        name.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '?';

      const isDriver = String(me.role || '').replace('ROLE_', '') === 'DRIVER';
      $('navHome').href = isDriver ? 'driverDashboard.html' : 'bookRide.html';
      if (!isDriver) return;

      const driverResponse = await fetch(`${API_BASE_URL}/api/drivers/user/${me.id}`, auth);
      if (!driverResponse.ok) return;
      const driver = await driverResponse.json();
      $('bannerEarningsBtn').hidden = false;
      const ridesResponse = await fetch(`${API_BASE_URL}/api/rides/driver/${driver.id}`, auth);
      if (!ridesResponse.ok) return;
      const now = new Date();
      const total = (await ridesResponse.json())
        .filter((r) => r.status === 'COMPLETED' && r.completedAt &&
          new Date(r.completedAt).toDateString() === now.toDateString())
        .reduce((s, r) => s + (r.finalPrice ?? r.estimatedPrice ?? 0), 0);
      $('bannerToday').textContent = `R${total.toFixed(2)}`;
    } catch (err) { /* non-fatal - the chat still works without the banner data */ }
  }
  loadBanner();
})();
