/**
 * backtracking.js — N-Queens Backtracking Visualization
 * Smart City: Conflict-Free Sensor Placement
 * Renders a chessboard-style city grid and animates queen placement / backtracking.
 */

(function () {
  'use strict';

  /* ── DOM References ── */
  const nInput      = document.getElementById('nq-n');
  const nSlider     = document.getElementById('nq-slider');
  const sliderVal   = document.getElementById('nq-slider-val');
  const btnRun      = document.getElementById('btn-nq-run');
  const btnPlay     = document.getElementById('btn-nq-play');
  const btnReset    = document.getElementById('btn-nq-reset');
  const alertBox    = document.getElementById('nq-alert');
  const visual      = document.getElementById('nq-visual');
  const resultsEl   = document.getElementById('nq-results');
  const statsEl     = document.getElementById('nq-stats');
  const speedSlider = document.getElementById('nq-speed');
  const speedLabel  = document.getElementById('nq-speed-label');
  const stepCounter = document.getElementById('nq-step-counter');
  const stepDisplay = document.getElementById('nq-step-display');
  const actionDisplay = document.getElementById('nq-action-display');

  let animData      = null;
  let isAnimating   = false;
  let stopAnimation = false;
  let currentSolIdx = 0;

  /* ── Speed label ── */
  speedSlider.addEventListener('input', () => {
    speedLabel.textContent = ['Slow', 'Medium', 'Fast'][speedSlider.value - 1];
  });

  /* ── Sync slider ↔ number input ── */
  nSlider.addEventListener('input', () => {
    nInput.value    = nSlider.value;
    sliderVal.textContent = nSlider.value;
  });
  nInput.addEventListener('input', () => {
    const v = Math.min(12, Math.max(4, parseInt(nInput.value, 10) || 8));
    nSlider.value   = v;
    sliderVal.textContent = v;
  });

  /* ── Alert helpers ── */
  function showAlert(msg, type = 'error') {
    alertBox.className = `alert alert-${type}`;
    alertBox.innerHTML = (type==='error'?'⚠️ ':'✅ ') + msg;
    alertBox.classList.remove('hidden');
  }
  function clearAlert() { alertBox.classList.add('hidden'); }

  /* ── Build empty chessboard ── */
  function buildBoard(n, boardState) {
    visual.innerHTML = '';

    const boardWrap = document.createElement('div');
    boardWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;';

    const boardEl = document.createElement('div');
    boardEl.id = 'nq-board-el';
    boardEl.style.cssText = `
      display:grid;
      grid-template-columns:repeat(${n}, 1fr);
      max-width:min(${n * 52}px, 100%);
      border:2px solid rgba(0,212,255,0.3);
      border-radius:8px;
      overflow:hidden;
      box-shadow:0 0 20px rgba(0,212,255,0.15);
    `;

    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        const cell = document.createElement('div');
        cell.id = `nq-cell-${row}-${col}`;
        const isLight = (row + col) % 2 === 0;

        let hasQueen = false;
        let cellClass = isLight ? 'light' : 'dark';

        if (boardState) {
          const state = boardState[row]?.[col];
          if (state === 1) { hasQueen = true; cellClass += ' placed'; }
        }

        cell.className = `queen-cell ${cellClass}`;
        cell.style.cssText = `
          width:${Math.min(52, Math.floor(500 / n))}px;
          height:${Math.min(52, Math.floor(500 / n))}px;
          font-size:${n <= 6 ? 1.4 : n <= 8 ? 1.1 : 0.85}rem;
          display:flex;align-items:center;justify-content:center;
          position:relative;user-select:none;
          background:${cellClass.includes('placed') ? 'rgba(16,185,129,0.25)' : isLight ? '#1a2540' : '#0f1a30'};
        `;
        cell.innerHTML = hasQueen ? '<span title="📡 Tower">📡</span>' : '';
        boardEl.appendChild(cell);
      }
    }

    // Row/Col labels
    const labelRow = document.createElement('div');
    labelRow.style.cssText = 'display:flex;gap:4px;justify-content:center;flex-wrap:wrap;';
    for (let i = 0; i < n; i++) {
      const lbl = document.createElement('span');
      lbl.style.cssText = `font-size:0.65rem;color:var(--text-muted);font-family:'JetBrains Mono',monospace;width:${Math.min(52,Math.floor(500/n))}px;text-align:center;`;
      lbl.textContent = `C${i}`;
      labelRow.appendChild(lbl);
    }

    boardWrap.appendChild(boardEl);
    boardWrap.appendChild(labelRow);
    visual.appendChild(boardWrap);
  }

  /* ── Update a single cell ── */
  function updateCell(row, col, action) {
    const cell = document.getElementById(`nq-cell-${row}-${col}`);
    if (!cell) return;

    // Reset class
    const isLight = (row + col) % 2 === 0;
    cell.className = `queen-cell ${isLight ? 'light' : 'dark'}`;

    if (action === 'place') {
      cell.classList.add('placed');
      cell.style.background = 'rgba(16,185,129,0.25)';
      cell.innerHTML = '<span>📡</span>';
    } else if (action === 'conflict') {
      cell.classList.add('conflict');
      cell.style.background = 'rgba(239,68,68,0.35)';
      cell.innerHTML = '<span style="opacity:0.5;">⛔</span>';
      setTimeout(() => {
        cell.className = `queen-cell ${isLight ? 'light' : 'dark'}`;
        cell.style.background = isLight ? '#1a2540' : '#0f1a30';
        cell.innerHTML = '';
      }, 350);
    } else if (action === 'backtrack') {
      cell.style.background = 'rgba(100,116,139,0.2)';
      cell.innerHTML = '';
      setTimeout(() => {
        cell.style.background = isLight ? '#1a2540' : '#0f1a30';
      }, 250);
    }
  }

  /* ── Run button ── */
  btnRun.addEventListener('click', async () => {
    clearAlert();
    stopAnimation = true;  // stop any running animation
    await sleep(100);

    const n = parseInt(nInput.value, 10);
    const allSolutions = document.getElementById('nq-all-solutions').checked;

    if (isNaN(n) || n < 4 || n > 12) {
      showAlert('N must be between 4 and 12'); return;
    }

    btnRun.disabled = true;
    btnRun.textContent = 'Computing...';
    buildBoard(n, null);
    statsEl.classList.add('hidden');
    resultsEl.classList.add('hidden');
    stepCounter.classList.add('hidden');

    try {
      const data = await apiPost('/api/nqueens', { n, all_solutions: allSolutions });
      animData = data;

      // Show final solution on board immediately
      if (data.solutions && data.solutions.length > 0) {
        currentSolIdx = 0;
        const board = Array.from({length:n}, () => Array(n).fill(0));
        data.solutions[0].forEach((col, row) => { board[row][col] = 1; });
        buildBoard(n, board);
      }

      renderStats(data);
      renderResultText(data, currentSolIdx);

      btnPlay.disabled = false;
      btnPlay.textContent = '▶ Play Animation';
      btnReset.disabled = false;

    } catch (err) {
      showAlert(err.message);
    } finally {
      btnRun.disabled = false;
      btnRun.textContent = '⚡ Place Sensors';
    }
  });

  /* ── Play animation ── */
  btnPlay.addEventListener('click', async () => {
    if (!animData || isAnimating) return;

    const shouldAnimate = document.getElementById('nq-animate').checked;
    if (!shouldAnimate) {
      showAlert('Enable "Animate step-by-step" checkbox first.', 'error');
      return;
    }

    btnPlay.disabled = true;
    btnPlay.textContent = '⏳ Animating...';
    isAnimating = true;
    stopAnimation = false;

    await runAnimation(animData);

    isAnimating = false;
    btnPlay.disabled = false;
    btnPlay.textContent = '▶ Replay Animation';
  });

  /* ── Reset button ── */
  btnReset.addEventListener('click', () => {
    stopAnimation = true;
    isAnimating = false;
    const n = parseInt(nInput.value, 10) || 8;
    buildBoard(n, null);
    statsEl.classList.add('hidden');
    resultsEl.classList.add('hidden');
    stepCounter.classList.add('hidden');
    btnPlay.disabled = true;
    animData = null;
  });

  /* ── Step-by-step animation ── */
  async function runAnimation(data) {
    const n = data.n;
    buildBoard(n, null);
    stepCounter.classList.remove('hidden');

    const steps = data.steps || [];
    const delay = getAnimDelay(speedSlider);
    const total = steps.length;

    // Track current board state (queens placed per row)
    const placed = new Array(n).fill(-1);

    for (let i = 0; i < steps.length; i++) {
      if (stopAnimation) break;

      const step = steps[i];
      const { row, col, action } = step;

      stepDisplay.textContent = `Step ${i + 1} / ${total}`;
      actionDisplay.textContent = `Row ${row} | Col ${col} | ${action.toUpperCase()}`;

      if (action === 'place') {
        // Clear previous queen in this row if any
        if (placed[row] !== -1) updateCell(row, placed[row], 'backtrack');
        placed[row] = col;
        updateCell(row, col, 'place');
      } else if (action === 'conflict') {
        updateCell(row, col, 'conflict');
      } else if (action === 'backtrack') {
        if (placed[row] !== -1) updateCell(row, placed[row], 'backtrack');
        placed[row] = -1;
      }

      await sleep(delay);
    }

    // Show final solution
    if (!stopAnimation && data.solutions && data.solutions.length > 0) {
      currentSolIdx = 0;
      const finalBoard = Array.from({length:n}, () => Array(n).fill(0));
      data.solutions[0].forEach((c, r) => { finalBoard[r][c] = 1; });
      buildBoard(n, finalBoard);

      // Show success message
      const msg = document.createElement('div');
      msg.style.cssText = 'background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.4);border-radius:10px;padding:14px 18px;text-align:center;animation:fadeInUp 0.4s ease;margin-top:12px;';
      msg.innerHTML = `
        <div style="font-size:1.1rem;font-weight:700;color:var(--accent-green);">✅ ${n} Sensors Placed — No Interference!</div>
        <div style="font-size:0.82rem;color:var(--text-muted);margin-top:6px;">${data.total_solutions_found} total solutions exist for N=${n}</div>`;
      visual.appendChild(msg);
    }

    stepCounter.classList.remove('hidden');
    stepDisplay.textContent = `Complete — ${steps.length} steps`;
    actionDisplay.textContent = stopAnimation ? 'Animation stopped' : '✅ All sensors placed';
  }

  /* ── Stats ── */
  function renderStats(data) {
    statsEl.classList.remove('hidden');
    document.getElementById('nq-stat-n').textContent = data.n;
    document.getElementById('nq-stat-solutions').textContent = fmtNum(data.total_solutions_found);
    document.getElementById('nq-stat-steps').textContent = data.steps.length + (data.steps_truncated ? '+' : '');
  }

  /* ── Result text ── */
  function renderResultText(data, idx) {
    const list = data.solutions || [];
    if (list.length === 0) {
      resultsEl.innerHTML = '<div class="alert alert-error">⚠️ No solution found</div>';
      document.getElementById('nq-nav-actions')?.classList.add('hidden');
    } else {
      const sol = list[idx];
      resultsEl.innerHTML = `
        <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);margin-bottom:10px;">Solution ${idx+1} — Sensor positions (col per row)</div>
        <div style="font-family:'JetBrains Mono',monospace;color:var(--accent-cyan);font-size:0.9rem;margin-bottom:8px;">[${sol.join(', ')}]</div>
        <div style="font-size:0.82rem;color:var(--text-dim); display:flex; flex-direction:column; gap:2px; margin-top:8px;">
          ${sol.map((col, row) => `<div>Row ${row} → Col ${col}</div>`).join('')}
        </div>
        <div style="margin-top:10px;color:var(--accent-amber);font-size:0.85rem;">
          📊 Total unique solutions for N=${data.n}: <strong>${fmtNum(data.total_solutions_found)}</strong>
        </div>`;
      
      const navActions = document.getElementById('nq-nav-actions');
      if (navActions) {
        navActions.classList.remove('hidden');
        document.getElementById('nq-nav-text').textContent = `Showing Solution ${idx + 1} of ${list.length}`;
        document.getElementById('btn-nq-prev').disabled = idx === 0;
        document.getElementById('btn-nq-next').disabled = idx === list.length - 1;
      }
    }
    resultsEl.classList.remove('hidden');
  }

  /* Navigation UI listeners */
  document.getElementById('btn-nq-prev')?.addEventListener('click', () => {
    if(!animData || currentSolIdx <= 0) return;
    currentSolIdx--;
    const sol = animData.solutions[currentSolIdx];
    const finalBoard = Array.from({length:animData.n}, () => Array(animData.n).fill(0));
    sol.forEach((c, r) => { finalBoard[r][c] = 1; });
    buildBoard(animData.n, finalBoard);
    renderResultText(animData, currentSolIdx);
  });

  document.getElementById('btn-nq-next')?.addEventListener('click', () => {
    if(!animData || currentSolIdx >= animData.solutions.length - 1) return;
    currentSolIdx++;
    const sol = animData.solutions[currentSolIdx];
    const finalBoard = Array.from({length:animData.n}, () => Array(animData.n).fill(0));
    sol.forEach((c, r) => { finalBoard[r][c] = 1; });
    buildBoard(animData.n, finalBoard);
    renderResultText(animData, currentSolIdx);
  });

})();
