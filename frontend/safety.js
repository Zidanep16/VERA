 (function() {
        // ============================================================
        // Emergency button
        // ============================================================
        document.getElementById('emergencyBtn')?.addEventListener('click', function() {
            showNotification('🚨 Emergency SOS activated! Support team is being notified.', false);
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> alerting support...';
            this.style.background = '#20242b';
            setTimeout(() => {
                this.innerHTML = '<i class="fas fa-phone"></i> emergency SOS';
                this.style.background = '#c9475d';
                showNotification('✅ Support team has been alerted. They will contact you shortly.', true);
            }, 3000);
        });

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

    })();