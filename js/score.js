// TRADE SCORE /10
// ============================================================
const ALLOWED_SESSIONS=['LDN.KZ','NY.AM'];
function calcTradeScore(t){
  let score=0;
  // Setup quality (3pts)
  if(t.setup==='A++')score+=3;
  else if(t.setup==='A+')score+=2.5;
  else if(t.setup==='A')score+=1.5;
  else if(t.setup==='Scalp')score+=1;
  // Zone POI (2pts)
  const zones=[t.poi1,t.poi2].filter(Boolean);
  if(zones.length>=2)score+=2;
  else if(zones.length===1)score+=1;
  // Authorized session (2pts)
  if(ALLOWED_SESSIONS.includes(t.session))score+=2;
  // Plan respected (2pts)
  if(t.plan==='OUI')score+=2;
  // Errors penalty (-0.5 per error, max -2)
  const errPenalty=Math.min(2,(t.errors||[]).length*0.5);
  score-=errPenalty;
  return Math.max(0,Math.round(score*10)/10);
}
function scoreClass(s){
  if(s>=8)return'score-great';
  if(s>=6)return'score-good';
  if(s>=4)return'score-ok';
  return'score-bad';
}

// ============================================================
// ANALYSE PAGE
