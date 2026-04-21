/**
 * greedy.js — Greedy Knapsack Visualization
 * Smart City: Emergency Vehicle Load Optimization
 * Animates item selection with capacity bar and item cards.
 */

(function () {
  'use strict';

  /* ── DOM References ── */
  const itemsBody  = document.getElementById('g-items-body');
  const btnAdd     = document.getElementById('btn-g-add');
  const btnSample  = document.getElementById('btn-g-sample');
  const btnRun     = document.getElementById('btn-g-run');
  const btnPlay    = document.getElementById('btn-g-play');
  const alertBox   = document.getElementById('g-alert');
  const visual     = document.getElementById('g-visual');
  const resultsEl  = document.getElementById('g-results');
  const capBar     = document.getElementById('g-cap-bar');
  const capFill    = document.getElementById('g-cap-fill');
  const capText    = document.getElementById('g-cap-text');
  const statsEl    = document.getElementById('g-stats');
  const speedSlider = document.getElementById('g-speed');
  const speedLabel  = document.getElementById('g-speed-label');

  let rowCount = 0;
  let animData = null;

  /* ── Speed label ── */
  speedSlider.addEventListener('input', () => {
    speedLabel.textContent = ['Slow', 'Medium', 'Fast'][speedSlider.value - 1];
  });

  /* ── Add a table row ── */
  function addRow(name='', weight='', value='') {
    rowCount++;
    const tr = document.createElement('tr');
    tr.id = `g-row-${rowCount}`;
    tr.innerHTML = `
      <td><input class="form-input g-name" type="text" placeholder="Item name" value="${name}" /></td>
      <td><input class="form-input g-weight" type="number" min="0.01" step="0.01" placeholder="kg" value="${weight}" /></td>
      <td><input class="form-input g-value" type="number" min="0" placeholder="value" value="${value}" /></td>
      <td><button class="btn-remove-row" data-row="${rowCount}">✕</button></td>
    `;
    itemsBody.appendChild(tr);
    tr.querySelector('.btn-remove-row').addEventListener('click', () => tr.remove());
  }

  btnAdd.addEventListener('click', () => addRow());

  /* ── Sample data ── */
  btnSample.addEventListener('click', () => {
    itemsBody.innerHTML = '';
    rowCount = 0;
    document.getElementById('g-capacity').value = 60;
    const sample = [
      ['Food Packets', 10, 60],
      ['Medicine Box', 8, 80],
      ['Water Canisters', 15, 45],
      ['Emergency Tools', 5, 70],
      ['Blankets', 20, 30],
      ['First Aid Kit', 6, 90],
      ['Radio Equipment', 12, 50],
    ];
    sample.forEach(([n, w, v]) => addRow(n, w, v));
  });

  /* ── Initialize with 3 default rows ── */
  addRow('Food Packets', 10, 60);
  addRow('Medicine Box', 8, 80);
  addRow('Water Canisters', 15, 45);

  /* ── Alert helpers ── */
  function showAlert(msg, type='error') {
    alertBox.className = `alert alert-${type}`;
    alertBox.innerHTML = (type==='error'?'⚠️ ':'✅ ') + msg;
    alertBox.classList.remove('hidden');
  }
  function clearAlert() { alertBox.classList.add('hidden'); }

  /* ── Gather form data ── */
  function getFormData() {
    const capacity = parseFloat(document.getElementById('g-capacity').value);
    if (isNaN(capacity) || capacity <= 0) {
      document.getElementById('g-capacity').classList.add('error');
      return null;
    }
    document.getElementById('g-capacity').classList.remove('error');

    const rows = itemsBody.querySelectorAll('tr');
    const items = [];
    let valid = true;

    rows.forEach(row => {
      const name   = row.querySelector('.g-name')?.value.trim() || 'Item';
      const weight = parseFloat(row.querySelector('.g-weight')?.value);
      const value  = parseFloat(row.querySelector('.g-value')?.value);
      if (isNaN(weight) || weight <= 0 || isNaN(value) || value < 0) {
        valid = false;
        if (row.querySelector('.g-weight')) row.querySelector('.g-weight').classList.add('error');
        if (row.querySelector('.g-value'))  row.querySelector('.g-value').classList.add('error');
      } else {
        if (row.querySelector('.g-weight')) row.querySelector('.g-weight').classList.remove('error');
        if (row.querySelector('.g-value'))  row.querySelector('.g-value').classList.remove('error');
        items.push({ name, weight, value });
      }
    });

    if (!valid || items.length === 0) return null;
    return { capacity, items };
  }

  /* ── Run button ── */
  btnRun.addEventListener('click', async () => {
    clearAlert();
    const formData = getFormData();
    if (!formData) { showAlert('Please fill all item fields with valid positive numbers.'); return; }

    btnRun.disabled = true;
    btnRun.textContent = 'Optimizing...';
    showSpinner(visual, 'Running Greedy Knapsack...');
    resultsEl.classList.add('hidden');
    capBar.classList.add('hidden');
    statsEl.classList.add('hidden');

    try {
      const data = await apiPost('/api/greedy', formData);
      animData = { data, capacity: formData.capacity };
      renderResults(data, formData.capacity);
      renderVisual(data, formData.capacity, false);
      btnPlay.disabled = false;
      btnPlay.textContent = '▶ Play Animation';
    } catch (err) {
      showAlert(err.message);
      visual.innerHTML = `<div class="visual-placeholder"><div class="ph-icon">❌</div><span>${err.message}</span></div>`;
    } finally {
      btnRun.disabled = false;
      btnRun.textContent = '⚡ Optimize Load';
    }
  });

  /* ── Play animation ── */
  btnPlay.addEventListener('click', async () => {
    if (!animData) return;
    btnPlay.disabled = true;
    btnPlay.textContent = '⏳ Animating...';
    renderVisual(animData.data, animData.capacity, true);
    await sleep(animData.data.selected.length * getAnimDelay(speedSlider) + 600);
    btnPlay.disabled = false;
    btnPlay.textContent = '▶ Replay Animation';
  });

  /* ── Results panel ── */
  function renderResults(data, capacity) {
    // Update capacity bar
    const pct = Math.min(100, (data.total_weight / capacity) * 100);
    capBar.classList.remove('hidden');
    capFill.style.width = pct + '%';
    capFill.className = 'capacity-bar-fill' + (pct > 90 ? ' full' : pct > 70 ? ' near' : '');
    capText.textContent = `${data.total_weight} / ${capacity} kg`;

    // Stats
    statsEl.classList.remove('hidden');
    document.getElementById('g-stat-weight').textContent = `${data.total_weight} kg`;
    document.getElementById('g-stat-value').textContent = fmtNum(data.total_value);
    document.getElementById('g-stat-items').textContent = data.selected.length;

    // Text results
    let html = `<div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);margin-bottom:10px;">Selection Result</div>`;
    if (data.selected.length) {
      html += `<div style="color:var(--accent-green);margin-bottom:6px;font-weight:600;">✅ Selected Items:</div>`;
      data.selected.forEach(it => {
        html += `<div style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.04);color:var(--text-dim);">`
          + `<span style="color:var(--text-primary);">${it.name}</span> `
          + `— ⚖️ ${it.weight_taken}kg `
          + `(${(it.fraction*100).toFixed(0)}%) `
          + `💎 +${it.value_added} benefit</div>`;
      });
    }
    if (data.skipped.length) {
      html += `<div style="color:var(--text-muted);margin:8px 0 4px;font-size:0.85rem;">Skipped: ${data.skipped.map(s=>s.name).join(', ')}</div>`;
    }
    resultsEl.innerHTML = html;
    resultsEl.classList.remove('hidden');
  }

  /* ── Visual rendering (with optional animation) ── */
  function renderVisual(data, capacity, animate) {
    visual.innerHTML = '';

    // All items sorted by ratio (sorted_items from API)
    const allItems = data.sorted_items || [];
    const selectedNames = new Set(data.selected.map(s => s.name));
    const delay = getAnimDelay(speedSlider);

    // Header
    const hdr = document.createElement('div');
    hdr.style.cssText = 'font-size:0.8rem;color:var(--text-muted);margin-bottom:12px;';
    hdr.textContent = `Items organized by Emergency Priority. Capacity: ${capacity} kg`;
    visual.appendChild(hdr);

    // Item cards container
    const grid = document.createElement('div');
    grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-start;';
    visual.appendChild(grid);

    allItems.forEach((item, idx) => {
      const isSelected = selectedNames.has(item.name);
      const selData = data.selected.find(s => s.name === item.name);
      const pct = selData ? (selData.fraction * 100).toFixed(0) : 0;

      const card = document.createElement('div');
      card.style.cssText = `
        background:${isSelected ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.08)'};
        border:1px solid ${isSelected ? 'rgba(16,185,129,0.4)' : 'rgba(100,116,139,0.2)'};
        border-radius:10px;padding:12px;min-width:140px;max-width:170px;
        transition:all 0.4s ease;
        ${animate ? 'opacity:0;transform:translateY(12px);' : ''}
      `;
      card.innerHTML = `
        <div style="font-weight:700;color:${isSelected?'var(--accent-green)':'var(--text-muted)'};margin-bottom:4px;font-size:0.9rem;">${item.name}</div>
        <div style="font-size:0.78rem;color:var(--text-muted);">⚖️ ${item.weight} kg</div>
        <div style="font-size:0.78rem;color:var(--text-muted);">💎 ${item.value} val</div>
        ${isSelected ? `<div style="font-size:0.72rem;color:var(--accent-green);margin-top:4px;font-weight:600;">✅ ${pct}% taken</div>` : `<div style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;">—  skipped</div>`}
      `;

      if (isSelected) {
        card.style.boxShadow = '0 0 12px rgba(16,185,129,0.2)';
      }

      grid.appendChild(card);

      if (animate) {
        const order = data.selection_order.indexOf(item.name);
        const animDelay = order >= 0 ? order * delay : (allItems.length + idx) * delay;
        setTimeout(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        }, animDelay + 100);
      }
    });

    // Animated capacity bar inside visual
    if (animate) {
      const barWrap = document.createElement('div');
      barWrap.style.cssText = 'margin-top:14px;';
      barWrap.innerHTML = `
        <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:6px;">🚑 Vehicle Loading Progress</div>
        <div style="height:12px;background:rgba(255,255,255,0.05);border-radius:6px;overflow:hidden;">
          <div id="g-vis-bar" style="height:100%;border-radius:6px;width:0%;background:var(--accent-green);transition:width 0.4s ease,background 0.4s ease;"></div>
        </div>
        <div id="g-vis-bar-label" style="font-size:0.75rem;color:var(--text-muted);margin-top:4px;">0 / ${capacity} kg</div>
      `;
      visual.appendChild(barWrap);

      // Animate bar filling with each selected item
      let cumWeight = 0;
      data.selected.forEach((sel, i) => {
        setTimeout(() => {
          cumWeight += sel.weight_taken;
          const pct = Math.min(100, (cumWeight / capacity) * 100);
          const bar = document.getElementById('g-vis-bar');
          const lbl = document.getElementById('g-vis-bar-label');
          if (bar) {
            bar.style.width = pct + '%';
            bar.style.background = pct > 90 ? 'var(--accent-red)' : pct > 70 ? 'var(--accent-amber)' : 'var(--accent-green)';
          }
          if (lbl) lbl.textContent = `${cumWeight.toFixed(1)} / ${capacity} kg`;
        }, (i + 1) * delay);
      });
    }
  }

})();
