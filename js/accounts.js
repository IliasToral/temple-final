// ACCOUNTS SYSTEM
// ============================================================
// Manages multiple trading accounts per user
// Each account has: id, name, type, capital, color
// Active account stored in localStorage
// Trades are filtered by account_id

// ── State ────────────────────────────────────────────────────
let userAccounts = [];
let activeAccountId = null;

const ACCOUNT_TYPES = {
  real:  { label: 'Réel',      emoji: '💰', color: '#c9a84c' },
  demo:  { label: 'Démo',      emoji: '🎯', color: '#4a90e2' },
  prop:  { label: 'Prop Firm', emoji: '🏆', color: '#2ecc71' },
  paper: { label: 'Paper',     emoji: '📄', color: '#9b59b6' },
};

// ── Getters ──────────────────────────────────────────────────
function getActiveAccount() {
  return userAccounts.find(a => a.id === activeAccountId) || userAccounts[0] || null;
}

function getActiveCapital() {
  const acc = getActiveAccount();
  return acc ? (acc.capital || 5000) : 5000;
}

function getActiveTrades() {
  if (!activeAccountId) return window.trades || [];
  return (window.trades || []).filter(t => t.account_id === activeAccountId);
}

window.getActiveAccount = getActiveAccount;
window.getActiveCapital = getActiveCapital;
window.getActiveTrades = getActiveTrades;

// ── Switch account ───────────────────────────────────────────
function switchAccount(id) {
  activeAccountId = id;
  localStorage.setItem('ttt_active_account', id);
  renderAccountSelector();
  if (typeof renderAll === 'function') renderAll();
  if (typeof renderHomeKPIs === 'function') renderHomeKPIs();
  if (typeof updateDataInfo === 'function') updateDataInfo();
  showToast('✅ Compte changé : ' + (getActiveAccount()?.name || ''));
}
window.switchAccount = switchAccount;

// ── Load accounts from Supabase ──────────────────────────────
async function loadUserAccounts() {
  if (!window.currentUser || !window.sb) {
    // Demo mode: one default account
    userAccounts = [{ id: 'demo-default', name: 'Compte Démo', type: 'demo', capital: 5000, color: '#4a90e2' }];
    activeAccountId = 'demo-default';
    renderAccountSelector();
    return;
  }

  const { data, error } = await window.sb.from('accounts')
    .select('*')
    .eq('user_id', window.currentUser.id)
    .order('created_at', { ascending: true });

  if (!error && data) {
    userAccounts = data;
    // Restore last active account
    const saved = localStorage.getItem('ttt_active_account');
    const found = saved && data.find(a => a.id === saved);
    activeAccountId = found ? saved : (data[0]?.id || null);
    if (data.length === 0) {
      // First login — create default account
      await createAccount({ name: 'Mon Compte Réel', type: 'real', capital: 5000 });
    }
  }
  renderAccountSelector();
}
window.loadUserAccounts = loadUserAccounts;

// ── CRUD ─────────────────────────────────────────────────────
async function createAccount(opts = {}) {
  const acc = {
    name: opts.name || 'Nouveau Compte',
    type: opts.type || 'real',
    capital: parseFloat(opts.capital) || 5000,
    color: opts.color || ACCOUNT_TYPES[opts.type]?.color || '#c9a84c',
  };

  if (!window.currentUser || !window.sb) {
    // Local only
    acc.id = 'local-' + Date.now();
    userAccounts.push(acc);
    activeAccountId = acc.id;
    renderAccountSelector();
    renderAccountsList();
    return acc;
  }

  const { data, error } = await window.sb.from('accounts')
    .insert([{ ...acc, user_id: window.currentUser.id }])
    .select().single();

  if (!error && data) {
    userAccounts.push(data);
    activeAccountId = data.id;
    localStorage.setItem('ttt_active_account', data.id);
    renderAccountSelector();
    renderAccountsList();
    showToast('✅ Compte créé !');
    return data;
  } else {
    showToast('❌ Erreur: ' + (error?.message || 'inconnue'));
    return null;
  }
}
window.createAccount = createAccount;

