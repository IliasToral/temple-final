// REVIEW — Semaine + Quarter
// ============================================================

const REVIEW_YEARS = [2024, 2025, 2026];
const QUARTERS = [
  {id:'Q1', label:'Q1 — Jan/Mar', months:['JAN','FEV','MAR'], mNums:[0,1,2]},
  {id:'Q2', label:'Q2 — Avr/Jun', months:['AVR','MAI','JUN'], mNums:[3,4,5]},
  {id:'Q3', label:'Q3 — Jul/Sep', months:['JUL','AOU','SEP'], mNums:[6,7,8]},
  {id:'Q4', label:'Q4 — Oct/Dec', months:['OCT','NOV','DEC'], mNums:[9,10,11]},
];

const MOODS = ['😤','😰','😐','🙂','🔥'];
const MOOD_LABELS = ['Très mauvais','Mauvais','Neutre','Bon','Excellent'];

let reviewData = JSON.parse(localStorage.getItem('ttt_review_v2') || '{}');
let activeReviewYear = new Date().getFullYear();
let activeReviewTab = 'semaine'; // 'semaine' or 'quarter'

function saveReview() {
  localStorage.setItem('ttt_review_v2', JSON.stringify(reviewData));
}

// ── Week helpers ─────────────────────────────────────────────
function getWeekKey(date) {
  // ISO week: YYYY-Www
  const d = new Date(date);
  d.setHours(0,0,0,0);
  d.setDate(d.getDate() + 4 - (d.getDay()||7));
  const y = d.getFullYear();
  const w = Math.ceil(((d - new Date(y,0,1))/86400000 + 1)/7);
  return `${y}-W${String(w).padStart(2,'0')}`;
}

function getWeekLabel(key) {
  // Convert YYYY-Www to "Semaine du DD MMM"
  const [year, wStr] = key.split('-W');
  const w = parseInt(wStr);
  const jan4 = new Date(parseInt(year), 0, 4);
  const monday = new Date(jan4);
  monday.setDate(jan4.getDate() - (jan4.getDay()||7) + 1 + (w-1)*7);
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const M = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  return `Sem. du ${monday.getDate()} ${M[monday.getMonth()]} → ${sunday.getDate()} ${M[sunday.getMonth()]}`;
}

function getCurrentWeekKey() { return getWeekKey(new Date()); }

function getWeekData(key) {
  if (!reviewData[key]) reviewData[key] = {
    mood: 2,
    bien: '', mal: '', ameliorer: '', notes: '',
    saved: false
  };
  return reviewData[key];
}

// ── Quarter helpers ───────────────────────────────────────────
function getQData(year, qid) {
  const k = `${year}_${qid}`;
  if (!reviewData[k]) reviewData[k] = {
    mood: 2,
    bien: '', mal: '', ameliorer: '', notes: '',
    wins:'', losses:'', be:'', netpl:'', months:{}
  };
  return reviewData[k];
}

// ── Stats from trades ─────────────────────────────────────────
function getWeekStats(weekKey) {
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  const weekTrades = trades.filter(t => getWeekKey(t.date) === weekKey);
  const wins = weekTrades.filter(t => !['SL','BE'].includes(t.result)).length;
  const wr = weekTrades.length ? Math.round(wins/weekTrades.length*100) : 0;
  const pnl = weekTrades.reduce((s,t) => s + (parseFloat(t.rr)||0), 0);
  return { total: weekTrades.length, wins, wr, pnl };
}

function getQuarterStats(year, q) {
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  const qTrades = trades.filter(t => {
    const d = new Date(t.date);
    return d.getFullYear() === year && q.mNums.includes(d.getMonth());
  });
  const wins = qTrades.filter(t => !['SL','BE'].includes(t.result)).length;
  const wr = qTrades.length ? Math.round(wins/qTrades.length*100) : 0;
  const pnl = qTrades.reduce((s,t) => s + (parseFloat(t.rr)||0), 0);
  return { total: qTrades.length, wins, wr, pnl };
}

