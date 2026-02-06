// Dark Mode Toggle
const darkToggle = document.getElementById('darkModeToggle');
if (darkToggle) {
  darkToggle.addEventListener('click', () => {
    document.body.classList.toggle('light');
  });
}

// Mobile nav toggle
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
const navBackdrop = document.getElementById('navBackdrop');

function closeNav() {
  document.body.classList.remove('nav-open');
  if (menuToggle) {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open menu');
  }
  if (navBackdrop) navBackdrop.setAttribute('aria-hidden', 'true');
}
function openNav() {
  document.body.classList.add('nav-open');
  if (menuToggle) {
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close menu');
  }
  if (navBackdrop) navBackdrop.setAttribute('aria-hidden', 'false');
}

if (menuToggle) {
  menuToggle.addEventListener('click', () => {
    if (document.body.classList.contains('nav-open')) closeNav(); else openNav();
  });
}
if (navBackdrop) {
  navBackdrop.addEventListener('click', closeNav);
}
// Close when a nav link is clicked (mobile)
if (mainNav) {
  mainNav.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') closeNav();
  });
}
// Close on Escape
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(); });
// Ensure menu closes when resizing to desktop
window.addEventListener('resize', () => { if (window.innerWidth > 900) closeNav(); });

// Sticky header: toggle 'sticky' class on the header when scrolling past threshold
(function(){
  const header = document.querySelector('header.hero');
  if (!header) return;
  let lastKnownScrollY = 0;
  let ticking = false;
  const threshold = 80; // px scrolled before header becomes sticky

  function update() {
    const scrolled = window.scrollY || window.pageYOffset;
    if (scrolled > threshold && !header.classList.contains('sticky')) {
      header.classList.add('sticky');
      // prevent content jump by adding top padding equal to header height
      document.body.style.paddingTop = header.offsetHeight + 'px';
    } else if (scrolled <= threshold && header.classList.contains('sticky')) {
      header.classList.remove('sticky');
      document.body.style.paddingTop = '';
    }
    ticking = false;
  }

  window.addEventListener('scroll', function() {
    lastKnownScrollY = window.scrollY || window.pageYOffset;
    if (!ticking) {
      window.requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });

  // Recompute padding if window resizes while sticky
  window.addEventListener('resize', () => {
    if (header.classList.contains('sticky')) {
      document.body.style.paddingTop = header.offsetHeight + 'px';
    }
  });
})();

// Booking form: POST to backend (with client-side validation and inline messages)
function showFormMessage(form, message, type = 'error') {
  let container = form.querySelector('.form-message');
  if (!container) {
    container = document.createElement('div');
    container.className = 'form-message';
    container.setAttribute('role','alert');
    form.prepend(container);
  }
  container.textContent = message;
  container.classList.remove('error','success');
  container.classList.add(type === 'success' ? 'success' : 'error');
}
function clearFormMessage(form) {
  const c = form.querySelector('.form-message');
  if (c) c.remove();
}
function validateEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function validatePhone(phone) { return /^[+\d][\d\s-]{6,}$/.test(phone); }

const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormMessage(bookingForm);
    const form = new FormData(bookingForm);
    const name = (form.get('name') || '').trim();
    const email = (form.get('email') || '').trim();
    const phone = (form.get('phone') || '').trim();
    const service = form.get('service');
    const date = form.get('date');

    const errors = [];
    if (!name || name.length < 2) errors.push('Please enter your full name.');
    if (!email || !validateEmail(email)) errors.push('Please enter a valid email address.');
    if (!phone || !validatePhone(phone)) errors.push('Please enter a valid phone number.');
    if (!service) errors.push('Please select a service.');
    if (!date || new Date(date) <= new Date()) errors.push('Please select a future date and time.');

    if (errors.length) { showFormMessage(bookingForm, errors.join(' '), 'error'); return; }

    const payload = { name, email, phone, date, service };

    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showFormMessage(bookingForm, 'Booking successful — we will contact you soon.', 'success');
        bookingForm.reset();
      } else {
        const data = await res.json();
        showFormMessage(bookingForm, 'Booking failed: ' + (data.error || res.statusText), 'error');
      }
    } catch (err) {
      console.error(err);
      showFormMessage(bookingForm, 'Could not submit booking. Check console for details.', 'error');
    }
  });
} 

// Message form (client-side only demo with validation)
const messageForm = document.getElementById('messageForm');
if (messageForm) {
  messageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearFormMessage(messageForm);
    const form = new FormData(messageForm);
    const name = (form.get('name') || '').trim();
    const email = (form.get('email') || '').trim();
    const message = (form.get('message') || '').trim();

    const errors = [];
    if (!name) errors.push('Please enter your name.');
    if (!email || !validateEmail(email)) errors.push('Please enter a valid email address.');
    if (!message || message.length < 10) errors.push('Message must be at least 10 characters.');

    if (errors.length) { showFormMessage(messageForm, errors.join(' '), 'error'); return; }

    // Placeholder: implement server-side endpoint to actually send messages
    showFormMessage(messageForm, 'Message sent (client-only demo).', 'success');
    messageForm.reset();
  });
}