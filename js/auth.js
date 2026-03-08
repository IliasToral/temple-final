// ============================================================
// SUPABASE AUTH — Vanilla JS, self-contained
// Loads Supabase via dynamic script injection with retry
// ============================================================

const SUPABASE_URL = 'https://xhtoffcdhhpqlcukwaxe.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhodG9mZmNkaGhwcWxjdWt3YXhlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3OTMwMjUsImV4cCI6MjA4ODM2OTAyNX0.BVca_t5kbaqpJvfEF7Tb3M_E0wzVkgh5TrghSN_8yAU'

let sb = null
let currentUser = null

// ── Demo trades ──────────────────────────────────────────────
const DEMO_TRADES = [
  { id:'demo-1', date:'2024-03-01', asset:'BTC/USD', dir:'Long', setup:'A++', session:'LDN.KZ', result:'Win', rr:3.0, gain:3.0, plan:'OUI', poi1:'H4 OB', poi2:'H4 IMB', risk:1, capital:0, errors:[], screens:{}, comments:{entry:'Sweep SSL + BOS M5.',errors:'',lessons:'Patience payante.'}, score:9 },
  { id:'demo-2', date:'2024-03-02', asset:'XAU/USD', dir:'Short', setup:'A+', session:'NY.AM', result:'SL', rr:-1.0, gain:-1.0, plan:'OUI', poi1:'H4 IMB', poi2:'', risk:1, capital:0, errors:[], screens:{}, comments:{entry:'BOS confirmé, entrée trop tôt.',errors:'Entrée avant confirmation.',lessons:'Attendre la clôture.'}, score:6 },
  { id:'demo-3', date:'2024-03-04', asset:'BTC/USD', dir:'Long', setup:'A++', session:'LDN.KZ', result:'Win', rr:2.5, gain:2.5, plan:'OUI', poi1:'H4 OB', poi2:'', risk:1, capital:0, errors:[], screens:{}, comments:{entry:'IMB daily + OB H4.',errors:'',lessons:'Confluence = edge.'}, score:8 },
  { id:'demo-4', date:'2024-03-05', asset:'BTC/USD', dir:'Short', setup:'A', session:'NY.PM', result:'BE', rr:0, gain:0, plan:'OUI', poi1:'M15 OB', poi2:'', risk:1, capital:0, errors:[], screens:{}, comments:{entry:'Structure correcte.',errors:'',lessons:'BE = trade géré.'}, score:7 },
  { id:'demo-5', date:'2024-03-06', asset:'XAU/USD', dir:'Long', setup:'A++', session:'LDN.KZ', result:'Win', rr:4.0, gain:4.0, plan:'OUI', poi1:'H4 OB', poi2:'H4 IMB', risk:1, capital:0, errors:[], screens:{}, comments:{entry:'Double confluence.',errors:'',lessons:'Évident = parfait.'}, score:10 },
]

// ── Render login button immediately ──────────────────────────
document.addEventListener('DOMContentLoaded', function() {
  const wrap = document.getElementById('userMenuWrap')
  if (wrap) wrap.innerHTML = '<button class="auth-login-btn" onclick="openLoginModal()">🔑 <span class="auth-btn-text">Connexion</span></button>'
  // Init demo accounts
  if (typeof loadUserAccounts === 'function') loadUserAccounts()
  // Show demo trades immediately
  window.trades = [...DEMO_TRADES]
  if (typeof renderAll === 'function') renderAll()
  if (typeof renderHomeKPIs === 'function') renderHomeKPIs()
  if (typeof updateDataInfo === 'function') updateDataInfo()
  showDemoBanner()
  // Then try to load Supabase
  loadSupabaseAndInit()
})

// ── Load Supabase dynamically ─────────────────────────────────
function loadSupabaseAndInit() {
  if (typeof supabase !== 'undefined') {
    initAuth()
    return
  }
  const script = document.createElement('script')
  script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js'
  script.crossOrigin = 'anonymous'
  script.onload = () => initAuth()
  script.onerror = () => {
    // CDN blocked — try unpkg fallback
    const s2 = document.createElement('script')
    s2.src = 'https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js'
    s2.onload = () => initAuth()
    s2.onerror = () => console.warn('Supabase CDN unavailable — running in demo mode only')
    document.head.appendChild(s2)
  }
  document.head.appendChild(script)
}

