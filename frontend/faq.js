(function() {
        // ============================================================
        // FAQ accordion toggle
        // ============================================================
        window.toggleFaq = function(el) {
            const item = el.closest('.faq-item');
            if (!item) return;
            const answer = item.querySelector('.faq-answer');
            const icon = el.querySelector('.toggle-icon');

            const isOpen = answer.classList.contains('open');

            // close all others (optional — cleaner UX)
            document.querySelectorAll('.faq-answer.open').forEach(a => {
                if (a !== answer) {
                    a.classList.remove('open');
                    const parentItem = a.closest('.faq-item');
                    const parentIcon = parentItem?.querySelector('.toggle-icon');
                    if (parentIcon) parentIcon.classList.remove('open');
                }
            });

            // toggle this one
            if (isOpen) {
                answer.classList.remove('open');
                icon.classList.remove('open');
            } else {
                answer.classList.add('open');
                icon.classList.add('open');
            }
        };

        // ============================================================
        // Search functionality
        // ============================================================
        const searchInput = document.getElementById('faqSearch');
        const faqItems = document.querySelectorAll('.faq-item');

        if (searchInput) {
            searchInput.addEventListener('input', function() {
                const query = this.value.toLowerCase().trim();

                faqItems.forEach(item => {
                    const question = item.querySelector('.faq-question span')?.textContent?.toLowerCase() || '';
                    const answer = item.querySelector('.faq-answer')?.textContent?.toLowerCase() || '';
                    const matches = question.includes(query) || answer.includes(query);

                    item.style.display = matches || query === '' ? '' : 'none';

                    // auto-expand if search matches
                    if (query !== '' && matches) {
                        const answerEl = item.querySelector('.faq-answer');
                        const icon = item.querySelector('.toggle-icon');
                        if (answerEl && !answerEl.classList.contains('open')) {
                            answerEl.classList.add('open');
                            if (icon) icon.classList.add('open');
                        }
                    }
                });
            });
        }

        // ============================================================
        // Category filter (click on category cards)
        // ============================================================
        document.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', function() {
                const category = this.dataset.category;
                if (!category) return;

                // highlight card
                document.querySelectorAll('.category-card').forEach(c => c.style.borderColor = '');
                this.style.borderColor = '#e85d75';

                // filter FAQ items
                faqItems.forEach(item => {
                    const itemCategory = item.dataset.category;
                    if (itemCategory === category) {
                        item.style.display = '';
                        // auto-expand
                        const answer = item.querySelector('.faq-answer');
                        const icon = item.querySelector('.toggle-icon');
                        if (answer && !answer.classList.contains('open')) {
                            answer.classList.add('open');
                            if (icon) icon.classList.add('open');
                        }
                    } else {
                        item.style.display = 'none';
                        // collapse hidden ones
                        const answer = item.querySelector('.faq-answer');
                        const icon = item.querySelector('.toggle-icon');
                        if (answer && answer.classList.contains('open')) {
                            answer.classList.remove('open');
                            if (icon) icon.classList.remove('open');
                        }
                    }
                });

                // clear search
                if (searchInput) searchInput.value = '';

                showNotification(`📚 Showing FAQ for: ${this.querySelector('h4')?.textContent || category}`, false);

                // reset after 3s if user clicks elsewhere (optional)
                setTimeout(() => {
                    document.querySelectorAll('.category-card').forEach(c => c.style.borderColor = '');
                }, 5000);
            });
        });

        // ============================================================
        // Navigation
        // ============================================================
        const dashboardTab = document.getElementById('dashboardTab');
        const earningsTab = document.getElementById('earningsTab');
        const bookTab = document.getElementById('bookTab');

        if (dashboardTab) {
            dashboardTab.addEventListener('click', function(e) {
                e.preventDefault();
                showNotification('↩️ Navigating to dashboard...', true);
                setTimeout(() => window.location.href = 'driverDashboard.html', 400);
            });
        }

        if (earningsTab) {
            earningsTab.addEventListener('click', function(e) {
                e.preventDefault();
                showNotification('💰 Navigating to earnings...', true);
                setTimeout(() => window.location.href = 'earnings.html', 400);
            });
        }

        if (bookTab) {
            bookTab.addEventListener('click', function(e) {
                e.preventDefault();
                showNotification('🚗 Navigating to book ride...', true);
                setTimeout(() => window.location.href = 'bookRide.html', 400);
            });
        }

        // ============================================================
        // Toast notification
        // ============================================================
        function showNotification(message, isSuccess) {
            const oldToast = document.querySelector('.vera-toast');
            if (oldToast) oldToast.remove();

            const toast = document.createElement('div');
            toast.className = 'vera-toast';
            toast.style.position = 'fixed';
            toast.style.bottom = '2rem';
            toast.style.left = '50%';
            toast.style.transform = 'translateX(-50%)';
            toast.style.background = isSuccess ? '#20242b' : '#c9475d';
            toast.style.color = '#fff7f8';
            toast.style.padding = '0.9rem 2rem';
            toast.style.borderRadius = '60px';
            toast.style.fontWeight = '500';
            toast.style.boxShadow = '0 12px 32px rgba(32,36,43,0.2)';
            toast.style.backdropFilter = 'blur(4px)';
            toast.style.border = '1px solid rgba(255,255,255,0.15)';
            toast.style.zIndex = '999';
            toast.style.fontSize = '0.95rem';
            toast.style.letterSpacing = '0.3px';
            toast.style.display = 'flex';
            toast.style.alignItems = 'center';
            toast.style.gap = '0.8rem';
            toast.style.maxWidth = '90%';
            toast.style.textAlign = 'center';
            toast.innerHTML = `<i class="fas ${isSuccess ? 'fa-check-circle' : 'fa-info-circle'}" style="color: #ffd9df;"></i> ${message}`;
            document.body.appendChild(toast);

            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transition = 'opacity 0.3s';
                setTimeout(() => toast.remove(), 400);
            }, 3500);
        }

        // welcome
        setTimeout(() => {
            showNotification('❓ FAQ — find answers to common questions', false);
        }, 500);
    })();