async function updateAccount(id, updates) {
  userAccounts = userAccounts.map(a => a.id === id ? { ...a, ...updates } : a);
  renderAccountSelector();
  renderAccountsList();

  if (!window.currentUser || !window.sb) return;
  await window.sb.from('accounts').update(updates).eq('id', id).eq('user_id', window.currentUser.id);
  showToast('✅ Compte mis à jour !');
}
window.updateAccount = updateAccount;

async function deleteAccount(id) {
  if (userAccounts.length <= 1) { showToast('❌ Tu dois garder au moins un compte'); return; }
  if (!confirm('Supprimer ce compte ? Les trades associés resteront mais sans compte.')) return;

  userAccounts = userAccounts.filter(a => a.id !== id);
  if (activeAccountId === id) {
    activeAccountId = userAccounts[0]?.id || null;
    localStorage.setItem('ttt_active_account', activeAccountId);
  }

  renderAccountSelector();
  renderAccountsList();
  if (typeof renderAll === 'function') renderAll();
  if (typeof renderHomeKPIs === 'function') renderHomeKPIs();

  if (!window.currentUser || !window.sb) return;
  await window.sb.from('accounts').delete().eq('id', id).eq('user_id', window.currentUser.id);
  showToast('🗑️ Compte supprimé');
}
window.deleteAccount = deleteAccount;

// ── Render account selector in nav ───────────────────────────
function renderAccountSelector() {
  const wrap = document.getElementById('accountSelectorWrap');
  if (!wrap) return;
  const acc = getActiveAccount();
  if (!acc) { wrap.innerHTML = ''; return; }

  const type = ACCOUNT_TYPES[acc.type] || ACCOUNT_TYPES.real;
  const capFmt = acc.capital >= 1000 ? (acc.capital/1000).toFixed(0)+'K' : acc.capital;

  wrap.innerHTML = `
    <div class="acc-selector" onclick="toggleAccountDropdown()" id="accSelectorBtn">
      <span class="acc-dot" style="background:${type.color}"></span>
      <span class="acc-selector-name">${acc.name}</span>
      <span class="acc-selector-cap">${capFmt}</span>
      <span style="font-size:8px;opacity:.5;margin-left:2px">▾</span>
    </div>
    <div class="acc-dropdown" id="accDropdown">
      ${userAccounts.map(a => {
        const t = ACCOUNT_TYPES[a.type] || ACCOUNT_TYPES.real;
        const c = a.capital >= 1000 ? (a.capital/1000).toFixed(0)+'K' : a.capital;
        return `<div class="acc-drop-item ${a.id === activeAccountId ? 'active' : ''}" onclick="switchAccount('${a.id}')">
          <span class="acc-dot" style="background:${t.color}"></span>
          <span>${t.emoji} ${a.name}</span>
          <span class="acc-drop-cap">${c}</span>
        </div>`;
      }).join('')}
      <div class="acc-drop-item acc-drop-add" onclick="openAccountModal()">
        <span>＋</span> <span>Nouveau compte</span>
      </div>
      <div class="acc-drop-item acc-drop-manage" onclick="gotoPage('accounts')">
        <span>⚙️</span> <span>Gérer les comptes</span>
      </div>
    </div>
  `;
}

function toggleAccountDropdown() {
  document.getElementById('accDropdown')?.classList.toggle('open');
  // Close when clicking outside
  setTimeout(() => {
    document.addEventListener('click', closeAccDropdown, { once: true });
  }, 10);
}

function closeAccDropdown(e) {
  if (!e.target.closest('#accountSelectorWrap')) {
    document.getElementById('accDropdown')?.classList.remove('open');
  }
}
window.toggleAccountDropdown = toggleAccountDropdown;

// ── Account Modal (create/edit) ──────────────────────────────
let editingAccountId = null;

