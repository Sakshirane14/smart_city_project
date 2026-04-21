/**
 * bnb.js — Branch and Bound TSP Visualization
 * Smart City: Optimal Multi-Stop Route Planning
 * Uses vis-network for city graph + D3 tree layout for B&B search tree.
 */

(function () {
  'use strict';

  /* ── DOM References ── */
  const btnGen      = document.getElementById('btn-bnb-gen');
  const btnSample   = document.getElementById('btn-bnb-sample');
  const btnRun      = document.getElementById('btn-bnb-run');
  const btnPlay     = document.getElementById('btn-bnb-play');
  const alertBox    = document.getElementById('bnb-alert');
  const treeVisual  = document.getElementById('bnb-tree-visual');
  const resultsEl   = document.getElementById('bnb-results');
  const statsEl     = document.getElementById('bnb-stats');
  const pathPanel   = document.getElementById('bnb-path-panel');
  const pathDisplay = document.getElementById('bnb-path-display');
  const namesGrid   = document.getElementById('bnb-names-grid');
  const matrixWrap  = document.getElementById('bnb-matrix-wrap');
  const speedSlider = document.getElementById('bnb-speed');
  const speedLabel  = document.getElementById('bnb-speed-label');

  let animData  = null;
  let currentN  = 4;
  let cityNetwork = null;

  const ALIASES = ['Warehouse Depot', 'Hospital', 'Market', 'Residence', 'School', 'Garbage Center', 'Fire Station', 'Police', 'Service Depot'];

  /* ── Speed label ── */
  speedSlider.addEventListener('input', () => {
    speedLabel.textContent = ['Slow', 'Medium', 'Fast'][speedSlider.value - 1];
  });

  /* ── Generate city names + cost matrix inputs ── */
  function generateInputs(n, prefillNames, prefillMatrix) {
    currentN = n;

    // City name fields (dropdowns)
    namesGrid.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const grp = document.createElement('div');
      grp.className = 'form-group';
      
      let selectHtml = `<select id="bnb-name-${i}" class="form-input">`;
      ALIASES.forEach(alias => {
        const isSelected = prefillNames ? alias === prefillNames[i] : (i === 0 && alias==='Warehouse Depot' ? 'selected' : (i > 0 && alias === ALIASES[i] ? 'selected' : ''));
        selectHtml += `<option value="${alias}" ${isSelected ? 'selected' : ''}>${alias}</option>`;
      });
      selectHtml += `</select>`;

      grp.innerHTML = `<label class="form-label">City ${i} Name</label>` + selectHtml;
      namesGrid.appendChild(grp);
    }

    // Cost matrix
    matrixWrap.innerHTML = '';
    const table = document.createElement('table');
    table.style.cssText = 'border-collapse:separate;border-spacing:4px;';

    // Header
    const thead = document.createElement('thead');
    const hRow = document.createElement('tr');
    hRow.appendChild(Object.assign(document.createElement('th'), { style: 'background:none;', innerHTML: '' }));
    for (let j = 0; j < n; j++) {
      const th = document.createElement('th');
      th.innerText = `C${j}`;
      th.style.cssText = 'background:rgba(0,212,255,0.07);color:var(--accent-cyan);font-size:0.72rem;text-align:center;padding:5px 8px;border-radius:4px;min-width:52px;';
      hRow.appendChild(th);
    }
    thead.appendChild(hRow);
    table.appendChild(thead);

    // Rows
    const tbody = document.createElement('tbody');
    for (let i = 0; i < n; i++) {
      const tr = document.createElement('tr');
      const rowLabel = document.createElement('td');
      rowLabel.innerText = `C${i}`;
      rowLabel.style.cssText = 'color:var(--accent-cyan);font-size:0.72rem;text-align:center;padding:5px 6px;background:rgba(0,212,255,0.07);border-radius:4px;';
      tr.appendChild(rowLabel);

      for (let j = 0; j < n; j++) {
        const td = document.createElement('td');
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.id = `bnb-cell-${i}-${j}`;
        inp.style.cssText = 'width:52px;text-align:center;';
        inp.className = 'matrix-cell' + (i === j ? ' diagonal' : '');
        if (i === j) {
          inp.value = 0; inp.disabled = true;
          inp.style.cssText += 'background:rgba(0,212,255,0.06);color:var(--accent-cyan);pointer-events:none;';
        } else {
          inp.value = prefillMatrix ? (prefillMatrix[i]?.[j] ?? 0) : 0;
          inp.placeholder = '0 = no route';
        }
        td.appendChild(inp);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    matrixWrap.appendChild(table);
  }

  /* ── Initial state ── */
  generateInputs(4, null, null);

  /* ── Gen button ── */
  btnGen.addEventListener('click', () => {
    const n = parseInt(document.getElementById('bnb-cities').value, 10);
    if (isNaN(n) || n < 3 || n > 8) {
      document.getElementById('bnb-cities').classList.add('error'); return;
    }
    document.getElementById('bnb-cities').classList.remove('error');
    generateInputs(n, null, null);
  });

  /* ── Sample data ── */
  btnSample.addEventListener('click', () => {
    document.getElementById('bnb-cities').value = 4;
    generateInputs(4,
      ['Depot', 'Zone A', 'Zone B', 'Zone C'],
      [[0,10,8,9],[10,0,5,7],[8,5,0,6],[9,7,6,0]]
    );
  });

  /* ── Alert helpers ── */
  function showAlert(msg, type = 'error') {
    alertBox.className = `alert alert-${type}`;
    alertBox.innerHTML = (type==='error'?'⚠️ ':'✅ ') + msg;
    alertBox.classList.remove('hidden');
  }
  function clearAlert() { alertBox.classList.add('hidden'); }

  /* ── Get form data ── */
  function getFormData() {
    const n = currentN;
    const names = Array.from({length:n}, (_, i) =>
      document.getElementById(`bnb-name-${i}`)?.value.trim() || `City ${i}`
    );
    const matrix = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        const val = parseFloat(document.getElementById(`bnb-cell-${i}-${j}`)?.value || 0);
        row.push(isNaN(val) ? 0 : val);
      }
      matrix.push(row);
    }
    return { cities: n, names, matrix };
  }

  /* ── Run button ── */
  btnRun.addEventListener('click', async () => {
    clearAlert();
    const fd = getFormData();

    btnRun.disabled = true;
    btnRun.textContent = 'Computing...';
    treeVisual.innerHTML = '<div class="visual-placeholder"><div class="ph-icon">⏳</div><span>Computing...</span></div>';
    resultsEl.classList.add('hidden');
    statsEl.classList.add('hidden');
    pathPanel.classList.add('hidden');

    try {
      const data = await apiPost('/api/bnb', fd);
      animData = data;
      renderBnBTree(data, false);
      renderStats(data);
      renderPathPanel(data);
      renderResultText(data);
      btnPlay.disabled = false;
      btnPlay.textContent = '▶ Animate Tree Search';
    } catch (err) {
      showAlert(err.message);
      treeVisual.innerHTML = `<div class="visual-placeholder"><span>${err.message}</span></div>`;
    } finally {
      btnRun.disabled = false;
      btnRun.textContent = '⚡ Find Optimal Route';
    }
  });

  /* ── Play animation (animate B&B Tree expansion) ── */
  btnPlay.addEventListener('click', async () => {
    if (!animData) return;
    btnPlay.disabled = true;
    btnPlay.textContent = '⏳ Animating...';
    renderBnBTree(animData, true);
    btnPlay.disabled = false;
    btnPlay.textContent = '▶ Replay Tree Animation';
  });

  /* ── Render Branch & Bound tree using D3 ── */
  function renderBnBTree(data, animate = false) {
    treeVisual.innerHTML = '';
    if (!data.tree_nodes || data.tree_nodes.length === 0) return;

    const W = treeVisual.clientWidth || 700;
    const H = Math.max(400, data.tree_nodes.length * 30);

    // Build D3 hierarchy
    const nodeMap = {};
    data.tree_nodes.forEach(n => { nodeMap[n.id] = { ...n, children: [] }; });
    const roots = [];
    data.tree_nodes.forEach(n => {
      if (n.parent_id === null || n.parent_id === undefined) {
        roots.push(nodeMap[n.id]);
      } else if (nodeMap[n.parent_id]) {
        nodeMap[n.parent_id].children.push(nodeMap[n.id]);
      }
    });

    if (roots.length === 0) return;
    const root = roots[0];

    const treeLayout = d3.tree().size([W - 80, H - 60]);
    const hierarchy = d3.hierarchy(root, d => d.children.length > 0 ? d.children : null);
    treeLayout(hierarchy);

    const svg = d3.select(treeVisual)
      .append('svg')
      .attr('width', W)
      .attr('height', H)
      .style('background', 'transparent');

    const g = svg.append('g').attr('transform', 'translate(40,30)');

    // Links
    const link = g.selectAll('.tree-link')
      .data(hierarchy.links())
      .enter().append('path')
      .attr('class', 'tree-link')
      .attr('fill', 'none')
      .attr('stroke', d => d.target.data.pruned ? 'rgba(239,68,68,0.3)' : 'rgba(0,212,255,0.25)')
      .attr('stroke-width', 1.5)
      .attr('d', d3.linkVertical()
        .x(d => d.x)
        .y(d => d.y)
      )
      .style('opacity', animate ? 0 : 1);

    // Nodes
    const node = g.selectAll('.tree-node')
      .data(hierarchy.descendants())
      .enter().append('g')
      .attr('class', 'tree-node')
      .attr('transform', d => `translate(${d.x},${d.y})`)
      .style('opacity', animate ? 0 : 1);

    // Circles
    node.append('circle')
      .attr('r', 14)
      .attr('fill', d => d.data.pruned ? 'rgba(239,68,68,0.15)' : 'rgba(0,212,255,0.12)')
      .attr('stroke', d => d.data.pruned ? '#ef4444' : '#00d4ff')
      .attr('stroke-width', 1.5);

    // Path label (shortened)
    node.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', '9px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('fill', d => d.data.pruned ? '#ef4444' : '#00d4ff')
      .text(d => d.data.path ? d.data.path.join('→') : '');

    // Bound label
    node.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '2.5em')
      .attr('font-size', '8px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('fill', '#64748b')
      .text(d => d.data.bound !== null ? `b=${d.data.bound}` : '');

    // Pruned label
    node.filter(d => d.data.pruned)
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-2em')
      .attr('font-size', '8px')
      .attr('fill', '#ef4444')
      .text('PRUNED');

    if (animate) {
      const delayScale = getAnimDelay(speedSlider);
      node.transition()
        .duration(400)
        .delay((d, i) => i * (delayScale / 2))
        .style('opacity', 1);

      link.transition()
        .duration(400)
        .delay((d, i) => d.target.depth * (delayScale / 2))
        .style('opacity', 1);
    }
  }

  /* ── Stats panel ── */
  function renderStats(data) {
    statsEl.classList.remove('hidden');
    document.getElementById('bnb-stat-cost').textContent = data.optimal_cost;
    document.getElementById('bnb-stat-nodes').textContent = data.tree_nodes.length;
    document.getElementById('bnb-stat-pruned').textContent = data.tree_nodes.filter(n => n.pruned).length;
  }

  /* ── Optimal path panel ── */
  function renderPathPanel(data) {
    const names = data.city_names;
    const pathStr = data.optimal_path.map(i => names[i] || `City ${i}`).join(' → ');
    pathDisplay.innerHTML = `
      <div style="color:var(--accent-amber);font-size:0.85rem;margin-bottom:6px;">🏆 Optimal Tour:</div>
      <div style="color:var(--accent-cyan);">${pathStr}</div>
      <div style="color:var(--text-muted);margin-top:6px;font-size:0.78rem;">Total Cost: <span style="color:var(--accent-amber);font-weight:700;">${data.optimal_cost}</span></div>`;
    pathPanel.classList.remove('hidden');
  }

  /* ── Result text ── */
  function renderResultText(data) {
    const names = data.city_names;
    const pathStr = data.optimal_path.map(i => names[i] || `City ${i}`).join(' → ');
    resultsEl.innerHTML = `
      <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);margin-bottom:10px;">Optimal TSP Route</div>
      <div style="color:var(--accent-cyan);font-size:1rem;font-weight:700;margin-bottom:8px;">${pathStr}</div>
      <div>Total Distance/Cost: <span style="color:var(--accent-amber);font-weight:700;font-size:1.1rem;">${data.optimal_cost}</span></div>
      <div style="color:var(--text-muted);font-size:0.82rem;margin-top:6px;">
        ${data.tree_nodes.length} nodes explored, ${data.tree_nodes.filter(n=>n.pruned).length} pruned
      </div>`;
    resultsEl.classList.remove('hidden');
  }

})();
