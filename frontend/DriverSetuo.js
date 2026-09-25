document.addEventListener('DOMContentLoaded', function () {
	var form = document.getElementById('driverForm');
	var status = document.getElementById('formStatus');
	var profileLink = document.getElementById('profileLink');

	if (!form || !status) return;

	form.addEventListener('submit', function (event) {
		event.preventDefault();
		var fields = Array.from(form.querySelectorAll('input[required], select[required]'));
		var firstInvalid = null;
		var isValid = true;

		fields.forEach(function (field) {
			var message = '';
			if (field.type === 'checkbox' && !field.checked) message = 'Please confirm this requirement.';
			else if (!field.value.trim()) message = 'This field is required.';
			else if (field.type === 'email' && !field.validity.valid) message = 'Enter a valid email address.';

			var error = field.closest('.field')?.querySelector('small');
			if (error) error.textContent = message;
			field.setAttribute('aria-invalid', message ? 'true' : 'false');
			if (message && !firstInvalid) firstInvalid = field;
			if (message) isValid = false;
		});

		if (!isValid) {
			status.textContent = 'Please review the highlighted fields.';
			status.style.color = '#b73555';
			firstInvalid.focus();
			return;
		}

		var application = Object.fromEntries(new FormData(form).entries());
		application.submittedAt = new Date().toISOString();
		localStorage.setItem('veraDriverApplication', JSON.stringify(application));
		form.reset();
		fields.forEach(function (field) { field.setAttribute('aria-invalid', 'false'); });
		status.style.color = '#28704f';
		status.textContent = 'You are now signed up as a VERA driver.';
		if (profileLink) profileLink.hidden = false;
	});
});