function openAccountModal(id = null) {
  document.getElementById('accDropdown')?.classList.remove('open');
  editingAccountId = id;
  const acc = id ? userAccounts.find(a => a.id === id) : null;

  const modal = document.getElementById('accountModal');
  if (!modal) return;

  document.getElementById('accModalTitle').textContent = id ? 'Modifier le compte' : 'Nouveau compte';
  document.getElementById('accModalName').value = acc?.name || '';
  document.getElementById('accModalCapital').value = acc?.capital || 5000;
  document.getElementById('accModalType').value = acc?.type || 'real';
  modal.classList.add('open');
}
window.openAccountModal = openAccountModal;

function closeAccountModal() {
  document.getElementById('accountModal')?.classList.remove('open');
  editingAccountId = null;
}
window.closeAccountModal = closeAccountModal;

async function saveAccountModal() {
  const name = document.getElementById('accModalName').value.trim();
  const capital = parseFloat(document.getElementById('accModalCapital').value) || 5000;
  const type = document.getElementById('accModalType').value;

  if (!name) { showToast('❌ Donne un nom au compte'); return; }

  if (editingAccountId) {
    await updateAccount(editingAccountId, { name, capital, type, color: ACCOUNT_TYPES[type]?.color });
  } else {
    await createAccount({ name, capital, type });
  }
  closeAccountModal();
  if (typeof renderAll === 'function') renderAll();
  if (typeof renderHomeKPIs === 'function') renderHomeKPIs();
}
window.saveAccountModal = saveAccountModal;

// ── Render accounts management page ─────────────────────────
function renderAccountsList() {
  const wrap = document.getElementById('accountsPageList');
  if (!wrap) return;

  if (userAccounts.length === 0) {
    wrap.innerHTML = `<div style="text-align:center;color:var(--text-dim);padding:40px">Aucun compte. Crée-en un !</div>`;
    return;
  }

  wrap.innerHTML = userAccounts.map(acc => {
    const type = ACCOUNT_TYPES[acc.type] || ACCOUNT_TYPES.real;
    const accTrades = (window.trades || []).filter(t => t.account_id === acc.id);
    const wins = accTrades.filter(t => t.result === 'TP1' || t.result === 'TP2' || t.result === 'TP3').length;
    const wr = accTrades.length ? Math.round(wins / accTrades.length * 100) : 0;
    const pnl = accTrades.reduce((s, t) => s + (parseFloat(t.rr) || 0), 0);
    const isActive = acc.id === activeAccountId;

    return `
    <div class="acc-card ${isActive ? 'active' : ''}" onclick="switchAccount('${acc.id}')">
      <div class="acc-card-header">
        <div style="display:flex;align-items:center;gap:10px">
          <div class="acc-dot-lg" style="background:${type.color}"></div>
          <div>
            <div class="acc-card-name">${type.emoji} ${acc.name}</div>
            <div class="acc-card-type">${type.label}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          ${isActive ? '<span class="acc-active-badge">ACTIF</span>' : ''}
          <button class="acc-edit-btn" onclick="event.stopPropagation();openAccountModal('${acc.id}')">✏️</button>
          <button class="acc-del-btn" onclick="event.stopPropagation();deleteAccount('${acc.id}')">🗑️</button>
        </div>
      </div>
      <div class="acc-card-stats">
        <div class="acc-stat"><div class="acc-stat-val">${acc.capital >= 1000 ? (acc.capital/1000).toFixed(1)+'K' : acc.capital}€</div><div class="acc-stat-lbl">Capital</div></div>
        <div class="acc-stat"><div class="acc-stat-val">${accTrades.length}</div><div class="acc-stat-lbl">Trades</div></div>
        <div class="acc-stat"><div class="acc-stat-val" style="color:${wr>=50?'var(--green)':'var(--red)'}">${wr}%</div><div class="acc-stat-lbl">Win Rate</div></div>
        <div class="acc-stat"><div class="acc-stat-val" style="color:${pnl>=0?'var(--green)':'var(--red)'}">${pnl>=0?'+':''}${pnl.toFixed(1)}R</div><div class="acc-stat-lbl">Net P/L</div></div>
      </div>
    </div>`;
  }).join('');
}
window.renderAccountsList = renderAccountsList;
