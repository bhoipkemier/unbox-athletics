// ---- Navbar scroll effect ----
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});


// ---- Mobile nav toggle ----
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

navToggle.addEventListener('click', () => {
  navToggle.classList.toggle('active');
  navLinks.classList.toggle('active');
});

// Close mobile nav when a link is clicked
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navToggle.classList.remove('active');
    navLinks.classList.remove('active');
  });
});


// ---- Smooth scroll for anchor links ----
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const targetId = anchor.getAttribute('href');
    if (targetId === '#') return;

    e.preventDefault();
    const target = document.querySelector(targetId);
    if (target) {
      const offset = 80; // account for fixed navbar
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});


// ---- Scroll reveal animation ----
const revealElements = document.querySelectorAll(
  '.about-card, .step, .box-card, .pricing-card, .stat, .contact-info, .contact-form'
);

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, index) => {
    if (entry.isIntersecting) {
      // Stagger the animations slightly
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, index * 80);
      revealObserver.unobserve(entry.target);
    }
  });
}, {
  threshold: 0.15,
  rootMargin: '0px 0px -50px 0px'
});

revealElements.forEach(el => {
  el.classList.add('reveal');
  revealObserver.observe(el);
});


// ---- Contact form handler (with offline local queue) ----
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('form-status');
const OFFLINE_WAITLIST_KEY = 'unbox_offline_waitlist';

contactForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const formData = new FormData(contactForm);
  const name = formData.get('name');
  const entry = {
    name,
    email: formData.get('email'),
    sport: formData.get('sport'),
    message: formData.get('message'),
    savedAt: new Date().toISOString()
  };

  const btn = contactForm.querySelector('button[type="submit"]');
  const originalText = btn.textContent;

  if (!navigator.onLine) {
    try {
      const existing = JSON.parse(localStorage.getItem(OFFLINE_WAITLIST_KEY) || '[]');
      existing.push(entry);
      localStorage.setItem(OFFLINE_WAITLIST_KEY, JSON.stringify(existing));
    } catch {
      // Ignore storage quota errors
    }
    btn.textContent = `Saved offline, ${name}!`;
    if (formStatus) {
      formStatus.textContent = 'You are offline — your entry was saved on this device.';
    }
  } else {
    btn.textContent = `Thanks, ${name}! 🎉`;
    if (formStatus) {
      formStatus.textContent = 'Thanks for joining the waitlist!';
    }
  }

  btn.disabled = true;
  btn.style.background = 'var(--sage)';
  btn.style.borderColor = 'var(--sage)';

  setTimeout(() => {
    btn.textContent = originalText;
    btn.disabled = false;
    btn.style.background = '';
    btn.style.borderColor = '';
    contactForm.reset();
  }, 3000);
});


// ---- Active nav link highlighting ----
const sections = document.querySelectorAll('section[id]');

window.addEventListener('scroll', () => {
  const scrollPos = window.scrollY + 120;

  sections.forEach(section => {
    const top = section.offsetTop;
    const height = section.offsetHeight;
    const id = section.getAttribute('id');
    const link = document.querySelector(`.nav-links a[href="#${id}"]`);

    if (link) {
      if (scrollPos >= top && scrollPos < top + height) {
        link.style.color = 'var(--sage)';
      } else {
        link.style.color = '';
      }
    }
  });
});


// ---- Offline indicator & Service Worker registration ----
const offlineBanner = document.getElementById('offline-banner');
let offlineHideTimer;

function updateOfflineStatus() {
  if (!offlineBanner) return;
  clearTimeout(offlineHideTimer);

  if (navigator.onLine) {
    offlineBanner.hidden = true;
    return;
  }

  offlineBanner.hidden = false;
  offlineHideTimer = setTimeout(() => {
    offlineBanner.hidden = true;
  }, 10000);
}

updateOfflineStatus();
window.addEventListener('online', updateOfflineStatus);
window.addEventListener('offline', updateOfflineStatus);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.error('Service worker registration failed:', err);
    });
  });
}


// ---- Web App Install (Web Install API + beforeinstallprompt fallback) ----
const installButton = document.getElementById('install-app');
const installStatus = document.getElementById('install-status');

if (installButton) {
  const supportsWebInstall =
    typeof Navigator !== 'undefined' &&
    typeof Navigator.prototype.install === 'function';
  let deferredInstallPrompt;

  if (supportsWebInstall) {
    installButton.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;

    if (!supportsWebInstall) {
      installButton.hidden = false;
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = undefined;
    installButton.hidden = true;
    if (installStatus) {
      installStatus.textContent = 'App installed — ready for offline use.';
    }
  });

  installButton.addEventListener('click', async () => {
    if (installButton.getAttribute('aria-disabled') === 'true') {
      return;
    }
    installButton.setAttribute('aria-disabled', 'true');

    try {
      if (supportsWebInstall) {
        await navigator.install();
        if (installStatus) {
          installStatus.textContent = 'The app was installed or opened.';
        }
        installButton.hidden = true;
      } else if (deferredInstallPrompt) {
        const promptEvent = deferredInstallPrompt;
        deferredInstallPrompt = undefined;
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;

        if (installStatus) {
          installStatus.textContent =
            outcome === 'accepted'
              ? 'App installed — ready for offline use.'
              : 'Installation canceled.';
        }
        if (!deferredInstallPrompt) {
          installButton.hidden = true;
        }
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        if (installStatus) {
          installStatus.textContent = 'Installation was canceled or could not complete.';
        }
      } else {
        if (installStatus) {
          installStatus.textContent = 'Installation could not start.';
        }
        console.error(error);
      }
    } finally {
      installButton.removeAttribute('aria-disabled');
    }
  });
}
