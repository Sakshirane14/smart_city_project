// branch_bound.js — Optimal Resource Allocator (Branch & Bound)

const alertBox   = document.getElementById('alertBox');
const resultSec  = document.getElementById('resultSection');
const resultBody = document.getElementById('resultBody');
const totalsRow  = document.getElementById('totalsRow');
const container  = document.getElementById('itemsContainer');

let itemCount = 0;

function showAlert(msg, type = 'error') {
  alertBox.textContent = msg;
  alertBox.className = `alert ${type}`;
}
function hideAlert() { alertBox.className = 'alert hidden'; }

function addItemRow(name = '', weight = '', profit = '') {
  itemCount++;
  const id = `bbitem_${itemCount}`;
  const row = document.createElement('div');
  row.className = 'item-row';
  row.id = id;
  row.innerHTML = `
    <div class="form-group">
      <label>Resource Name</label>
      <input type="text" class="item-name" placeholder="e.g. Generator" value="${name}" required/>
    </div>
    <div class="form-group">
      <label>Weight</label>
      <input type="number" class="item-weight" placeholder="e.g. 10" min="0.01" step="0.01" value="${weight}" required/>
    </div>
    <div class="form-group">
      <label>Profit</label>
      <input type="number" class="item-profit" placeholder="e.g. 60" min="0.01" step="0.01" value="${profit}" required/>
    </div>
    <button class="btn-remove" title="Remove" onclick="removeBBRow('${id}')">✕</button>
  `;
  container.appendChild(row);
}

function removeBBRow(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function loadSample() {
  container.innerHTML = '';
  itemCount = 0;
  const samples = [
    ['Generator',        10, 60],
    ['Medical Supplies',  6, 40],
    ['Water Purifier',    8, 50],
    ['Comm Equipment',    5, 35],
    ['Solar Panel',      15, 90],
  ];
  samples.forEach(([n, w, p]) => addItemRow(n, w, p));
  document.getElementById('capacity').value = 25;
  document.getElementById('strategy').value = 'FIFO';
}

document.addEventListener('DOMContentLoaded', loadSample);
document.getElementById('addItemBtn').addEventListener('click', () => addItemRow());

document.getElementById('resetBtn').addEventListener('click', () => {
  loadSample();
  hideAlert();
  resultSec.classList.add('hidden');
});

document.getElementById('calculateBtn').addEventListener('click', async () => {
  hideAlert();

  const nameEls   = container.querySelectorAll('.item-name');
  const weightEls = container.querySelectorAll('.item-weight');
  const profitEls = container.querySelectorAll('.item-profit');

  if (nameEls.length === 0) { showAlert('Please add at least one resource item.'); return; }

  const names = [], weights = [], profits = [];
  let valid = true;

  for (let i = 0; i < nameEls.length; i++) {
    const n = nameEls[i].value.trim();
    const w = parseFloat(weightEls[i].value);
    const p = parseFloat(profitEls[i].value);

    if (!n) { showAlert(`Item ${i+1}: name cannot be empty.`); valid = false; break; }
    if (isNaN(w) || w <= 0) { showAlert(`"${n}": weight must be a positive number.`); valid = false; break; }
    if (isNaN(p) || p <= 0) { showAlert(`"${n}": profit must be a positive number.`); valid = false; break; }

    names.push(n); weights.push(w); profits.push(p);
  }
  if (!valid) return;

  const capacity = parseFloat(document.getElementById('capacity').value);
  const strategy = document.getElementById('strategy').value;

  if (isNaN(capacity) || capacity <= 0) { showAlert('Capacity must be a positive number.'); return; }

  const btn = document.getElementById('calculateBtn');
  btn.textContent = 'Allocating…'; btn.classList.add('loading');

  try {
    const res  = await fetch('/api/branch-bound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ names, weights, profits, capacity, strategy })
    });
    const data = await res.json();

    if (!data.success) { showAlert('Error: ' + data.error); return; }

    const r = data.result;

    if (r.selected_items.length === 0) {
      resultBody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--text-dim);">No items fit within the given capacity.</td></tr>';
    } else {
      resultBody.innerHTML = r.selected_items.map(item => `
        <tr>
          <td><b>${item.name}</b></td>
          <td>${item.weight}</td>
          <td>${item.profit}</td>
        </tr>
      `).join('');
    }

    totalsRow.innerHTML = `
      <div class="total-item">
        <span>Strategy Used</span>
        <span style="color:var(--cyan)">${r.strategy}</span>
      </div>
      <div class="total-item">
        <span>Total Weight</span>
        <span>${r.total_weight} / ${r.capacity}</span>
      </div>
      <div class="total-item">
        <span>Optimal Profit</span>
        <span>${r.total_profit}</span>
      </div>
    `;

    resultSec.classList.remove('hidden');
    showAlert(`Optimal allocation found using Branch & Bound (${r.strategy})!`, 'success');
    resultSec.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (err) {
    showAlert('Network error: ' + err.message);
  } finally {
    btn.textContent = 'Find Optimal Allocation'; btn.classList.remove('loading');
  }
});
