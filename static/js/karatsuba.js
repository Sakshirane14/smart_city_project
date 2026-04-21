/**
 * karatsuba.js — Karatsuba Recursive Tree Visualization
 * Smart City: Budget Estimation
 * Renders an SVG recursive tree showing split → multiply → combine steps.
 */

(function () {
  'use strict';

  /* ── DOM References ── */
  const btnRun    = document.getElementById('btn-k-run');
  const btnSample = document.getElementById('btn-k-sample');
  const alertBox  = document.getElementById('k-alert');
  const resultsEl = document.getElementById('k-results');

  /* ── Sample data loader ── */
  btnSample.addEventListener('click', () => {
    document.getElementById('k-water-units').value  = 12345;
    document.getElementById('k-water-cost').value   = 6789;
    document.getElementById('k-elec-units').value   = 98765;
    document.getElementById('k-elec-tariff').value  = 432;
    document.getElementById('k-sensor-count').value = 5000;
    document.getElementById('k-sensor-cost').value  = 2500;
    document.getElementById('k-kit-count').value    = 3000;
    document.getElementById('k-kit-cost').value     = 1500;
  });

  /* ── Gather inputs ── */
  function getInputs() {
    const ids = [
      ['k-water-units','k-water-cost'],
      ['k-elec-units','k-elec-tariff'],
      ['k-sensor-count','k-sensor-cost'],
      ['k-kit-count','k-kit-cost']
    ];
    const pairs = [];
    let valid = true;
    for (const [aId, bId] of ids) {
      const aEl = document.getElementById(aId);
      const bEl = document.getElementById(bId);
      const a = parseInt(aEl.value, 10);
      const b = parseInt(bEl.value, 10);
      if (isNaN(a) || a < 0) { aEl.classList.add('error'); valid = false; }
      else aEl.classList.remove('error');
      if (isNaN(b) || b < 0) { bEl.classList.add('error'); valid = false; }
      else bEl.classList.remove('error');
      pairs.push([a, b]);
    }
    return valid ? pairs : null;
  }

  /* ── Show alert ── */
  function showAlert(msg, type = 'error') {
    alertBox.className = `alert alert-${type}`;
    alertBox.textContent = (type === 'error' ? '⚠️ ' : '✅ ') + msg;
    alertBox.classList.remove('hidden');
  }
  function clearAlert() { alertBox.classList.add('hidden'); }

  /* ── Run button ── */
  btnRun.addEventListener('click', async () => {
    clearAlert();
    const pairs = getInputs();
    if (!pairs) { showAlert('All fields must be non-negative integers.'); return; }

    btnRun.disabled = true;
    btnRun.textContent = 'Computing...';
    showSpinner(visual, 'Running Karatsuba recursion...');
    resultsEl.classList.add('hidden');

    try {
      const data = await apiPost('/api/karatsuba', { pairs });
      renderResults(data);
    } catch (err) {
      showAlert(err.message);
    } finally {
      btnRun.disabled = false;
      btnRun.textContent = '⚡ Calculate Budget';
    }
  });



})();
