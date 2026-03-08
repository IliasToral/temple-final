// DATA
// ============================================================
// trades starts empty — auth.js fills it after load (Supabase or demo data)
let trades = [];

// save() — only used in demo mode (no login)
function save() {
  if (typeof currentUser !== 'undefined' && currentUser) return;
  localStorage.setItem('ttt_trades_v3', JSON.stringify(trades));
}

function getZone(cap) {
  const startCap = typeof getActiveCapital==='function' ? getActiveCapital() : 5000;
  const pct = cap / startCap;
  if(pct>=0.96) return {l:'VERTE', c:'zv'};
  if(pct>=0.94) return {l:'ORANGE', c:'zo'};
  if(pct>=0.92) return {l:'ROUGE', c:'zr'};
  return {l:'NOIRE', c:'zn'};
}

window.save = save;
window.getZone = getZone;
