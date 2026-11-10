(function () {
  'use strict';

  // Change this if your backend runs on a different host/port.
  const API_BASE_URL = (window.VERA_CONFIG && window.VERA_CONFIG.API_BASE_URL) || 'http://localhost:8080';

  // Tracks which role the person picked on the role-selection screen,
  // carried forward into the sign-up API call. Login doesn't need this -
  // the server's JWT already knows the account's real role.
  let selectedRole = 'PASSENGER';

  // ============================================================
  // Screen navigation - same convention as the prototype: every
  // .screen element gets .active toggled based on matching id.
  // ============================================================
  const screens = [...document.querySelectorAll('.screen')];

  function goTo(name) {
    screens.forEach((screen) => {
      screen.classList.toggle('active', screen.id === `screen-${name}`);
    });
  }

  document.addEventListener('click', (event) => {
    const goButton = event.target.closest('[data-go]');
    if (!goButton) return;
    if (goButton.dataset.role) selectedRole = goButton.dataset.role;
    goTo(goButton.dataset.go);
  });

  // Deep links from the landing page, e.g. login.html?screen=signup&role=driver
  // screen: role | login | signup      role: passenger | driver
  (function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const role = (params.get('role') || '').toUpperCase();
    if (role === 'DRIVER' || role === 'PASSENGER') selectedRole = role;
    const screen = params.get('screen');
    if (screen === 'login' || screen === 'signup' || screen === 'role') goTo(screen);
  })();

  // Where this account should land after logging in (driver vs passenger home).
  // (login.html doesn't load auth-guard.js, so this lives here too.)
  function homePageFor(role) {
    var r = String(role || '').replace('ROLE_', '');
    if (r === 'ADMIN') return 'admin.html';
    return r === 'DRIVER' ? 'driverDashboard.html' : 'bookRide.html';
  }

  // ============================================================
  // Password match live feedback (signup) - same UX as the prototype
  // ============================================================
  const signupPassword = document.getElementById('signup-password');
  const signupConfirmPassword = document.getElementById('signup-confirm-password');
  const passwordMatchMessage = document.getElementById('password-match-message');

  function validateSignupPasswordMatch() {
    const hasConfirmation = signupConfirmPassword.value.length > 0;
    const matches = signupPassword.value === signupConfirmPassword.value;
    signupConfirmPassword.setCustomValidity(hasConfirmation && !matches ? 'Passwords do not match.' : '');
    if (!hasConfirmation) {
      passwordMatchMessage.textContent = 'Enter your password again to confirm it.';
      passwordMatchMessage.className = 'field-feedback';
    } else if (matches) {
      passwordMatchMessage.textContent = 'Passwords match.';
      passwordMatchMessage.className = 'field-feedback valid';
    } else {
      passwordMatchMessage.textContent = 'Passwords do not match. Please check both fields.';
      passwordMatchMessage.className = 'field-feedback invalid';
    }
    return matches;
  }
  signupPassword.addEventListener('input', validateSignupPasswordMatch);
  signupConfirmPassword.addEventListener('input', validateSignupPasswordMatch);

  // ============================================================
  // Image preview for the ID/selfie uploads - purely cosmetic,
  // no backend call happens here, just shows what was picked
  // ============================================================
  function wireImagePreview(inputId, previewId, statusId, label) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    const status = document.getElementById(statusId);
    input.addEventListener('change', () => {
      const file = input.files[0];
      if (!file) {
        preview.hidden = true;
        status.textContent = 'Required to create your account';
        return;
      }
      if (!file.type.startsWith('image/')) {
        input.value = '';
        preview.hidden = true;
        status.textContent = 'Please choose an image file.';
        return;
      }
      preview.src = URL.createObjectURL(file);
      preview.hidden = false;
      status.textContent = `${label} selected: ${file.name}`;
    });
  }
  wireImagePreview('signup-selfie', 'signup-selfie-preview', 'signup-selfie-status', 'Photo');
  wireImagePreview('signup-id-photo', 'signup-id-preview', 'signup-id-status', 'ID image');

  // ============================================================
  // Sign-up field rules. The API enforces the same rules (RegisterRequest),
  // so these give instant feedback but can't be bypassed.
  // ============================================================
  const COMMON_PASSWORDS = ['12345678', '123456789', '1234567890', 'password', 'password1',
    'password123', 'qwerty123', 'iloveyou', 'admin123', 'letmein1', 'welcome1', 'abc12345'];

  const signupRules = {
    'signup-name': (v) => {
      const name = v.trim();
      if (!name) return 'Please enter your full name.';
      if (name.length < 2) return 'Your name must be at least 2 characters.';
      if (name.length > 60) return 'Your name must be 60 characters or fewer.';
      if (!/^[\p{L}][\p{L}' .-]*$/u.test(name)) return 'Your name can only contain letters, spaces, hyphens and apostrophes.';
      return '';
    },
    'signup-email': (v) => {
      const email = v.trim();
      if (!email) return 'Please enter your email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Please enter a valid email, e.g. name@example.com.';
      return '';
    },
    'signup-password': (v) => {
      if (!v) return 'Please create a password.';
      if (v.length < 8) return 'Your password must be at least 8 characters.';
      if (v.length > 72) return 'Your password must be 72 characters or fewer.';
      if (/^(.)\1+$/.test(v)) return 'Your password can\'t be the same character repeated.';
      if (COMMON_PASSWORDS.includes(v.toLowerCase())) return 'That password is too common. Please choose another.';
      if (!/[a-z]/.test(v) || !/[A-Z]/.test(v) || !/\d/.test(v) || !/[^A-Za-z\d]/.test(v)) {
        return 'Use an uppercase letter, a lowercase letter, a number and a symbol.';
      }
      return '';
    },
    'signup-phone': (v) => {
      const digits = v.replace(/[\s()-]/g, '');
      if (!digits) return 'Please enter your phone number.';
      if (!/^(0\d{9}|\+27\d{9})$/.test(digits)) return 'Please enter a valid South African number, e.g. 082 123 4567.';
      return '';
    }
  };
  const passwordHint = 'At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.';

  // Shows the result under one field and colours its border. Returns the error ('' if valid).
  function checkSignupField(id) {
    const input = document.getElementById(id);
    const feedback = document.getElementById(id + '-feedback');
    const error = signupRules[id](input.value);
    input.classList.toggle('input-invalid', !!error);
    input.classList.toggle('input-valid', !error);
    input.setAttribute('aria-invalid', error ? 'true' : 'false');
    if (feedback) {
      feedback.textContent = error || (id === 'signup-password' ? 'Strong password.' : '');
      feedback.className = 'field-feedback ' + (error ? 'invalid' : 'valid');
    }
    return error;
  }

  // Check a field when the person leaves it, then live while they fix it.
  Object.keys(signupRules).forEach((id) => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('blur', () => { if (input.value) { input.dataset.touched = '1'; checkSignupField(id); } });
    input.addEventListener('input', () => {
      if (input.dataset.touched) checkSignupField(id);
      else if (id === 'signup-password') {
        const fb = document.getElementById('signup-password-feedback');
        fb.textContent = passwordHint; fb.className = 'field-feedback';
      }
    });
  });

  function setFeedback(id, text, kind) {
    const el = document.getElementById(id);
    el.textContent = text;
    el.className = 'field-feedback ' + (kind === 'error' ? 'invalid' : 'valid');
  }

  // ============================================================
  // LOGIN - real POST /api/auth/login
  // ============================================================
  document.getElementById('login-form').addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const btn = document.getElementById('loginSubmitBtn');

    btn.disabled = true;
    btn.textContent = 'Logging in...';

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Invalid email or password');

      localStorage.setItem('veraToken', data.token);
      const payload = JSON.parse(atob(data.token.split('.')[1]));
      localStorage.setItem('veraCurrentUser', JSON.stringify({
        email: payload.sub,
        role: payload.role,
        loggedInAt: new Date().toISOString()
      }));

      setFeedback('loginFeedback', '✅ Welcome back!', 'success');
      window.location.href = homePageFor(payload.role);

    } catch (err) {
      setFeedback('loginFeedback', '❌ ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Login';
    }
  });

  // ============================================================
  // SIGN-UP - real POST /api/auth/register, then auto-login, then
  // upload the ID+selfie photos via the existing verification endpoint.
  // ============================================================
  document.getElementById('signup-form').addEventListener('submit', async (event) => {
    event.preventDefault();

    // Check every field and list all problems at once.
    const errors = [];
    let firstInvalid = null;
    Object.keys(signupRules).forEach((id) => {
      const input = document.getElementById(id);
      input.dataset.touched = '1';
      const error = checkSignupField(id);
      if (error) { errors.push(error); if (!firstInvalid) firstInvalid = input; }
    });
    if (!signupConfirmPassword.value) {
      errors.push('Please confirm your password.');
      firstInvalid = firstInvalid || signupConfirmPassword;
    } else if (!validateSignupPasswordMatch()) {
      errors.push('Passwords do not match.');
      firstInvalid = firstInvalid || signupConfirmPassword;
    }
    if (!document.getElementById('signup-selfie').files[0]) errors.push('Please add a photo of yourself.');
    if (!document.getElementById('signup-id-photo').files[0]) errors.push('Please add a photo of your ID.');
    if (!document.getElementById('signup-terms').checked) errors.push('Please agree to the terms and conditions.');
    if (errors.length) {
      setFeedback('signupFeedback', '❌ ' + errors.join(' • '), 'error');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = signupPassword.value;
    const phone = document.getElementById('signup-phone').value.trim();
    const selfieFile = document.getElementById('signup-selfie').files[0];
    const idFile = document.getElementById('signup-id-photo').files[0];
    const btn = document.getElementById('signupSubmitBtn');

    btn.disabled = true;
    btn.textContent = 'Creating account...';

    try {
      const registerResponse = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, role: selectedRole })
      });
      const registerData = await registerResponse.json();
      if (!registerResponse.ok) throw new Error(registerData.message || 'Could not create account');

      const loginResponse = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const loginData = await loginResponse.json();
      if (!loginResponse.ok) {
        setFeedback('signupFeedback', '✅ Account created! Please log in.', 'success');
        goTo('login');
        return;
      }

      localStorage.setItem('veraToken', loginData.token);
      const payload = JSON.parse(atob(loginData.token.split('.')[1]));
      localStorage.setItem('veraCurrentUser', JSON.stringify({
        name, email: payload.sub, role: payload.role, loggedInAt: new Date().toISOString()
      }));

      const formData = new FormData();
      formData.append('idDocument', idFile);
      formData.append('selfie', selfieFile);

      const verifyResponse = await fetch(`${API_BASE_URL}/api/users/me/verification`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${loginData.token}` },
        body: formData
      });

      if (!verifyResponse.ok) {
        setFeedback('signupFeedback', '✅ Account created, but photo upload failed - try again from "Verify Account" in the menu.', 'success');
        setTimeout(() => { window.location.href = homePageFor(payload.role); }, 2000);
        return;
      }

      setFeedback('signupFeedback', '✅ Account created and submitted for verification!', 'success');
      setTimeout(() => { window.location.href = homePageFor(payload.role); }, 1200);

    } catch (err) {
      setFeedback('signupFeedback', '❌ ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign-up';
    }
  });

  document.getElementById('reset-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
  });
})();