// ── Init auth ─────────────────────────────────────────────────
async function initAuth() {
  try {
    sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  } catch(e) {
    console.warn('Supabase client failed:', e)
    return
  }

  const { data: { session } } = await sb.auth.getSession()

  if (session?.user) {
    currentUser = session.user
    await loadUserTrades()
    renderUserMenu()
    hideDemoBanner()
  } else {
    currentUser = null
    const stored = localStorage.getItem('ttt_trades_v3')
    window.trades = stored ? JSON.parse(stored) : [...DEMO_TRADES]
    if (typeof renderAll === 'function') renderAll()
    if (typeof renderHomeKPIs === 'function') renderHomeKPIs()
    if (typeof updateDataInfo === 'function') updateDataInfo()
    renderUserMenu()
    showDemoBanner()
  }

  sb.auth.onAuthStateChange(async (_event, session) => {
    if (session?.user) {
      currentUser = session.user
      await loadUserTrades()
      renderUserMenu()
      hideDemoBanner()
      closeLoginModal()
      const name = session.user.user_metadata?.full_name || session.user.email.split('@')[0]
      if (typeof showToast === 'function') showToast('✅ Bienvenue ' + name + ' !')
    } else {
      currentUser = null
      const stored = localStorage.getItem('ttt_trades_v3')
      window.trades = stored ? JSON.parse(stored) : [...DEMO_TRADES]
      if (typeof renderAll === 'function') renderAll()
      if (typeof renderHomeKPIs === 'function') renderHomeKPIs()
      if (typeof updateDataInfo === 'function') updateDataInfo()
      renderUserMenu()
      showDemoBanner()
    }
  })
}

// ── Load real trades ──────────────────────────────────────────
async function loadUserTrades() {
  if (!currentUser || !sb) return
  // Load accounts first so we know active account
  if (typeof loadUserAccounts === 'function') await loadUserAccounts()
  const { data, error } = await sb.from('trades').select('*').eq('user_id', currentUser.id).order('date', { ascending: false })
  if (!error && data) {
    window.trades = data.map(t => ({
      ...t,
      comments: typeof t.comments === 'string' ? JSON.parse(t.comments) : (t.comments || {entry:'',errors:'',lessons:''}),
      errors: Array.isArray(t.errors) ? t.errors : [],
      screens: t.screens || {}
    }))
    if (typeof renderAll === 'function') renderAll()
    if (typeof renderHomeKPIs === 'function') renderHomeKPIs()
    if (typeof updateDataInfo === 'function') updateDataInfo()
  }
}

// ── CRUD ──────────────────────────────────────────────────────
async function dbAddTrade(trade) {
  if (!currentUser || !sb) { if (typeof showToast==='function') showToast('🔒 Connecte-toi pour sauvegarder'); return null }
  const { data, error } = await sb.from('trades').insert([{ ...trade, user_id: currentUser.id }]).select().single()
  if (error) { console.error(error); if (typeof showToast==='function') showToast('❌ Erreur: ' + error.message); return null }
  return data
}

async function dbUpdateTrade(id, updates) {
  if (!currentUser || !sb) return null
  const { data, error } = await sb.from('trades').update(updates).eq('id', id).eq('user_id', currentUser.id).select().single()
  if (error) { console.error(error); return null }
  return data
}

async function dbDeleteTrade(id) {
  if (!currentUser || !sb) return
  await sb.from('trades').delete().eq('id', id).eq('user_id', currentUser.id)
}

// ── Auth actions ──────────────────────────────────────────────
async function authSignIn(email, password) {
  if (!sb) return { error: { message: 'Connexion Supabase indisponible' } }
  return await sb.auth.signInWithPassword({ email, password })
}

async function authSignUp(email, password) {
  if (!sb) return { error: { message: 'Connexion Supabase indisponible' } }
  return await sb.auth.signUp({ email, password })
}

async function authGoogle() {
  if (!sb) return { error: { message: 'Connexion Supabase indisponible' } }
  return await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
}

