// ============================================================
// HOMEPAGE INTERACTIONS
// ============================================================

document.addEventListener('DOMContentLoaded', function() {

  // ----- Booking Form -----
  const rideForm = document.getElementById('rideForm');
  if (rideForm) {
    rideForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
      const pickup = document.getElementById('pickup').value;
      const dropoff = document.getElementById('dropoff').value;
      
      if (pickup && dropoff) {
        alert(`✅ Ride booked from "${pickup}" to "${dropoff}"!\nA driver will be with you shortly.`);
        rideForm.reset();
      } else {
        alert('⚠️ Please fill in both pickup and drop-off locations.');
      }
    });
  }

  // ----- FAQ Accordion -----
  const faqQuestions = document.querySelectorAll('.faq-item__question');
  
  faqQuestions.forEach(function(question) {
    question.addEventListener('click', function() {
      const isExpanded = this.getAttribute('aria-expanded') === 'true';
      
      // Close all other FAQ items
      faqQuestions.forEach(function(q) {
        if (q !== question) {
          q.setAttribute('aria-expanded', 'false');
        }
      });
      
      // Toggle this one
      this.setAttribute('aria-expanded', !isExpanded);
    });
  });

  // ----- Smooth scroll for anchor links (enhances existing navbar behavior) -----
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      
      // Only handle if it's a real anchor link
      if (targetId === '#') return;
      
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        const navHeight = document.querySelector('.navbar')?.offsetHeight || 76;
        const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - navHeight;
        
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });
      }
    });
  });

});