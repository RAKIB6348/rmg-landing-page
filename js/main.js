/*
 * RMG ERP — Landing Page (vanilla JavaScript)
 * Features: pricing toggle · module tabs · form validation ·
 *           smooth scroll · active nav highlighting · stat counters
 */
(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==========================================================
     1. Footer year
  ========================================================== */
  var yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ==========================================================
     2. Smooth scroll (offset for the sticky navbar)
        + close the mobile menu after navigating
  ========================================================== */
  var header = document.querySelector('.site-header');
  var headerHeight = header ? header.offsetHeight : 64;

  // Recompute after fonts/layout settle and on resize.
  function updateHeaderHeight() {
    if (header) headerHeight = header.offsetHeight;
  }
  window.addEventListener('resize', updateHeaderHeight);
  window.addEventListener('load', updateHeaderHeight);

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var id = link.getAttribute('href');
      if (!id || id === '#') return;

      var target = document.querySelector(id);
      if (!target) return;

      event.preventDefault();
      updateHeaderHeight();

      var top = target.getBoundingClientRect().top + window.pageYOffset - headerHeight - 4;
      window.scrollTo({
        top: Math.max(top, 0),
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });

      // Move focus to the target for keyboard / screen-reader users.
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });

      // Close the mobile collapse menu if it is open.
      var navMenu = document.getElementById('navMenu');
      if (navMenu && navMenu.classList.contains('show') && window.bootstrap && window.bootstrap.Collapse) {
        var collapse = window.bootstrap.Collapse.getInstance(navMenu);
        if (collapse) collapse.hide();
      }

      // Keep the URL hash in sync without an extra jump.
      if (window.history && window.history.pushState) {
        window.history.pushState(null, '', id);
      }
    });
  });

  /* ==========================================================
     3. Module tabs (vanilla JS, with keyboard support)
  ========================================================== */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.module-tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.module-panel'));

  function activateTab(tab, focusTab) {
    if (!tab) return;
    var key = tab.getAttribute('data-tab');

    tabs.forEach(function (t) {
      var isActive = t === tab;
      t.classList.toggle('active', isActive);
      t.setAttribute('aria-selected', isActive ? 'true' : 'false');
      t.tabIndex = isActive ? 0 : -1;
    });

    panels.forEach(function (panel) {
      var isActive = panel.getAttribute('data-panel') === key;
      panel.classList.toggle('active', isActive);
      if (isActive) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', '');
      }
    });

    if (focusTab) tab.focus();
  }

  tabs.forEach(function (tab, index) {
    tab.tabIndex = tab.classList.contains('active') ? 0 : -1;

    tab.addEventListener('click', function () {
      activateTab(tab, false);
    });

    // Arrow-key navigation between tabs (ARIA tab pattern).
    tab.addEventListener('keydown', function (event) {
      var nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex], true);
      }
    });
  });

  /* ==========================================================
     4. Pricing toggle — Monthly / Yearly (20% discount)
  ========================================================== */
  var billingToggle = document.getElementById('billingToggle');
  var billingNote = document.getElementById('billingNote');
  var labelMonthly = document.getElementById('labelMonthly');
  var labelYearly = document.getElementById('labelYearly');
  var amounts = document.querySelectorAll('.price-amount .amount[data-monthly]');
  var priceNotes = document.querySelectorAll('.price-billing-note[data-monthly-note]');

  function setBilling(isYearly) {
    if (billingToggle) billingToggle.setAttribute('aria-checked', isYearly ? 'true' : 'false');

    amounts.forEach(function (el) {
      el.textContent = isYearly ? el.getAttribute('data-yearly') : el.getAttribute('data-monthly');
    });

    priceNotes.forEach(function (el) {
      el.textContent = isYearly ? el.getAttribute('data-yearly-note') : el.getAttribute('data-monthly-note');
    });

    if (billingNote) {
      billingNote.textContent = isYearly
        ? 'Yearly billing — 20% discount applied. Prices shown are per month, billed once a year.'
        : 'Billed monthly. Switch to yearly to save 20%.';
    }

    if (labelMonthly && labelYearly) {
      labelMonthly.classList.toggle('text-muted', isYearly);
      labelYearly.classList.toggle('text-muted', !isYearly);
    }
  }

  if (billingToggle) {
    billingToggle.addEventListener('change', function () {
      setBilling(billingToggle.checked);
    });
    setBilling(false); // initialise to monthly
  }

  /* ==========================================================
     5. Demo / contact form validation (vanilla JS)
  ========================================================== */
  var form = document.getElementById('demoForm');
  var successBox = document.getElementById('formSuccess');

  // Bangladeshi mobile: 01XXXXXXXXX (11 digits) or +8801XXXXXXXXX
  var BD_PHONE_RE = /^(?:\+880|880|0)1[3-9]\d{8}$/;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var validators = {
    fieldName: function (v) { return v.trim().length >= 3; },
    fieldFactory: function (v) { return v.trim().length >= 3; },
    fieldPhone: function (v) { return BD_PHONE_RE.test(v.replace(/[\s-]/g, '')); },
    fieldEmail: function (v) { return EMAIL_RE.test(v.trim()); },
    fieldSize: function (v) { return v !== ''; }
  };

  function validateField(field, showFeedback) {
    var validate = validators[field.id];
    if (!validate) return true;
    var valid = validate(field.value);

    if (showFeedback) {
      field.classList.toggle('is-invalid', !valid);
      field.classList.toggle('is-valid', valid);
    }
    return valid;
  }

  if (form) {
    var requiredFields = ['fieldName', 'fieldFactory', 'fieldPhone', 'fieldEmail', 'fieldSize']
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    // Re-validate live once a field has been marked invalid.
    requiredFields.forEach(function (field) {
      field.addEventListener('input', function () {
        if (field.classList.contains('is-invalid')) validateField(field, true);
      });
      field.addEventListener('change', function () {
        if (field.classList.contains('is-invalid')) validateField(field, true);
      });
      field.addEventListener('blur', function () {
        if (field.value !== '') validateField(field, true);
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      form.classList.add('was-validated');

      var firstInvalid = null;
      requiredFields.forEach(function (field) {
        var valid = validateField(field, true);
        if (!valid && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        if (successBox) successBox.classList.add('d-none');
        firstInvalid.focus();
        return;
      }

      // Valid — show success (placeholder submit: wire to your CRM / email endpoint here).
      if (successBox) {
        successBox.classList.remove('d-none');
        successBox.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
      form.reset();
      form.classList.remove('was-validated');
      requiredFields.forEach(function (field) {
        field.classList.remove('is-valid', 'is-invalid');
      });
    });
  }

  /* ==========================================================
     6. Active navbar link highlighting (scroll-spy)
  ========================================================== */
  var navLinks = document.querySelectorAll('.site-header .nav-link[href^="#"]');
  var sections = Array.prototype.slice.call(navLinks)
    .map(function (link) { return document.querySelector(link.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          var isCurrent = link.getAttribute('href') === '#' + entry.target.id;
          link.classList.toggle('active', isCurrent);
          if (isCurrent) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });

    sections.forEach(function (section) { spy.observe(section); });
  }

  /* ==========================================================
     7. Animated counters for hero statistics (placeholders)
  ========================================================== */
  var counters = document.querySelectorAll('[data-count]');

  function animateCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (prefersReducedMotion) { el.textContent = target; return; }

    var duration = 1200;
    var start = null;
    function step(timestamp) {
      if (!start) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      el.textContent = Math.round(target * progress);
      if (progress < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window && counters.length) {
    var counterObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });

    counters.forEach(function (el) { counterObserver.observe(el); });
  } else {
    counters.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
  }

  /* ==========================================================
     8. Back-to-top button
  ========================================================== */
  var backToTop = document.getElementById('backToTop');

  if (backToTop) {
    window.addEventListener('scroll', function () {
      backToTop.classList.toggle('show', window.pageYOffset > 600);
    }, { passive: true });

    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }
})();
