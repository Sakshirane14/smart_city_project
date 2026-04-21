/**
 * dijkstra.js — Dijkstra Shortest Path Visualization
 * Smart City: Emergency Vehicle Route Planning
 * Uses vis-network for interactive graph rendering.
 * Animates step-by-step node visits with ambulance route highlight.
 */

(function () {
  'use strict';

  /* ── DOM References ── */
  const edgesBody   = document.getElementById('d-edges-body');
  const btnAdd      = document.getElementById('btn-d-add');
  const btnSample   = document.getElementById('btn-d-sample');
  const btnRun      = document.getElementById('btn-d-run');
  const btnPlay     = document.getElementById('btn-d-play');
  const alertBox    = document.getElementById('d-alert');
  const visual      = document.getElementById('d-visual');
  const resultsEl   = document.getElementById('d-results');
  const distPanel   = document.getElementById('d-dist-panel');
  const distTbody   = document.getElementById('d-dist-tbody');
  const speedSlider = document.getElementById('d-speed');
  const speedLabel  = document.getElementById('d-speed-label');

  let animData  = null;
  let edgeCount = 0;
  let network   = null;   // vis-Network instance

  const ALIASES = ['Hospital', 'Market', 'School', 'Fire Station', 'Residence', 'Garbage Center', 'Police St.', 'Depot', 'Power Plant', 'Water Dept.'];

  /* ── Speed label ── */
  speedSlider.addEventListener('input', () => {
    speedLabel.textContent = ['Slow', 'Medium', 'Fast'][speedSlider.value - 1];
  });

  /* ── Add edge row ── */
  function addEdgeRow(from='', to='', weight='') {
    edgeCount++;
    const tr = document.createElement('tr');
    let opts = '';
    ALIASES.forEach((name, i) => {
        opts += `<option value="${i}">${name}</option>`;
    });

    tr.innerHTML = `
      <td><select class="form-input d-from" style="width:130px;">${opts}</select></td>
      <td><select class="form-input d-to" style="width:130px;">${opts}</select></td>
      <td><input class="form-input d-wt" type="number" min="0" step="any" placeholder="1" value="${weight}" style="width:80px;" /></td>
      <td><button class="btn-remove-row">✕</button></td>
    `;
    
    if(from !== '') tr.querySelector('.d-from').value = from;
    if(to !== '') tr.querySelector('.d-to').value = to;

    edgesBody.appendChild(tr);
    tr.querySelector('.btn-remove-row').addEventListener('click', () => tr.remove());
  }

  btnAdd.addEventListener('click', () => addEdgeRow());

  /* ── Sample data ── */
  btnSample.addEventListener('click', () => {
    edgesBody.innerHTML = '';
    edgeCount = 0;
    document.getElementById('d-nodes').value  = 6;
    document.getElementById('d-source').value = 0;
    const sampleEdges = [[0,1,4],[0,2,2],[1,2,1],[1,3,5],[2,3,8],[2,4,10],[3,4,2],[3,5,6],[4,5,3]];
    sampleEdges.forEach(([f,t,w]) => addEdgeRow(f,t,w));
  });

  /* ── Initialize with default edges ── */
  [[0,1,4],[0,2,1],[2,1,2],[1,3,1],[2,3,5]].forEach(([f,t,w]) => addEdgeRow(f,t,w));

  /* ── Alert helpers ── */
  function showAlert(msg, type='error') {
    alertBox.className = `alert alert-${type}`;
    alertBox.innerHTML = (type==='error'?'⚠️ ':'✅ ') + msg;
    alertBox.classList.remove('hidden');
  }
  function clearAlert() { alertBox.classList.add('hidden'); }

  /* ── Gather form data ── */
  function getFormData() {
    const nodes  = parseInt(document.getElementById('d-nodes').value, 10);
    const source = parseInt(document.getElementById('d-source').value, 10);
    if (isNaN(nodes) || nodes < 2 || nodes > 10) {
      document.getElementById('d-nodes').classList.add('error'); return null;
    }
    document.getElementById('d-nodes').classList.remove('error');
    if (isNaN(source) || source < 0 || source >= nodes) {
      document.getElementById('d-source').classList.add('error'); return null;
    }
    document.getElementById('d-source').classList.remove('error');

    const edgeRows = edgesBody.querySelectorAll('tr');
    const edges = [];
    let valid = true;
    edgeRows.forEach(row => {
      const f = parseInt(row.querySelector('.d-from')?.value, 10);
      const t = parseInt(row.querySelector('.d-to')?.value, 10);
      const w = parseFloat(row.querySelector('.d-wt')?.value);
      if (isNaN(f)||isNaN(t)||isNaN(w)||w<0||f<0||t<0||f>=nodes||t>=nodes) { valid=false; return; }
      edges.push([f, t, w]);
    });
    if (!valid || edges.length === 0) return null;
    return { nodes, source, edges };
  }

  /* ── Run ── */
  btnRun.addEventListener('click', async () => {
    clearAlert();
    const fd = getFormData();
    if (!fd) { showAlert('Check node count, source, and edge values.'); return; }

    btnRun.disabled = true;
    btnRun.textContent = 'Computing...';
    showSpinner(visual, 'Running Dijkstra\'s algorithm...');
    resultsEl.classList.add('hidden');
    distPanel.classList.add('hidden');

    try {
      const data = await apiPost('/api/dijkstra', fd);
      animData = data;
      buildGraph(data, fd.source);
      renderDistTable(data, fd.source, null);
      renderResultText(data);
      btnPlay.disabled = false;
      btnPlay.textContent = '▶ Animate Route';
    } catch (err) {
      showAlert(err.message);
      visual.innerHTML = `<div class="visual-placeholder"><div class="ph-icon">❌</div><span>${err.message}</span></div>`;
    } finally {
      btnRun.disabled = false;
      btnRun.textContent = '⚡ Find Shortest Paths';
    }
  });

  /* ── Play animation ── */
  btnPlay.addEventListener('click', async () => {
    if (!animData) return;
    btnPlay.disabled = true;
    btnPlay.textContent = '⏳ Animating...';
    await animateSteps(animData);
    btnPlay.disabled = false;
    btnPlay.textContent = '▶ Replay Animation';
  });

  /* ── Build vis-network graph ── */
  function buildGraph(data, source) {
    visual.innerHTML = '';
    const n = data.num_nodes;

    // Node labels: 0-indexed, source highlighted
    const nodeData = Array.from({length: n}, (_, i) => ({
      id: i,
      label: ALIASES[i] || `Zone ${i}`,
      title: i === source ? `Source (${ALIASES[i]})` : ALIASES[i],
      color: {
        background: i === source ? '#f59e0b' : '#141b2d',
        border:     i === source ? '#f59e0b' : '#00d4ff',
        highlight:  { background: '#00d4ff', border: '#fff' }
      },
      font: { color: i === source ? '#000' : '#ffffff', size: 16, face: 'Space Grotesk', bold: i === source },
      borderWidth: i === source ? 4 : 2.5,
      shadow: { enabled: true, color: i === source ? 'rgba(245,158,11,0.5)' : 'rgba(0,212,255,0.3)', size: 14 },
      size: 45
    }));

    const edgeData = data.edges.map((e, idx) => ({
      id: idx,
      from: e[0],
      to: e[1],
      label: String(e[2]),
      font: { color: '#94a3b8', size: 14, face: 'JetBrains Mono', background: 'transparent' },
      color: { color: 'rgba(0,212,255,0.35)', highlight: '#00d4ff', hover: '#00d4ff' },
      width: 2.5,
      arrows: { to: { enabled: false } },
      smooth: { type: 'curvedCW', roundness: 0.15 }
    }));

    const nodes = new vis.DataSet(nodeData);
    const edges = new vis.DataSet(edgeData);

    const options = {
      physics: { enabled: true, solver: 'repulsion', repulsion: { nodeDistance: 400, springLength: 350 }, stabilization: { iterations: 200 } },
      interaction: { hover: true, tooltipDelay: 100 },
      layout: { randomSeed: 42 }
    };

    network = new vis.Network(visual, { nodes, edges }, options);
    network._nodeDataSet = nodes;
    network._edgeDataSet = edges;
    network._n = n;

    distPanel.classList.remove('hidden');
  }

  /* ── Distance Table ── */
  function renderDistTable(data, source, currentNode) {
    distTbody.innerHTML = '';
    data.distances.forEach((d, i) => {
      const path = data.paths[i];
      const pathStr = path ? path.map(p => ALIASES[p] || `Z${p}`).join('→') : '∞';
      const tr = document.createElement('tr');
      if (i === currentNode) tr.className = 'current';
      tr.innerHTML = `
        <td>${i === source ? `<span style="color:var(--accent-amber);">★</span> ` : ''}${ALIASES[i] || 'Zone '+i}</td>
        <td class="${d === null ? '' : 'updated'}" style="font-family:'JetBrains Mono',monospace;">${d === null ? '∞' : d}</td>
        <td style="font-size:0.75rem;color:var(--text-muted);">${pathStr}</td>
      `;
      distTbody.appendChild(tr);
    });
    distPanel.classList.remove('hidden');
  }

  /* ── Result text ── */
  function renderResultText(data) {
    resultsEl.innerHTML = `
      <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);margin-bottom:10px;">Shortest Routes from ${ALIASES[data.source]}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        ${data.distances.map((d,i) =>
          `<div style="background:${d===null?'rgba(239,68,68,0.1)':'rgba(14,165,233,0.07)'};border:1px solid ${d===null?'rgba(239,68,68,0.3)':'rgba(14,165,233,0.2)'};border-radius:8px;padding:8px 12px;">
            <div style="font-size:0.72rem;color:var(--text-muted);">${ALIASES[i] || 'Zone '+i}</div>
            <div style="font-family:'JetBrains Mono',monospace;color:${d===null?'var(--accent-red)':'var(--accent-cyan)'};font-weight:700;">${d===null?'∞':d}</div>
          </div>`
        ).join('')}
      </div>`;
    resultsEl.classList.remove('hidden');
  }

  /* ── Step-by-step animation ── */
  async function animateSteps(data) {
    if (!network) return;
    const nodes = network._nodeDataSet;
    const edges = network._edgeDataSet;
    const delay = getAnimDelay(speedSlider);
    const INF_COLOR = '#ef4444';
    const VISITED_COLOR = '#10b981';
    const CURRENT_COLOR = '#f59e0b';

    // Reset colors
    const n = data.num_nodes;
    nodes.update(Array.from({length:n}, (_,i) => ({
      id: i,
      color: { background: '#141b2d', border: '#00d4ff' }
    })));

    for (const step of data.steps) {
      const u = step.current_node;

      // Highlight current node
      nodes.update([{ id: u, color: { background: CURRENT_COLOR, border: CURRENT_COLOR }, font: { color: '#000' } }]);
      renderDistTable(data, data.source, u);

      await sleep(delay);

      // Color relaxed edges
      for (const rel of (step.relaxed_edges || [])) {
        const edgeId = data.edges.findIndex(e =>
          (e[0]===rel.from && e[1]===rel.to) || (e[0]===rel.to && e[1]===rel.from)
        );
        if (edgeId >= 0) {
          edges.update([{ id: edgeId, color: { color: VISITED_COLOR }, width: 2.5 }]);
        }
      }

      // Mark visited
      nodes.update([{ id: u, color: { background: VISITED_COLOR, border: VISITED_COLOR }, font: { color: '#fff' } }]);
      await sleep(delay / 2);
    }

    // Final: highlight shortest path tree edges
    await sleep(300);
    highlightShortestPaths(data, nodes, edges);
  }

  /* ── Highlight all shortest paths ── */
  function highlightShortestPaths(data, nodes, edges) {
    data.paths.forEach((path, target) => {
      if (!path || path.length < 2) return;
      for (let i = 0; i < path.length - 1; i++) {
        const from = path[i], to = path[i+1];
        const edgeId = data.edges.findIndex(e =>
          (e[0]===from && e[1]===to) || (e[0]===to && e[1]===from)
        );
        if (edgeId >= 0) {
          edges.update([{ id: edgeId, color: { color: '#00d4ff' }, width: 3 }]);
        }
      }
    });
  }

})();
