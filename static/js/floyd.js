/**
 * floyd.js — Floyd-Warshall All-Pairs Shortest Path Visualization
 * Smart City: City-Wide Network Analysis
 * Renders an animated NxN matrix with cell-level highlighting per step.
 */

(function () {
  'use strict';

  /* ── DOM References ── */
  const btnGen      = document.getElementById('btn-fw-gen');
  const btnSample   = document.getElementById('btn-fw-sample');
  const btnRun      = document.getElementById('btn-fw-run');
  const btnPlay     = document.getElementById('btn-fw-play');
  const alertBox    = document.getElementById('fw-alert');
  const visual      = document.getElementById('fw-visual');
  const resultsEl   = document.getElementById('fw-results');
  const matrixWrap  = document.getElementById('fw-matrix-wrap');
  const stepInfo    = document.getElementById('fw-step-info');
  const speedSlider = document.getElementById('fw-speed');
  const speedLabel  = document.getElementById('fw-speed-label');

  let animData = null;
  let currentN = 4;
  let network = null;

  const ALIASES = ['Hospital', 'Market', 'Residence', 'School', 'Garbage Center', 'Fire Station', 'Police', 'Depot'];

  /* ── Speed label ── */
  speedSlider.addEventListener('input', () => {
    speedLabel.textContent = ['Slow', 'Medium', 'Fast'][speedSlider.value - 1];
  });

  /* ── Generate NxN matrix input grid ── */
  function generateMatrix(n, prefill) {
    currentN = n;
    matrixWrap.innerHTML = '';

    // Build grid with CSS
    const table = document.createElement('table');
    table.style.cssText = 'border-collapse:separate;border-spacing:4px;';

    // Header row (col labels)
    const thead = document.createElement('thead');
    const hRow = document.createElement('tr');
    hRow.appendChild(Object.assign(document.createElement('th'), {
      style: 'background:none;', innerHTML: ''
    }));
    for (let j = 0; j < n; j++) {
      const th = document.createElement('th');
      th.innerText = ALIASES[j] || `Z${j}`;
      th.style.cssText = 'background:rgba(14,165,233,0.07);color:var(--accent-cyan);font-size:0.72rem;text-align:center;padding:5px 8px;border-radius:4px;min-width:52px;';
      hRow.appendChild(th);
    }
    thead.appendChild(hRow);
    table.appendChild(thead);

    // Data rows
    const tbody = document.createElement('tbody');
    for (let i = 0; i < n; i++) {
      const tr = document.createElement('tr');

      // Row label
      const rowLabel = document.createElement('td');
      rowLabel.innerText = ALIASES[i] || `Z${i}`;
      rowLabel.style.cssText = 'color:var(--accent-cyan);font-size:0.72rem;text-align:center;padding:5px 6px;background:rgba(14,165,233,0.07);border-radius:4px;white-space:nowrap;';
      tr.appendChild(rowLabel);

      for (let j = 0; j < n; j++) {
        const td = document.createElement('td');
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'matrix-cell' + (i === j ? ' diagonal' : '');
        input.id = `fw-cell-${i}-${j}`;
        input.style.cssText = 'width:52px;text-align:center;';

        if (i === j) {
          input.value = 0;
          input.disabled = true;
          input.style.cssText += 'background:rgba(0,212,255,0.06);color:var(--accent-cyan);pointer-events:none;';
        } else {
          input.value = prefill ? (prefill[i]?.[j] ?? 999) : 999;
          input.placeholder = '∞';
        }
        td.appendChild(input);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    matrixWrap.appendChild(table);
  }

  /* ── Init ── */
  generateMatrix(4, null);

  /* ── Gen button ── */
  btnGen.addEventListener('click', () => {
    const n = parseInt(document.getElementById('fw-nodes').value, 10);
    if (isNaN(n) || n < 2 || n > 8) {
      document.getElementById('fw-nodes').classList.add('error');
      return;
    }
    document.getElementById('fw-nodes').classList.remove('error');
    generateMatrix(n, null);
  });

  /* ── Sample data ── */
  btnSample.addEventListener('click', () => {
    document.getElementById('fw-nodes').value = 4;
    const sample = [
      [0, 3, 999, 7],
      [8, 0, 2, 999],
      [5, 999, 0, 1],
      [2, 999, 999, 0]
    ];
    generateMatrix(4, sample);
  });

  /* ── Alert helpers ── */
  function showAlert(msg, type = 'error') {
    alertBox.className = `alert alert-${type}`;
    alertBox.innerHTML = (type === 'error' ? '⚠️ ' : '✅ ') + msg;
    alertBox.classList.remove('hidden');
  }
  function clearAlert() { alertBox.classList.add('hidden'); }

  /* ── Get matrix from inputs ── */
  function getMatrix() {
    const n = currentN;
    const matrix = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        const inp = document.getElementById(`fw-cell-${i}-${j}`);
        const val = parseFloat(inp?.value || '999');
        row.push(isNaN(val) ? 999 : val);
      }
      matrix.push(row);
    }
    return matrix;
  }

  /* ── Run button ── */
  btnRun.addEventListener('click', async () => {
    clearAlert();
    const n = currentN;
    const matrix = getMatrix();

    if (n < 2) { showAlert('Need at least 2 nodes.'); return; }

    btnRun.disabled = true;
    btnRun.textContent = 'Computing...';
    resultsEl.classList.add('hidden');

    try {
      const data = await apiPost('/api/floyd', { nodes: n, matrix });
      await animateMatrix(data);
      renderResultText(data);
    } catch (err) {
      showAlert(err.message);
    } finally {
      btnRun.disabled = false;
      btnRun.textContent = '⚡ Compute All Paths';
    }
  });

  /* ── Build a styled HTML matrix table ── */
  function buildMatrixTable(matrix, n, highlightK, updatedCells) {
    const updSet = new Set((updatedCells || []).map(([i, j]) => `${i},${j}`));

    let html = '<table class="floyd-matrix-table" style="margin:0 auto;border-collapse:collapse;"><thead><tr><th></th>';
    for (let j = 0; j < n; j++) html += `<th style="padding:4px 8px;color:var(--text-dim);">${ALIASES[j] || 'Z'+j}</th>`;
    html += '</tr></thead><tbody>';

    for (let i = 0; i < n; i++) {
      html += `<tr><th style="padding:4px 8px;color:var(--text-dim);">${ALIASES[i] || 'Z'+i}</th>`;
      for (let j = 0; j < n; j++) {
        const val = matrix[i][j];
        let bg = 'rgba(255,255,255,0.02)';
        let color = 'white';
        let weight = 'normal';
        let border = '1px solid rgba(255,255,255,0.05)';

        if (val === null) color = 'var(--text-dim)';
        else if (updSet.has(`${i},${j}`)) { bg = 'rgba(16,185,129,0.2)'; color = 'var(--accent-green)'; weight = 'bold'; border = '1px solid var(--accent-green)'; }
        else if (i === highlightK || j === highlightK) { bg = 'rgba(245,158,11,0.15)'; color = 'var(--accent-amber)'; }

        const display = val === null ? '∞' : val;
        html += `<td style="background:${bg};color:${color};font-weight:${weight};border:${border};text-align:center;padding:8px;font-family:'JetBrains Mono',monospace;">${display}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    return html;
  }

  /* ── Animate step-by-step state space progression ── */
  async function animateMatrix(data) {
    visual.innerHTML = '';
    const n = data.num_nodes;
    const delay = getAnimDelay(speedSlider);
    const steps = data.steps;

    let progressionHtml = '<div style="display:flex;flex-direction:column;gap:12px;">';

    for (const step of steps) {
      const k = step.k;
      const updCount = step.updated_cells.length;
      
      const stepBox = document.createElement('div');
      stepBox.style.cssText = 'background:rgba(0,212,255,0.05);border:1px solid rgba(0,212,255,0.2);border-radius:8px;padding:12px;animation:fadeInUp 0.3s ease;';
      
      let header = `<div style="font-size:0.85rem;color:var(--text-muted);margin-bottom:8px;">
        <strong style="color:var(--accent-amber);">Step k=${k} (${ALIASES[k] || 'Z'+k})</strong>
        — <span style="${updCount > 0 ? 'color:var(--accent-green);font-weight:700;' : ''}">${updCount} paths improved</span>
      </div>`;

      let tableHTML = buildMatrixTable(step.matrix, n, k, step.updated_cells);
      
      stepBox.innerHTML = header + '<div style="overflow-x:auto;">' + tableHTML + '</div>';
      
      visual.appendChild(stepBox);
      visual.scrollTop = visual.scrollHeight;

      await sleep(delay);
    }
  }

  /* ── Result text summary ── */
  function reconstructPathString(pathMatrix, u, v) {
    if (pathMatrix[u][v] === null) return null;
    const path = [u];
    let curr = u;
    while (curr !== v) {
      curr = pathMatrix[curr][v];
      if (curr === null) return null;
      path.push(curr);
    }
    return path.map(p => ALIASES[p] || `Z${p}`).join(' → ');
  }

  function renderResultText(data) {
    const n = data.num_nodes;
    let html = `<div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);margin-bottom:10px;">All-Pairs Shortest Path Result</div>`;

    let content = `<div style="display:flex;flex-direction:column;gap:8px;font-size:0.85rem;">`;

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          const d = data.result_matrix[i][j];
          if (d !== null && d > 0 && d < 999) {
            const pathStr = reconstructPathString(data.path_matrix, i, j);
            // Check if there is an intermediate node!
            const pathArr = pathStr.split(' → ');
            
            let viaStr = "";
            if (pathArr.length > 2) {
              const intermediates = pathArr.slice(1, -1).join(', ');
              viaStr = ` <span style="color:var(--text-muted);">(via ${intermediates})</span>`;
            }

            content += `<div style="background:rgba(255,255,255,0.03);padding:6px 12px;border-radius:6px;font-family:'JetBrains Mono',monospace;">
              <span style="color:var(--text-primary);">${ALIASES[i]||'Z'+i}</span> <span style="color:var(--accent-cyan);">→</span> <span style="color:var(--text-primary);">${ALIASES[j]||'Z'+j}</span> = <strong style="color:var(--accent-green);font-size:0.95rem;">${d}</strong>${viaStr}
            </div>`;
          }
        }
      }
    }
    content += `</div>`;
    html += content;

    resultsEl.innerHTML = html;
    resultsEl.classList.remove('hidden');
  }

})();
