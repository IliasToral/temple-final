// GOALS
// ============================================================
let goalsData=JSON.parse(localStorage.getItem('ttt_goals_v1')||'{"wr":60,"r":10,"capital":6000,"plan":90}');
function saveGoals(){
  goalsData.wr=parseFloat(document.getElementById('goalWR')?.value)||60;
  goalsData.r=parseFloat(document.getElementById('goalR')?.value)||10;
  goalsData.capital=parseFloat(document.getElementById('goalCapital')?.value)||6000;
  goalsData.plan=parseFloat(document.getElementById('goalPlan')?.value)||90;
  localStorage.setItem('ttt_goals_v1',JSON.stringify(goalsData));
}
function renderGoals(){
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  if(!document.getElementById('goalWR'))return;
  document.getElementById('goalWR').value=goalsData.wr;
  document.getElementById('goalR').value=goalsData.r;
  document.getElementById('goalCapital').value=goalsData.capital;
  document.getElementById('goalPlan').value=goalsData.plan;

  // Current month trades
  const now=new Date();
  const monthKey=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const monthTrades=trades.filter(t=>t.date.startsWith(monthKey));

  // WR
  if(trades.length){
    const wr=Math.round(trades.filter(t=>!['SL','BE'].includes(t.result)).length/trades.length*100);
    const pct=Math.min(100,Math.round(wr/goalsData.wr*100));
    const color=pct>=100?'var(--green)':pct>=60?'var(--gold)':'var(--red)';
    document.getElementById('goalWRCurrent').textContent=wr+'%';
    document.getElementById('goalWRCurrent').style.color=color;
    document.getElementById('goalWRTarget').textContent=`Objectif : ${goalsData.wr}%`;
    document.getElementById('goalWRBar').style.width=pct+'%';
    document.getElementById('goalWRBar').style.background=color;
    document.getElementById('goalWRPct').textContent=pct+'% de l\'objectif atteint';
  }

  // R mensuel
  const monthR=monthTrades.reduce((s,t)=>s+t.gain,0);
  const rPct=goalsData.r>0?Math.min(100,Math.round(Math.max(0,monthR)/goalsData.r*100)):0;
  const rColor=rPct>=100?'var(--green)':rPct>=60?'var(--gold)':'var(--red)';
  document.getElementById('goalRCurrent').textContent=(monthR>=0?'+':'')+monthR.toFixed(1)+'R ce mois';
  document.getElementById('goalRCurrent').style.color=rColor;
  document.getElementById('goalRTarget').textContent=`Objectif : ${goalsData.r}R`;
  document.getElementById('goalRBar').style.width=rPct+'%';
  document.getElementById('goalRBar').style.background=rColor;
  document.getElementById('goalRPct').textContent=rPct+'% de l\'objectif atteint';

  // Capital
  const lastCap=trades.filter(t=>t.capital>0).slice(-1)[0]?.capital||5000;
  const capPct=Math.min(100,Math.round(Math.max(0,(lastCap-5000))/(goalsData.capital-5000)*100));
  const capColor=capPct>=100?'var(--green)':capPct>=60?'var(--gold)':'var(--red)';
  document.getElementById('goalCapCurrent').textContent=lastCap.toFixed(0)+'€';
  document.getElementById('goalCapCurrent').style.color=capColor;
  document.getElementById('goalCapTarget').textContent=`Objectif : ${goalsData.capital}€`;
  document.getElementById('goalCapBar').style.width=capPct+'%';
  document.getElementById('goalCapBar').style.background=capColor;
  document.getElementById('goalCapPct').textContent=capPct+'% de l\'objectif atteint';

  // Plan respect
  const planPct2=trades.length?Math.round(trades.filter(t=>t.plan==='OUI').length/trades.length*100):0;
  const planGoalPct=Math.min(100,Math.round(planPct2/goalsData.plan*100));
  const planColor=planGoalPct>=100?'var(--green)':planGoalPct>=60?'var(--gold)':'var(--red)';
  document.getElementById('goalPlanCurrent').textContent=planPct2+'%';
  document.getElementById('goalPlanCurrent').style.color=planColor;
  document.getElementById('goalPlanTarget').textContent=`Objectif : ${goalsData.plan}%`;
  document.getElementById('goalPlanBar').style.width=planGoalPct+'%';
  document.getElementById('goalPlanBar').style.background=planColor;
  document.getElementById('goalPlanPct').textContent=planGoalPct+'% de l\'objectif atteint';

  // Level
  const n=trades.length;
  const levels=[{max:20,lv:0},{max:50,lv:1},{max:100,lv:2},{max:200,lv:3},{max:500,lv:4},{max:Infinity,lv:5}];
  const lvl=levels.find(l=>n<=l.max);
  document.querySelectorAll('.level-item').forEach(el=>el.classList.remove('active'));
  document.querySelector(`[data-level="${lvl.lv}"]`)?.classList.add('active');
  const descs=['Commence ton voyage. Pose les bases.','Tu apprends les mécanismes. Continue.','Tu bâtis ta consistance. Bel effort.','Tu maîtrises ta méthode. Solidifie.','Excellence en cours. Le temple te reconnaît.','Le marché n\'a plus de secrets pour toi. 🏯'];
  const descEl=document.getElementById('levelDesc');
  if(descEl)descEl.textContent=`${n} trades · ${descs[lvl.lv]}`;
}

// ============================================================
// SANCTUAIRE
