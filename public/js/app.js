const state = {
  view: 'entries',
  categories: [],
  entries: [],
  entryFilters: { category_id: '', from: '', to: '', q: '' },
  reportFilters: { from: '', to: '' },
  editingEntryId: null,
  editingCategoryId: null,
  charts: {}
};

/* ---------------- toast ---------------- */
function showToast(msg, isError = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.toggle('error', isError);
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------------- modal ---------------- */
function openModal(html) {
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modalOverlay').classList.add('show');
}
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('show');
  document.getElementById('modalBody').innerHTML = '';
  state.editingEntryId = null;
  state.editingCategoryId = null;
}
document.getElementById('modalOverlay').addEventListener('click', (e) => {
  if (e.target.id === 'modalOverlay') closeModal();
});

/* ---------------- nav ---------------- */
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});
document.getElementById('topAddBtn').addEventListener('click', () => {
  if (state.view === 'categories') openCategoryModal();
  else openEntryModal();
});

const VIEW_META = {
  entries: { title: 'Entries', sub: 'All recorded business expenses', addLabel: '+ New entry' },
  categories: { title: 'Categories', sub: 'Organize expenses into spend categories', addLabel: '+ New category' },
  reports: { title: 'Reports', sub: 'Spend breakdown and trends', addLabel: '' }
};

async function switchView(view) {
  state.view = view;
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  document.getElementById('pageTitle').textContent = VIEW_META[view].title;
  document.getElementById('pageSub').textContent = VIEW_META[view].sub;
  const addBtn = document.getElementById('topAddBtn');
  addBtn.style.display = VIEW_META[view].addLabel ? 'inline-block' : 'none';
  addBtn.textContent = VIEW_META[view].addLabel;

  if (view === 'entries') await renderEntriesView();
  if (view === 'categories') await renderCategoriesView();
  if (view === 'reports') await renderReportsView();
}

/* ---------------- summary cards (top of every page) ---------------- */
async function renderSummaryCards() {
  const summary = await api.reports.summary();
  const top = summary.byCategory.find((c) => c.total > 0);
  const row = document.getElementById('summaryRow');
  row.innerHTML = `
    <div class="summary-card">
      <div class="label">Total spend</div>
      <div class="value">${formatNaira(summary.totals.total)}</div>
    </div>
    <div class="summary-card">
      <div class="label">Entries logged</div>
      <div class="value">${summary.totals.entry_count}</div>
    </div>
    <div class="summary-card">
      <div class="label">Avg. per entry</div>
      <div class="value">${formatNaira(summary.totals.avg_amount)}</div>
    </div>
    <div class="summary-card">
      <div class="label">Top category</div>
      <div class="value small">${top ? top.name : '—'}</div>
    </div>
  `;
}

