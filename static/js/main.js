/**
 * main.js — Smart City Resource Allocation System
 * Shared utilities: navbar toggle, API helpers, form validation, spinners.
 */

/* ── Navbar mobile toggle ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');

  if (toggle && navLinks) {
    toggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!toggle.contains(e.target) && !navLinks.contains(e.target)) {
        navLinks.classList.remove('open');
      }
    });
  }

  // Navbar shadow on scroll
  const navbar = document.getElementById('main-navbar');
  window.addEventListener('scroll', () => {
    if (navbar) {
      navbar.style.boxShadow = window.scrollY > 10
        ? '0 4px 30px rgba(0,0,0,0.5)'
        : 'none';
    }
  });
});

/* ── API helper ─────────────────────────────────────────────────────────────── */
/**
 * Post JSON to a Flask API endpoint.
 * @param {string} url - API URL
 * @param {object} data - Request payload
 * @returns {Promise<object>} Parsed JSON response
 * @throws {Error} If network error or non-2xx status
 */
async function apiPost(url, data) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const json = await response.json();
  if (!response.ok || json.error) {
    throw new Error(json.error || `HTTP ${response.status}`);
  }
  return json;
}

/* ── Loading spinner helpers ────────────────────────────────────────────────── */
/**
 * Show a spinner inside a container element, replacing its content.
 * @param {HTMLElement} el - Container element
 * @param {string} [msg='Computing...'] - Loading message
 */
function showSpinner(el, msg = 'Computing...') {
  el.innerHTML = `
    <div class="spinner-wrap">
      <div class="spinner"></div>
      <span>${msg}</span>
    </div>`;
}

/**
 * Show an error alert in a container element.
 * @param {HTMLElement} el - Container element
 * @param {string} message - Error message text
 */
function showError(el, message) {
  el.innerHTML = `
    <div class="alert alert-error">
      ⚠️ <span>${message}</span>
    </div>`;
}

/**
 * Show a success alert in a container element.
 * @param {HTMLElement} el - Container element
 * @param {string} message - Success message text
 */
function showSuccess(el, message) {
  el.innerHTML = `
    <div class="alert alert-success">
      ✅ <span>${message}</span>
    </div>`;
}

/* ── Input validation helpers ───────────────────────────────────────────────── */
/**
 * Validate that a form input has a positive integer value.
 * Adds/removes error class and shows field-level error message.
 * @param {HTMLInputElement} input - The input element
 * @param {string} [errorMsg] - Override error message
 * @returns {boolean} True if valid
 */
function validatePositiveInt(input, errorMsg) {
  const val = parseInt(input.value, 10);
  const errEl = input.parentElement.querySelector('.field-error');
  if (!isNaN(val) && val > 0) {
    input.classList.remove('error');
    if (errEl) errEl.classList.remove('visible');
    return true;
  }
  input.classList.add('error');
  if (errEl) {
    errEl.textContent = errorMsg || 'Enter a positive integer';
    errEl.classList.add('visible');
  }
  return false;
}

/**
 * Validate that a form input has a positive number (float).
 * @param {HTMLInputElement} input
 * @param {string} [errorMsg]
 * @returns {boolean}
 */
function validatePositiveFloat(input, errorMsg) {
  const val = parseFloat(input.value);
  const errEl = input.parentElement.querySelector('.field-error');
  if (!isNaN(val) && val > 0) {
    input.classList.remove('error');
    if (errEl) errEl.classList.remove('visible');
    return true;
  }
  input.classList.add('error');
  if (errEl) {
    errEl.textContent = errorMsg || 'Enter a positive number';
    errEl.classList.add('visible');
  }
  return false;
}

/* ── Animation speed helper ─────────────────────────────────────────────────── */
/**
 * Get animation delay in ms from a speed slider (value 1–3).
 * @param {HTMLInputElement} slider
 * @returns {number} Delay in milliseconds
 */
function getAnimDelay(slider) {
  const val = parseInt(slider?.value || '2', 10);
  return [800, 450, 180][val - 1] || 450;
}

/* ── Utility: format large numbers with commas ──────────────────────────────── */
function fmtNum(n) {
  if (n === null || n === undefined) return '∞';
  return Number(n).toLocaleString('en-IN');
}

/* ── Utility: sleep ─────────────────────────────────────────────────────────── */
const sleep = ms => new Promise(res => setTimeout(res, ms));