// ── Render tabs ───────────────────────────────────────────────
function renderReviewYearTabs() {
  const tabs = document.getElementById('reviewYearTabs');
  if (!tabs) return;
  tabs.innerHTML = `
    <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap;">
      <button class="ry-tab-main${activeReviewTab==='semaine'?' active':''}" onclick="switchReviewTab('semaine')">📅 Review Semaine</button>
      <button class="ry-tab-main${activeReviewTab==='quarter'?' active':''}" onclick="switchReviewTab('quarter')">📊 Review Quarter</button>
    </div>
    ${activeReviewTab==='quarter' ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:24px">
      ${REVIEW_YEARS.map(y=>`<button class="ry-btn${y===activeReviewYear?' active':''}" onclick="switchReviewYear(${y})">${y}</button>`).join('')}
    </div>` : ''}
  `;
}

function switchReviewTab(tab) {
  activeReviewTab = tab;
  renderReviewYearTabs();
  if (tab === 'semaine') renderWeekReview();
  else renderReviewYearPanel(activeReviewYear);
}

function switchReviewYear(year) {
  activeReviewYear = year;
  renderReviewYearTabs();
  renderReviewYearPanel(year);
}

// ── Render week review ────────────────────────────────────────
function renderWeekReview() {
  const panels = document.getElementById('reviewYearPanels');
  if (!panels) return;

  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  
  // Get all weeks from trades + current week
  const allWeeks = new Set([getCurrentWeekKey()]);
  trades.forEach(t => allWeeks.add(getWeekKey(t.date)));
  const weeks = [...allWeeks].sort().reverse().slice(0, 16); // last 16 weeks

  // Week selector
  const currentKey = getCurrentWeekKey();
  let selectedWeek = reviewData._selectedWeek || currentKey;
  if (!weeks.includes(selectedWeek)) selectedWeek = currentKey;

  const stats = getWeekStats(selectedWeek);
  const d = getWeekData(selectedWeek);

  panels.innerHTML = `
    <div style="margin-bottom:20px">
      <label style="font-family:'Space Mono',monospace;font-size:9px;letter-spacing:2px;color:var(--text-dim);display:block;margin-bottom:8px">SEMAINE</label>
      <select onchange="selectWeek(this.value)" style="background:var(--panel);border:1px solid var(--border);color:var(--white);font-family:'Space Mono',monospace;font-size:11px;padding:8px 12px;outline:none;width:100%;max-width:360px">
        ${weeks.map(w => `<option value="${w}" ${w===selectedWeek?'selected':''}>${getWeekLabel(w)} ${w===currentKey?'(en cours)':''}</option>`).join('')}
      </select>
    </div>

    <!-- Stats auto -->
    <div class="rv-stats-row">
      <div class="rv-stat"><div class="rv-stat-val">${stats.total}</div><div class="rv-stat-lbl">Trades</div></div>
      <div class="rv-stat"><div class="rv-stat-val" style="color:${stats.wr>=50?'var(--green)':'var(--red)'}">${stats.wr}%</div><div class="rv-stat-lbl">Win Rate</div></div>
      <div class="rv-stat"><div class="rv-stat-val" style="color:${stats.pnl>=0?'var(--green)':'var(--red)'}">${stats.pnl>=0?'+':''}${stats.pnl.toFixed(1)}R</div><div class="rv-stat-lbl">Net P/L</div></div>
      <div class="rv-stat"><div class="rv-stat-val">${stats.wins}</div><div class="rv-stat-lbl">Wins</div></div>
    </div>

    <!-- Mood -->
    <div class="rv-section">
      <div class="rv-section-title">🧠 HUMEUR DE LA SEMAINE</div>
      <div class="rv-mood-row">
        ${MOODS.map((emoji, i) => `
          <button class="rv-mood-btn ${d.mood===i?'active':''}" onclick="setReviewMood('week','${selectedWeek}',${i})">
            <span class="rv-mood-emoji">${emoji}</span>
            <span class="rv-mood-lbl">${MOOD_LABELS[i]}</span>
          </button>`).join('')}
      </div>
    </div>

    <!-- Ce que j'ai bien fait -->
    <div class="rv-section">
      <div class="rv-section-title">✅ CE QUE J'AI BIEN FAIT</div>
      <textarea class="rv-textarea" placeholder="Mes points forts cette semaine..." oninput="updateWeekField('${selectedWeek}','bien',this.value)">${d.bien||''}</textarea>
    </div>

    <!-- Ce que j'ai mal fait -->
    <div class="rv-section">
      <div class="rv-section-title">❌ CE QUE J'AI MAL FAIT</div>
      <textarea class="rv-textarea" placeholder="Mes erreurs, mes manquements..." oninput="updateWeekField('${selectedWeek}','mal',this.value)">${d.mal||''}</textarea>
    </div>

    <!-- À améliorer -->
    <div class="rv-section">
      <div class="rv-section-title">🎯 CE QUE JE VAIS AMÉLIORER</div>
      <textarea class="rv-textarea" placeholder="Mon plan d'action pour la semaine prochaine..." oninput="updateWeekField('${selectedWeek}','ameliorer',this.value)">${d.ameliorer||''}</textarea>
    </div>

    <!-- Notes libres -->
    <div class="rv-section">
      <div class="rv-section-title">📝 NOTES LIBRES</div>
      <textarea class="rv-textarea rv-textarea-lg" placeholder="Pensées, observations, contexte de marché, état mental..." oninput="updateWeekField('${selectedWeek}','notes',this.value)">${d.notes||''}</textarea>
    </div>

    <button class="rv-save-btn" onclick="saveWeekReview('${selectedWeek}')">💾 SAUVEGARDER LA REVIEW</button>
  `;
}

function selectWeek(key) {
  reviewData._selectedWeek = key;
  renderWeekReview();
}

function updateWeekField(key, field, val) {
  getWeekData(key)[field] = val;
}

function setReviewMood(type, key, idx) {
  if (type === 'week') getWeekData(key).mood = idx;
  else getQData(activeReviewYear, key).mood = idx;
  saveReview();
  if (type === 'week') renderWeekReview();
  else renderReviewYearPanel(activeReviewYear);
}
window.setReviewMood = setReviewMood;

function saveWeekReview(key) {
  saveReview();
  const btn = document.querySelector('.rv-save-btn');
  if (btn) { btn.textContent = '✅ REVIEW SAUVEGARDÉE !'; setTimeout(() => btn.textContent = '💾 SAUVEGARDER LA REVIEW', 2000); }
}

// ── Render quarter review ─────────────────────────────────────
function renderReviewYearPanel(year) {
  const panels = document.getElementById('reviewYearPanels');
  if (!panels) return;

  // Annual summary from trades
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  const yearTrades = trades.filter(t => new Date(t.date).getFullYear() === year);
  const yWins = yearTrades.filter(t => !['SL','BE'].includes(t.result)).length;
  const yWR = yearTrades.length ? Math.round(yWins/yearTrades.length*100) : 0;
  const yPNL = yearTrades.reduce((s,t) => s + (parseFloat(t.rr)||0), 0);

  panels.innerHTML = `
    <!-- Annual summary -->
    <div class="rv-annual">
      <div class="rv-annual-title">📊 BILAN ${year}</div>
      <div class="rv-stats-row">
        <div class="rv-stat"><div class="rv-stat-val">${yearTrades.length}</div><div class="rv-stat-lbl">Trades</div></div>
        <div class="rv-stat"><div class="rv-stat-val" style="color:${yWR>=50?'var(--green)':'var(--red)'}">${yWR}%</div><div class="rv-stat-lbl">Win Rate</div></div>
        <div class="rv-stat"><div class="rv-stat-val" style="color:${yPNL>=0?'var(--green)':'var(--red)'}">${yPNL>=0?'+':''}${yPNL.toFixed(1)}R</div><div class="rv-stat-lbl">Net P/L</div></div>
        <div class="rv-stat"><div class="rv-stat-val">${yWins}</div><div class="rv-stat-lbl">Wins</div></div>
      </div>
    </div>

    <!-- Quarter cards -->
    <div class="quarter-grid">
      ${QUARTERS.map(q => renderQCard(year, q)).join('')}
    </div>
  `;
}

function renderQCard(year, q) {
  const d = getQData(year, q.id);
  const stats = getQuarterStats(year, q);

  return `
  <div class="quarter-card">
    <div class="q-header">
      <div class="q-title">${q.id}</div>
      <div class="q-months-lbl">${q.months.join(' · ')}</div>
    </div>
    <div class="q-body">

      <!-- Auto stats from trades -->
      <div class="rv-stats-row" style="margin-bottom:16px">
        <div class="rv-stat"><div class="rv-stat-val" style="font-size:14px">${stats.total}</div><div class="rv-stat-lbl">Trades</div></div>
        <div class="rv-stat"><div class="rv-stat-val" style="font-size:14px;color:${stats.wr>=50?'var(--green)':'var(--red)'}">${stats.wr}%</div><div class="rv-stat-lbl">WR</div></div>
        <div class="rv-stat"><div class="rv-stat-val" style="font-size:14px;color:${stats.pnl>=0?'var(--green)':'var(--red)'}">${stats.pnl>=0?'+':''}${stats.pnl.toFixed(1)}R</div><div class="rv-stat-lbl">P/L</div></div>
      </div>

      <!-- Mood -->
      <div style="margin-bottom:14px">
        <div class="rv-section-title" style="font-size:11px;margin-bottom:8px">🧠 HUMEUR DU QUARTER</div>
        <div style="display:flex;gap:6px">
          ${MOODS.map((emoji, i) => `<button class="rv-mood-btn-sm ${d.mood===i?'active':''}" onclick="setReviewMood('quarter','${q.id}',${i})" title="${MOOD_LABELS[i]}">${emoji}</button>`).join('')}
        </div>
      </div>

      <!-- Fields -->
      <div style="margin-bottom:10px">
        <div class="rv-section-title" style="font-size:11px;margin-bottom:6px">✅ BIEN FAIT</div>
        <textarea class="rv-textarea rv-textarea-sm" placeholder="Points forts..." oninput="updateQReviewField('${year}','${q.id}','bien',this.value)">${d.bien||''}</textarea>
      </div>
      <div style="margin-bottom:10px">
        <div class="rv-section-title" style="font-size:11px;margin-bottom:6px">❌ MAL FAIT</div>
        <textarea class="rv-textarea rv-textarea-sm" placeholder="Erreurs..." oninput="updateQReviewField('${year}','${q.id}','mal',this.value)">${d.mal||''}</textarea>
      </div>
      <div style="margin-bottom:10px">
        <div class="rv-section-title" style="font-size:11px;margin-bottom:6px">🎯 À AMÉLIORER</div>
        <textarea class="rv-textarea rv-textarea-sm" placeholder="Plan d'action..." oninput="updateQReviewField('${year}','${q.id}','ameliorer',this.value)">${d.ameliorer||''}</textarea>
      </div>
      <div style="margin-bottom:14px">
        <div class="rv-section-title" style="font-size:11px;margin-bottom:6px">📝 NOTES</div>
        <textarea class="rv-textarea rv-textarea-sm" placeholder="Observations libres..." oninput="updateQReviewField('${year}','${q.id}','notes',this.value)">${d.notes||''}</textarea>
      </div>

      <button class="q-save-btn" id="qsave_${year}_${q.id}" onclick="saveQCard('${year}','${q.id}')">💾 Sauvegarder</button>
    </div>
  </div>`;
}

function updateWeekField(key, field, val) { getWeekData(key)[field] = val; }
function updateQReviewField(year, qid, field, val) { getQData(year, qid)[field] = val; }
window.updateWeekField = updateWeekField;
window.updateQReviewField = updateQReviewField;
window.selectWeek = selectWeek;

function saveQCard(year, qid) {
  saveReview();
  const btn = document.getElementById(`qsave_${year}_${qid}`);
  if (btn) { btn.textContent = '✅ Sauvegardé !'; btn.classList.add('saved'); setTimeout(()=>{btn.textContent='💾 Sauvegarder';btn.classList.remove('saved');},2000); }
}

// Entry point called by navigation.js
function renderReviewYearTabs() {
  const tabs = document.getElementById('reviewYearTabs');
  if (!tabs) return;
  tabs.innerHTML = `
    <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap">
      <button class="ry-tab-main${activeReviewTab==='semaine'?' active':''}" onclick="switchReviewTab('semaine')">📅 Semaine</button>
      <button class="ry-tab-main${activeReviewTab==='quarter'?' active':''}" onclick="switchReviewTab('quarter')">📊 Quarter</button>
    </div>
    ${activeReviewTab==='quarter' ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:24px">
      ${REVIEW_YEARS.map(y=>`<button class="ry-btn${y===activeReviewYear?' active':''}" onclick="switchReviewYear(${y})">${y}</button>`).join('')}
    </div>` : ''}
  `;
}

// Sync result ↔ gain (unchanged)
function syncResultGain(){
  const result=document.getElementById('fResult').value;
  const gainEl=document.getElementById('fGain');
  const gain=parseFloat(gainEl.value);
  if(result==='SL'){if(gainEl.value===''||gain>0)gainEl.value=-1;gainEl.style.borderColor='var(--red)';}
  else if(result==='BE'){gainEl.value=0;gainEl.style.borderColor='var(--text-dim)';}
  else{if(gain<=0)gainEl.value='';gainEl.style.borderColor='var(--green)';}
}
function syncGainResult(){
  const gainEl=document.getElementById('fGain');
  const resultEl=document.getElementById('fResult');
  const gain=parseFloat(gainEl.value);
  if(isNaN(gain))return;
  if(gain<0){resultEl.value='SL';gainEl.style.borderColor='var(--red)';}
  else if(gain===0){resultEl.value='BE';gainEl.style.borderColor='var(--text-dim)';}
  else{if(resultEl.value==='SL'||resultEl.value==='BE')resultEl.value='TP1';gainEl.style.borderColor='var(--green)';}
}