/* ================= ENTRIES VIEW ================= */
async function renderEntriesView() {
  if (!state.categories.length) state.categories = await api.categories.list();
  await renderSummaryCards();

  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="filter-bar">
      <select id="fCategory" class="grow">
        <option value="">All categories</option>
        ${state.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}
      </select>
      <input type="date" id="fFrom" title="From date">
      <input type="date" id="fTo" title="To date">
      <input type="text" id="fSearch" class="grow" placeholder="Search description…">
      <button class="btn btn-ghost btn-sm" id="fClear">Clear</button>
    </div>
    <div id="entriesTableWrap"></div>
  `;

  document.getElementById('fCategory').value = state.entryFilters.category_id;
  document.getElementById('fFrom').value = state.entryFilters.from;
  document.getElementById('fTo').value = state.entryFilters.to;
  document.getElementById('fSearch').value = state.entryFilters.q;

  const applyFilters = debounce(async () => {
    state.entryFilters = {
      category_id: document.getElementById('fCategory').value,
      from: document.getElementById('fFrom').value,
      to: document.getElementById('fTo').value,
      q: document.getElementById('fSearch').value
    };
    await loadAndRenderEntries();
  }, 250);

  ['fCategory', 'fFrom', 'fTo', 'fSearch'].forEach((id) => {
    document.getElementById(id).addEventListener('input', applyFilters);
  });
  document.getElementById('fClear').addEventListener('click', () => {
    state.entryFilters = { category_id: '', from: '', to: '', q: '' };
    renderEntriesView();
  });

  await loadAndRenderEntries();
}

async function loadAndRenderEntries() {
  state.entries = await api.entries.list(state.entryFilters);
  const wrap = document.getElementById('entriesTableWrap');
  if (!state.entries.length) {
    wrap.innerHTML = `<div class="table-wrap"><div class="empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 2h6l1 4H8l1-4Z"/><path d="M5 6h14l-1 15H6L5 6Z"/></svg>
      <div>No entries match these filters.</div>
    </div></div>`;
    return;
  }
  wrap.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead><tr>
          <th>Date</th><th>Description</th><th>Category</th><th>Payment</th><th style="text-align:right">Amount</th><th></th>
        </tr></thead>
        <tbody>
          ${state.entries.map((e) => `
            <tr>
              <td>${formatDate(e.entry_date)}</td>
              <td>${escapeHtml(e.description)}</td>
              <td><span class="cat-pill" style="background:${e.category_color}22; color:${e.category_color}"><span class="cat-dot" style="background:${e.category_color}"></span>${escapeHtml(e.category_name)}</span></td>
              <td><span class="pay-tag">${e.payment_method}</span></td>
              <td class="amount" style="text-align:right">${formatNaira(e.amount)}</td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-ghost btn-sm" data-edit-entry="${e.id}">Edit</button>
                  <button class="btn btn-danger btn-sm" data-del-entry="${e.id}">Delete</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  wrap.querySelectorAll('[data-edit-entry]').forEach((btn) => {
    btn.addEventListener('click', () => openEntryModal(Number(btn.dataset.editEntry)));
  });
  wrap.querySelectorAll('[data-del-entry]').forEach((btn) => {
    btn.addEventListener('click', () => deleteEntry(Number(btn.dataset.delEntry)));
  });
}