async function authSignOut() {
  document.getElementById('authDropdown')?.classList.remove('open')
  if (sb) await sb.auth.signOut()
  currentUser = null
  const stored = localStorage.getItem('ttt_trades_v3')
  window.trades = stored ? JSON.parse(stored) : [...DEMO_TRADES]
  if (typeof gotoPage === 'function') gotoPage('home')
  if (typeof renderAll === 'function') renderAll()
  if (typeof renderHomeKPIs === 'function') renderHomeKPIs()
  renderUserMenu()
  showDemoBanner()
  if (typeof showToast === 'function') showToast('👋 Déconnecté — à bientôt !')
}

// ── User menu ─────────────────────────────────────────────────
function renderUserMenu() {
  const wrap = document.getElementById('userMenuWrap')
  if (!wrap) return
  if (!currentUser) {
    wrap.innerHTML = '<button class="auth-login-btn" onclick="openLoginModal()">🔑 <span class="auth-btn-text">Connexion</span></button>'
    return
  }
  const name = currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'Trader'
  const initials = (currentUser.email || 'TT').slice(0,2).toUpperCase()
  const avatar = currentUser.user_metadata?.avatar_url
  wrap.innerHTML = `
    <div class="auth-avatar-wrap">
      <button class="auth-avatar" onclick="toggleUserDropdown()">
        ${avatar ? `<img src="${avatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : `<span class="auth-initials">${initials}</span>`}
      </button>
      <div class="auth-dropdown" id="authDropdown">
        <div class="auth-drop-name">${name}</div>
        <div class="auth-drop-email">${currentUser.email}</div>
        <div class="auth-drop-divider"></div>
        <div class="auth-drop-badge">🟢 Données personnelles actives</div>
        <div class="auth-drop-divider"></div>
        <button class="auth-drop-item" onclick="authSignOut()">🚪 Déconnexion</button>
      </div>
    </div>`
}

function toggleUserDropdown() {
  document.getElementById('authDropdown')?.classList.toggle('open')
}

document.addEventListener('click', e => {
  if (!e.target.closest('.auth-avatar-wrap')) document.getElementById('authDropdown')?.classList.remove('open')
})

// ── Demo banner ───────────────────────────────────────────────
function showDemoBanner() {
  let b = document.getElementById('demoBanner')
  if (!b) {
    b = document.createElement('div')
    b.id = 'demoBanner'
    b.className = 'demo-banner'
    b.innerHTML = `<span class="demo-dot"></span><span>Mode démo — données fictives.</span><button onclick="openLoginModal()">Connecte-toi pour tes vraies données →</button>`
    document.body.appendChild(b)
  }
  b.style.display = 'flex'
}

function hideDemoBanner() {
  const b = document.getElementById('demoBanner')
  if (b) b.style.display = 'none'
}

// ── Login modal ───────────────────────────────────────────────
function openLoginModal() {
  let modal = document.getElementById('loginModal')
  if (!modal) {
    modal = document.createElement('div')
    modal.id = 'loginModal'
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px'
    modal.innerHTML = `
      <div style="position:absolute;inset:0;background:rgba(6,6,8,.88);backdrop-filter:blur(8px)" onclick="closeLoginModal()"></div>
      <div class="login-card">
        <button class="login-close" onclick="closeLoginModal()">✕</button>
        <div class="login-header">
          <div class="login-torii">⛩️</div>
          <div class="login-title">THE TRADER'S TEMPLE</div>
          <div class="login-sub">DISCIPLINE · PATIENCE · HABITUDE</div>
        </div>
        <div class="demo-banner-inline"><span class="demo-dot"></span>Mode démo actif — connecte-toi pour accéder à tes données</div>
        <div class="login-tabs">
          <button class="login-tab active" id="ltab-login" onclick="switchLoginTab('login')">Connexion</button>
          <button class="login-tab" id="ltab-signup" onclick="switchLoginTab('signup')">Créer un compte</button>
        </div>
        <div class="login-form">
          <div class="login-field"><label class="login-label">Email</label><input type="email" id="loginEmail" class="login-input" placeholder="ton@email.com"></div>
          <div class="login-field"><label class="login-label">Mot de passe</label><input type="password" id="loginPassword" class="login-input" placeholder="••••••••" onkeydown="if(event.key==='Enter')handleLoginSubmit()"></div>
          <div id="loginError" class="login-error" style="display:none"></div>
          <div id="loginSuccess" class="login-success" style="display:none"></div>
          <button class="login-submit" id="loginSubmitBtn" onclick="handleLoginSubmit()">⛩️ Entrer dans le Temple</button>
        </div>
        <div class="login-divider"><div class="login-div-line"></div><span>ou</span><div class="login-div-line"></div></div>
        <button class="login-google" onclick="handleGoogle()">
          <svg width="18" height="18" viewBox="0 0 18 18" style="margin-right:10px;flex-shrink:0">
            <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
            <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
            <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z"/>
          </svg>
          Continuer avec Google
        </button>
        <div class="login-demo-link"><span>Juste explorer ?</span><button onclick="closeLoginModal()">Continuer en mode démo →</button></div>
      </div>`
    document.body.appendChild(modal)
  }
  modal.style.display = 'flex'
}

function closeLoginModal() {
  const m = document.getElementById('loginModal')
  if (m) m.style.display = 'none'
}

let loginMode = 'login'
function switchLoginTab(mode) {
  loginMode = mode
  document.querySelectorAll('.login-tab').forEach(t => t.classList.remove('active'))
  document.getElementById('ltab-' + mode)?.classList.add('active')
  const btn = document.getElementById('loginSubmitBtn')
  if (btn) btn.textContent = mode === 'login' ? '⛩️ Entrer dans le Temple' : '🔑 Créer mon compte'
  document.getElementById('loginError').style.display = 'none'
  document.getElementById('loginSuccess').style.display = 'none'
}

async function handleLoginSubmit() {
  const email = document.getElementById('loginEmail')?.value?.trim()
  const password = document.getElementById('loginPassword')?.value
  const errEl = document.getElementById('loginError')
  const sucEl = document.getElementById('loginSuccess')
  const btn = document.getElementById('loginSubmitBtn')
  if (!email || !password) { errEl.textContent = '⚠️ Remplis tous les champs'; errEl.style.display = 'block'; return }
  btn.textContent = '...'; btn.disabled = true
  errEl.style.display = 'none'; sucEl.style.display = 'none'
  if (loginMode === 'login') {
    const { error } = await authSignIn(email, password)
    if (error) { errEl.textContent = '⚠️ ' + error.message; errEl.style.display = 'block' }
  } else {
    const { error } = await authSignUp(email, password)
    if (error) { errEl.textContent = '⚠️ ' + error.message; errEl.style.display = 'block' }
    else { sucEl.textContent = '✅ Compte créé ! Vérifie ton email.'; sucEl.style.display = 'block' }
  }
  btn.textContent = loginMode === 'login' ? '⛩️ Entrer dans le Temple' : '🔑 Créer mon compte'
  btn.disabled = false
}

async function handleGoogle() {
  const errEl = document.getElementById('loginError')
  if (!sb) {
    if (errEl) { errEl.textContent = '⚠️ Supabase non disponible — réessaie dans quelques secondes'; errEl.style.display = 'block' }
    // Try to reload Supabase and retry
    loadSupabaseAndInit()
    return
  }
  const { error } = await authGoogle()
  if (error && errEl) { errEl.textContent = '⚠️ ' + error.message; errEl.style.display = 'block' }
}

// ── Expose globals ────────────────────────────────────────────
window.openLoginModal = openLoginModal
window.closeLoginModal = closeLoginModal
window.switchLoginTab = switchLoginTab
window.handleLoginSubmit = handleLoginSubmit
window.handleGoogle = handleGoogle
window.toggleUserDropdown = toggleUserDropdown
window.authSignOut = authSignOut
window.dbAddTrade = dbAddTrade
window.dbUpdateTrade = dbUpdateTrade
window.dbDeleteTrade = dbDeleteTrade
window.loadUserTrades = loadUserTrades
Object.defineProperty(window, 'currentUser', { get: () => currentUser, set: v => { currentUser = v } })