function openEntryModal(entryId = null) {
  state.editingEntryId = entryId;
  const entry = entryId ? state.entries.find((e) => e.id === entryId) : null;
  openModal(`
    <h2>${entry ? 'Edit entry' : 'New entry'}</h2>
    <div class="field">
      <label>Description</label>
      <input type="text" id="mDescription" value="${entry ? escapeAttr(entry.description) : ''}" placeholder="e.g. Fuel for delivery van">
    </div>
    <div class="field-row">
      <div class="field">
        <label>Amount (₦)</label>
        <input type="number" id="mAmount" min="1" step="1" value="${entry ? entry.amount : ''}" placeholder="0">
      </div>
      <div class="field">
        <label>Date</label>
        <input type="date" id="mDate" value="${entry ? entry.entry_date : todayISO()}">
      </div>
    </div>
    <div class="field-row">
      <div class="field">
        <label>Category</label>
        <select id="mCategory">
          ${state.categories.map((c) => `<option value="${c.id}" ${entry && entry.category_id === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Payment method</label>
        <select id="mPayment">
          ${['cash', 'transfer', 'card', 'pos'].map((p) => `<option value="${p}" ${entry && entry.payment_method === p ? 'selected' : ''}>${p[0].toUpperCase() + p.slice(1)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="field-error" id="mError"></div>
    <div class="modal-actions">
      <button class="btn btn-ghost" data-close>Cancel</button>
      <button class="btn btn-primary" id="mSave">${entry ? 'Save changes' : 'Add entry'}</button>
    </div>
  `);
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  document.getElementById('mSave').addEventListener('click', saveEntryFromModal);
}

async function saveEntryFromModal() {
  const payload = {
    description: document.getElementById('mDescription').value,
    amount: document.getElementById('mAmount').value,
    entry_date: document.getElementById('mDate').value,
    category_id: Number(document.getElementById('mCategory').value),
    payment_method: document.getElementById('mPayment').value
  };
  const errBox = document.getElementById('mError');
  try {
    if (state.editingEntryId) await api.entries.update(state.editingEntryId, payload);
    else await api.entries.create(payload);
    closeModal();
    showToast(state.editingEntryId ? 'Entry updated' : 'Entry added');
    await loadAndRenderEntries();
    await renderSummaryCards();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.style.display = 'block';
  }
}

async function deleteEntry(id) {
  if (!confirm('Delete this entry? This cannot be undone.')) return;
  try {
    await api.entries.remove(id);
    showToast('Entry deleted');
    await loadAndRenderEntries();
    await renderSummaryCards();
  } catch (err) {
    showToast(err.message, true);
  }
}

/* ================= CATEGORIES VIEW ================= */
async function renderCategoriesView() {
  await renderSummaryCards();
  state.categories = await api.categories.list();
  const content = document.getElementById('content');
  if (!state.categories.length) {
    content.innerHTML = `<div class="table-wrap"><div class="empty">No categories yet.</div></div>`;
    return;
  }
  content.innerHTML = `<div class="cat-grid">
    ${state.categories.map((c) => `
      <div class="cat-card">
        <div class="swatch" style="background:${c.color}"></div>
        <div class="nm">${escapeHtml(c.name)}</div>
        <div class="stats">${c.entry_count} entr${c.entry_count === 1 ? 'y' : 'ies'}</div>
        <div class="spend">${formatNaira(c.total_spent)}</div>
        <div class="card-actions">
          <button class="btn btn-ghost btn-sm" data-edit-cat="${c.id}">Edit</button>
          <button class="btn btn-danger btn-sm" data-del-cat="${c.id}">Delete</button>
        </div>
      </div>
    `).join('')}
  </div>`;
  content.querySelectorAll('[data-edit-cat]').forEach((btn) => {
    btn.addEventListener('click', () => openCategoryModal(Number(btn.dataset.editCat)));
  });
  content.querySelectorAll('[data-del-cat]').forEach((btn) => {
    btn.addEventListener('click', () => deleteCategory(Number(btn.dataset.delCat)));
  });
}

const SWATCHES = ['#12805c', '#e0913f', '#3f6fe0', '#d9534f', '#8b5fbf', '#2f9e6e', '#6b7785', '#c2185b'];

function openCategoryModal(catId = null) {
  state.editingCategoryId = catId;
  const cat = catId ? state.categories.find((c) => c.id === catId) : null;
  const chosen = cat ? cat.color : SWATCHES[state.categories.length % SWATCHES.length];
  openModal(`
    <h2>${cat ? 'Edit category' : 'New category'}</h2>
    <div class="field">
      <label>Name</label>
      <input type="text" id="mCatName" value="${cat ? escapeAttr(cat.name) : ''}" placeholder="e.g. Fuel & Transport">
    </div>
    <div class="field">
      <label>Color</label>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        ${SWATCHES.map((sw) => `<label style="cursor:pointer;">
          <input type="radio" name="mCatColor" value="${sw}" ${sw === chosen ? 'checked' : ''} style="display:none;">
          <span style="display:block; width:26px; height:26px; border-radius:8px; background:${sw}; outline:${sw === chosen ? '2px solid #152420' : 'none'}; outline-offset:2px;"></span>
        </label>`).join('')}
      </div>
    </div>
    <div class="field-error" id="mCatError"></div>
    <div class="modal-actions">
      <button class="btn btn-ghost" data-close>Cancel</button>
      <button class="btn btn-primary" id="mCatSave">${cat ? 'Save changes' : 'Add category'}</button>
    </div>
  `);
  document.querySelectorAll('input[name="mCatColor"]').forEach((r) => {
    r.addEventListener('change', () => {
      document.querySelectorAll('input[name="mCatColor"]').forEach((radio) => {
        radio.nextElementSibling.style.outline = radio.checked ? '2px solid #152420' : 'none';
      });
    });
  });
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  document.getElementById('mCatSave').addEventListener('click', saveCategoryFromModal);
}

async function saveCategoryFromModal() {
  const name = document.getElementById('mCatName').value;
  const color = document.querySelector('input[name="mCatColor"]:checked')?.value || SWATCHES[0];
  const errBox = document.getElementById('mCatError');
  try {
    if (state.editingCategoryId) await api.categories.update(state.editingCategoryId, { name, color });
    else await api.categories.create({ name, color });
    closeModal();
    showToast(state.editingCategoryId ? 'Category updated' : 'Category added');
    await renderCategoriesView();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.style.display = 'block';
  }
}

async function deleteCategory(id) {
  if (!confirm('Delete this category?')) return;
  try {
    await api.categories.remove(id);
    showToast('Category deleted');
    await renderCategoriesView();
  } catch (err) {
    showToast(err.message, true);
  }
}

/* ================= REPORTS VIEW ================= */
async function renderReportsView() {
  await renderSummaryCards();
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="filter-bar">
      <input type="date" id="rFrom" title="From date">
      <input type="date" id="rTo" title="To date">
      <button class="btn btn-ghost btn-sm" id="rClear">Clear</button>
      <div style="flex:1"></div>
      <button class="btn btn-primary btn-sm" id="rExport">Export CSV</button>
    </div>
    <div class="reports-grid">
      <div class="chart-card">
        <h3>Monthly spend trend</h3>
        <canvas id="trendChart"></canvas>
      </div>
      <div class="chart-card">
        <h3>Spend by category</h3>
        <canvas id="catChart"></canvas>
        <ul class="legend-list" id="catLegend"></ul>
      </div>
    </div>
  `;
  document.getElementById('rFrom').value = state.reportFilters.from;
  document.getElementById('rTo').value = state.reportFilters.to;

  const applyFilters = debounce(async () => {
    state.reportFilters = {
      from: document.getElementById('rFrom').value,
      to: document.getElementById('rTo').value
    };
    await loadAndRenderReports();
  }, 250);
  document.getElementById('rFrom').addEventListener('input', applyFilters);
  document.getElementById('rTo').addEventListener('input', applyFilters);
  document.getElementById('rClear').addEventListener('click', () => {
    state.reportFilters = { from: '', to: '' };
    renderReportsView();
  });
  document.getElementById('rExport').addEventListener('click', exportCSV);

  await loadAndRenderReports();
}

async function loadAndRenderReports() {
  const summary = await api.reports.summary(state.reportFilters);
  state._lastSummary = summary;

  const catData = summary.byCategory.filter((c) => c.total > 0);
  const trendLabels = summary.byMonth.map((m) => monthLabel(m.month));
  const trendValues = summary.byMonth.map((m) => m.total);

  if (state.charts.trend) state.charts.trend.destroy();
  state.charts.trend = new Chart(document.getElementById('trendChart'), {
    type: 'line',
    data: {
      labels: trendLabels,
      datasets: [{
        label: 'Total spend',
        data: trendValues,
        borderColor: '#12805c',
        backgroundColor: 'rgba(18,128,92,0.12)',
        fill: true,
        tension: 0.35,
        pointRadius: 3
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { y: { ticks: { callback: (v) => formatNaira(v) } } }
    }
  });

  if (state.charts.cat) state.charts.cat.destroy();
  state.charts.cat = new Chart(document.getElementById('catChart'), {
    type: 'doughnut',
    data: {
      labels: catData.map((c) => c.name),
      datasets: [{ data: catData.map((c) => c.total), backgroundColor: catData.map((c) => c.color), borderWidth: 0 }]
    },
    options: { plugins: { legend: { display: false } } }
  });

  document.getElementById('catLegend').innerHTML = catData.map((c) => `
    <li><span><span class="legend-dot" style="background:${c.color}"></span>${escapeHtml(c.name)}</span><strong>${formatNaira(c.total)}</strong></li>
  `).join('') || '<li>No spend in this range yet.</li>';
}

function exportCSV() {
  const summary = state._lastSummary;
  if (!summary) return;
  const rows = [['Category', 'Entries', 'Total (NGN)']];
  summary.byCategory.filter((c) => c.total > 0).forEach((c) => rows.push([c.name, c.entry_count, c.total]));
  rows.push([]);
  rows.push(['Month', 'Total (NGN)']);
  summary.byMonth.forEach((m) => rows.push([m.month, m.total]));

  const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `expense-report-${todayISO()}.csv`;
  link.click();
}

/* ---------------- helpers ---------------- */
function debounce(fn, ms) {
  let h;
  return (...args) => { clearTimeout(h); h = setTimeout(() => fn(...args), ms); };
}
function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML; }
function escapeAttr(s) { return escapeHtml(s).replace(/"/g, '&quot;'); }

/* ---------------- init ---------------- */
switchView('entries');
