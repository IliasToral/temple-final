// ANALYSE PAGE
// ============================================================
let chartScoreDist=null,chartForme=null;
function renderAnalyse(){
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  if(!trades.length){
    ['avgScoreVal','topScoreVal','lowScoreVal','highScoreWR'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent='—';});
    return;
  }
  const scored=trades.map(t=>({...t,score:calcTradeScore(t)}));

  // KPIs
  const scores=scored.map(t=>t.score);
  const avg=Math.round(scores.reduce((a,b)=>a+b,0)/scores.length*10)/10;
  const top=Math.max(...scores);
  const low=Math.min(...scores);
  const highQ=scored.filter(t=>t.score>=7);
  const highWR=highQ.length?Math.round(highQ.filter(t=>!['SL','BE'].includes(t.result)).length/highQ.length*100):0;

  const s=(id,v,c)=>{const e=document.getElementById(id);if(e){e.textContent=v;if(c)e.style.color=c;}};
  s('avgScoreVal',avg+'/10',avg>=7?'var(--green)':avg>=5?'var(--gold)':'var(--red)');
  s('topScoreVal',top+'/10','var(--green)');
  s('lowScoreVal',low+'/10','var(--red)');
  s('highScoreWR',highWR+'%',highWR>=50?'var(--green)':'var(--red)');

  // Score distribution chart
  if(chartScoreDist){chartScoreDist.destroy();chartScoreDist=null;}
  const bins=[0,0,0,0,0]; // 0-2, 2-4, 4-6, 6-8, 8-10
  scored.forEach(t=>{
    const i=Math.min(4,Math.floor(t.score/2));
    bins[i]++;
  });
  const csd=document.getElementById('cScoreDist');
  if(csd){
    chartScoreDist=new Chart(csd,{type:'bar',data:{
      labels:['0–2','2–4','4–6','6–8','8–10'],
      datasets:[{label:'Trades',data:bins,backgroundColor:['rgba(192,57,43,.5)','rgba(230,126,34,.5)','rgba(241,196,15,.5)','rgba(201,168,76,.5)','rgba(46,204,113,.5)'],borderColor:['#c0392b','#e67e22','#f1c40f','#c9a84c','#2ecc71'],borderWidth:1}]
    },options:{responsive:true,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#5a5448',font:{family:'Space Mono',size:9}},grid:{color:'rgba(255,255,255,.03)'}},y:{ticks:{color:'#5a5448',font:{family:'Space Mono',size:9}},grid:{color:'rgba(255,255,255,.03)'}}}}});
  }

  // Patterns
  renderPatterns(scored);

  // Forme curve
  renderFormeCurve(scored);
}

function renderPatterns(scored){
  const el=document.getElementById('patternsList');
  if(!el||!scored.length)return;
  const patterns=[];

  // Per session WR
  const sessions=['Asian.KZ','LDN.KZ','NY.AM','NY.PM'];
  sessions.forEach(sess=>{
    const st=scored.filter(t=>t.session===sess);
    if(st.length<3)return;
    const wr=Math.round(st.filter(t=>!['SL','BE'].includes(t.result)).length/st.length*100);
    const r=st.reduce((s,t)=>s+t.gain,0);
    if(wr<=30)patterns.push({type:'warn',icon:'⚠️',title:`${sess} : zone de danger`,desc:`Tu perds ${100-wr}% de tes trades en ${sess} (${st.length} trades). Net P/L : ${r>=0?'+':''}${r.toFixed(1)}R.`,stat:`WR ${wr}% · ${st.length} trades`});
    else if(wr>=65)patterns.push({type:'good',icon:'🎯',title:`${sess} : ta meilleure session`,desc:`${wr}% de winrate en ${sess} sur ${st.length} trades. Continue à te concentrer sur cette fenêtre.`,stat:`WR ${wr}% · +${r.toFixed(1)}R`});
  });

  // Per setup WR
  ['A++','A+','A','A-','Scalp'].forEach(setup=>{
    const st=scored.filter(t=>t.setup===setup);
    if(st.length<3)return;
    const wr=Math.round(st.filter(t=>!['SL','BE'].includes(t.result)).length/st.length*100);
    const r=st.reduce((s,t)=>s+t.gain,0);
    if(wr>=70)patterns.push({type:'good',icon:'⚔️',title:`Setup ${setup} : ton arme principale`,desc:`${wr}% de winrate sur tes setups ${setup}. Ces trades sont ta force.`,stat:`WR ${wr}% · +${r.toFixed(1)}R · ${st.length} trades`});
    if(setup==='A-'&&st.length>=3&&wr<40)patterns.push({type:'warn',icon:'🚫',title:'Setup A- : à éviter',desc:`Tes setups A- ont seulement ${wr}% de WR. Ces trades te coûtent plus qu'ils ne te rapportent.`,stat:`WR ${wr}% · ${r.toFixed(1)}R · ${st.length} trades`});
  });

  // Revenge trading pattern
  const slDays={};
  scored.forEach(t=>{if(t.result==='SL'){slDays[t.date]=(slDays[t.date]||0)+1;}});
  const revengeCount=Object.values(slDays).filter(v=>v>=2).length;
  if(revengeCount>=2)patterns.push({type:'warn',icon:'😤',title:'Pattern de revenge trading détecté',desc:`${revengeCount} journées avec 2+ SL consécutifs. Quand tu prends un SL, arrête-toi. Le marché sera là demain.`,stat:`${revengeCount} jours affectés`});

  // Plan respect correlation
  const planOui=scored.filter(t=>t.plan==='OUI');
  const planNon=scored.filter(t=>t.plan==='NON');
  if(planOui.length>=3&&planNon.length>=3){
    const wrOui=Math.round(planOui.filter(t=>!['SL','BE'].includes(t.result)).length/planOui.length*100);
    const wrNon=Math.round(planNon.filter(t=>!['SL','BE'].includes(t.result)).length/planNon.length*100);
    if(wrOui-wrNon>=15)patterns.push({type:'good',icon:'📋',title:'Le plan = ta performance',desc:`Quand tu respectes le plan : ${wrOui}% WR. Quand tu ne le respectes pas : ${wrNon}% WR. L'écart parle de lui-même.`,stat:`+${wrOui-wrNon}% WR avec plan`});
  }

  // Score vs result correlation
  const highScoreLosses=scored.filter(t=>t.score>=7&&t.result==='SL').length;
  const lowScoreWins=scored.filter(t=>t.score<=4&&!['SL','BE'].includes(t.result)).length;
  if(lowScoreWins>=3)patterns.push({type:'info',icon:'🎲',title:'Trades hasardeux gagnants',desc:`${lowScoreWins} trades de basse qualité (≤4/10) ont été gagnants. Ne tire pas les mauvaises conclusions — la consistance vient de la qualité.`,stat:`${lowScoreWins} trades ≤4/10 gagnants`});

  // Best asset
  ['BTC/USD','XAU/USD'].forEach(asset=>{
    const at=scored.filter(t=>t.asset===asset);
    if(at.length<4)return;
    const wr=Math.round(at.filter(t=>!['SL','BE'].includes(t.result)).length/at.length*100);
    const r=at.reduce((s,t)=>s+t.gain,0);
    if(wr>=65)patterns.push({type:'good',icon:'💎',title:`${asset} : ton actif de prédilection`,desc:`${wr}% de winrate sur ${asset} (${at.length} trades). C'est là que tu es le plus à l'aise.`,stat:`${r>=0?'+':''}${r.toFixed(1)}R net`});
  });

  if(!patterns.length){
    el.innerHTML=`<div class="empty-st"><div class="empty-icon">🔍</div>Pas encore assez de trades pour détecter des patterns significatifs.<br><span style="font-size:12px">Reviens après 10+ trades.</span></div>`;
    return;
  }

  el.innerHTML=patterns.map(p=>`<div class="pattern-card ${p.type}">
    <div class="pattern-icon">${p.icon}</div>
    <div style="flex:1">
      <div class="pattern-title">${p.title}</div>
      <div class="pattern-desc">${p.desc}</div>
      <div class="pattern-stat" style="color:${p.type==='warn'?'var(--red)':p.type==='good'?'var(--green)':'var(--gold-dim)'}">${p.stat}</div>
    </div>
  </div>`).join('');
}

function renderFormeCurve(scored){
  // Group by ISO week
  const weeks={};
  scored.forEach(t=>{
    const d=new Date(t.date);
    const jan4=new Date(d.getFullYear(),0,4);
    const wk=Math.ceil(((d-jan4)/86400000+jan4.getDay()+1)/7);
    const key=`${d.getFullYear()}-W${String(wk).padStart(2,'0')}`;
    if(!weeks[key])weeks[key]={trades:[],score:0};
    weeks[key].trades.push(t);
  });
  const labels=Object.keys(weeks).sort();
  // Weekly score = avg trade score + WR bonus
  const data=labels.map(k=>{
    const wt=weeks[k].trades;
    const avgS=wt.reduce((s,t)=>s+t.score,0)/wt.length;
    const wr=wt.filter(t=>!['SL','BE'].includes(t.result)).length/wt.length;
    return Math.round((avgS*0.6+wr*10*0.4)*10)/10;
  });

  if(chartForme){chartForme.destroy();chartForme=null;}
  const cf=document.getElementById('cFormeCurve');
  if(!cf)return;

  const avg=data.reduce((a,b)=>a+b,0)/data.length;
  chartForme=new Chart(cf,{type:'line',data:{
    labels,
    datasets:[
      {label:'Forme hebdo',data,borderColor:'#c9a84c',backgroundColor:'rgba(201,168,76,.05)',pointBackgroundColor:data.map(v=>v>=avg+1?'#2ecc71':v<=avg-1?'#c0392b':'#c9a84c'),pointRadius:5,tension:.4,fill:true},
      {label:'Moyenne',data:data.map(()=>avg),borderColor:'rgba(201,168,76,.25)',borderDash:[4,4],pointRadius:0,tension:0}
    ]
  },options:{responsive:true,plugins:{legend:{labels:{color:'#bdb5a6',font:{family:'Space Mono',size:9}}}},scales:{x:{ticks:{color:'#5a5448',font:{family:'Space Mono',size:8}},grid:{color:'rgba(255,255,255,.03)'}},y:{ticks:{color:'#5a5448',font:{family:'Space Mono',size:9}},grid:{color:'rgba(255,255,255,.03)'}}}}});

  // Insight
  const best=labels[data.indexOf(Math.max(...data))];
  const worst=labels[data.indexOf(Math.min(...data))];
  const trend=data.length>=4?(data.slice(-3).reduce((a,b)=>a+b,0)/3>data.slice(-6,-3).reduce((a,b)=>a+b,0)/3?'📈 Ta forme est en hausse ces dernières semaines.':'📉 Ta forme est en baisse. Peut-être un moment pour réduire les positions.'):'' ;
  const ins=document.getElementById('formeInsight');
  if(ins)ins.textContent=`Meilleure semaine : ${best} · Semaine difficile : ${worst}. ${trend}`;
}

// ============================================================

// STATS PAR PÉRIODE
// ============================================================
let currentPeriod='month';
let chartPeriodPL=null;

function switchPeriod(period, btn){
  currentPeriod=period;
  document.querySelectorAll('.period-tab').forEach(b=>b.classList.remove('active'));
  if(btn)btn.classList.add('active');
  renderPeriodStats();
}

function getPeriodTrades(period){
  const now=new Date();
  return trades.filter(t=>{
    const d=new Date(t.date);
    if(period==='week'){
      const startOfWeek=new Date(now);
      startOfWeek.setDate(now.getDate()-now.getDay()+1);
      startOfWeek.setHours(0,0,0,0);
      return d>=startOfWeek;
    }
    if(period==='month'){
      return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();
    }
    if(period==='3months'){
      const ago=new Date(now);ago.setMonth(ago.getMonth()-3);
      return d>=ago;
    }
    return true;
  });
}

function renderPeriodStats(){
  const pt=getPeriodTrades(currentPeriod);
  const kpiEl=document.getElementById('periodKpis');
  const setupEl=document.getElementById('periodSetups');
  if(!kpiEl)return;

  if(!pt.length){
    kpiEl.innerHTML=`<div class="period-kpi" style="grid-column:1/-1"><span style="color:var(--text-dim);font-style:italic">Aucun trade sur cette période.</span></div>`;
    if(setupEl)setupEl.innerHTML='';
    return;
  }

  const wins=pt.filter(t=>!['SL','BE'].includes(t.result));
  const wr=Math.round(wins.length/pt.length*100);
  const totalR=pt.reduce((s,t)=>s+t.gain,0);
  const avgR=Math.round(totalR/pt.length*10)/10;
  const planOk=Math.round(pt.filter(t=>t.plan==='OUI').length/pt.length*100);
  const avgScore=Math.round(pt.map(t=>calcTradeScore(t)).reduce((a,b)=>a+b,0)/pt.length*10)/10;
  const lastCap=pt.filter(t=>t.capital>0).slice(-1)[0]?.capital||0;
  const firstCap=pt.filter(t=>t.capital>0)[0]?.capital||0;
  const capDelta=lastCap&&firstCap?lastCap-firstCap:null;

  const pkv=(val,lbl,color='var(--gold)')=>`<div class="period-kpi"><div class="period-val" style="color:${color}">${val}</div><div class="period-lbl">${lbl}</div></div>`;
  kpiEl.innerHTML=
    pkv(pt.length,'Trades','var(--white)')+
    pkv(wr+'%','Winrate',wr>=50?'var(--green)':'var(--red)')+
    pkv((totalR>=0?'+':'')+totalR.toFixed(1)+'R','Net P/L',totalR>=0?'var(--green)':'var(--red)')+
    pkv(avgR+'R','Moy/trade',avgR>=0?'var(--green)':'var(--red)')+
    pkv(planOk+'%','Plan',planOk>=80?'var(--green)':'var(--gold)')+
    pkv(avgScore+'/10','Score moy','var(--gold)')+
    (capDelta!==null?pkv((capDelta>=0?'+':'')+capDelta.toFixed(0)+'€','Δ Capital',capDelta>=0?'var(--green)':'var(--red)'):'');

  // Period P/L chart
  const byDay={};
  pt.forEach(t=>{byDay[t.date]=(byDay[t.date]||0)+t.gain;});
  const days=Object.keys(byDay).sort();
  let cum=0;const cumData=days.map(d=>{cum+=byDay[d];return Math.round(cum*10)/10;});

  if(chartPeriodPL){chartPeriodPL.destroy();chartPeriodPL=null;}
  const c=document.getElementById('cPeriodPL');
  if(c){
    chartPeriodPL=new Chart(c,{type:'line',data:{
      labels:days,
      datasets:[{label:'P/L cumulé (R)',data:cumData,borderColor:cumData[cumData.length-1]>=0?'#2ecc71':'#c0392b',backgroundColor:cumData[cumData.length-1]>=0?'rgba(46,204,113,.06)':'rgba(192,57,43,.06)',pointRadius:3,tension:.4,fill:true}]
    },options:{responsive:true,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#5a5448',font:{family:'Space Mono',size:8},maxRotation:45},grid:{color:'rgba(255,255,255,.03)'}},y:{ticks:{color:'#5a5448',font:{family:'Space Mono',size:9}},grid:{color:'rgba(255,255,255,.03)'}}}}});
  }

  // Best setups on period
  if(setupEl){
    const setupStats={};
    pt.forEach(t=>{
      if(!setupStats[t.setup])setupStats[t.setup]={n:0,wins:0,r:0};
      setupStats[t.setup].n++;
      if(!['SL','BE'].includes(t.result))setupStats[t.setup].wins++;
      setupStats[t.setup].r+=t.gain;
    });
    const rows=Object.entries(setupStats).sort((a,b)=>b[1].r-a[1].r);
    setupEl.innerHTML=rows.map(([s,d])=>{
      const wr2=Math.round(d.wins/d.n*100);
      return`<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border:1px solid var(--border);margin-bottom:6px;background:var(--panel2)">
        <span style="font-family:'Space Mono',monospace;font-size:11px;padding:2px 8px;border:1px solid var(--gold-dim);color:var(--gold)">${s}</span>
        <span style="font-family:'Space Mono',monospace;font-size:11px;color:var(--text-dim)">${d.n} trades</span>
        <span style="font-family:'Space Mono',monospace;font-size:11px;color:${wr2>=50?'var(--green)':'var(--red)'}">${wr2}% WR</span>
        <span style="font-family:'Space Mono',monospace;font-size:10px;color:${d.r>=0?'var(--green)':'var(--red)'}">${d.r>=0?'+':''}${d.r.toFixed(1)}R</span>
      </div>`;
    }).join('')||'<span style="color:var(--text-dim);font-style:italic">Aucun setup sur cette période.</span>';
  }
}

// ============================================================
// RECORDS PERSONNELS
// ============================================================
function renderRecords(){
  const el=document.getElementById('recordGrid');
  if(!el)return;
  if(!trades.length){el.innerHTML=`<div style="color:var(--text-dim);font-style:italic;padding:40px;text-align:center;grid-column:1/-1">Ajoute des trades pour voir tes records.</div>`;return;}

  const wins=trades.filter(t=>!['SL','BE'].includes(t.result));
  const wr=trades.length?Math.round(wins.length/trades.length*100):0;

  // Best single trade
  const bestTrade=trades.reduce((a,b)=>b.gain>a.gain?b:a,trades[0]);
  const worstTrade=trades.reduce((a,b)=>b.gain<a.gain?b:a,trades[0]);

  // Best month
  const byMonth={};
  trades.forEach(t=>{
    const k=t.date.substring(0,7);
    byMonth[k]=(byMonth[k]||0)+t.gain;
  });
  const bestMonth=Object.entries(byMonth).sort((a,b)=>b[1]-a[1])[0];
  const worstMonth=Object.entries(byMonth).sort((a,b)=>a[1]-b[1])[0];

  // Best streak
  let maxWStreak=0,maxLStreak=0,curW=0,curL=0;
  trades.forEach(t=>{
    if(!['SL','BE'].includes(t.result)){curW++;curL=0;maxWStreak=Math.max(maxWStreak,curW);}
    else if(t.result==='SL'){curL++;curW=0;maxLStreak=Math.max(maxLStreak,curL);}
    else{curW=0;curL=0;}
  });

  // Best RR
  const bestRR=trades.reduce((a,b)=>b.rr>a.rr?b:a,trades[0]);

  // Best score
  const scored=trades.map(t=>({...t,score:calcTradeScore(t)}));
  const bestScore=scored.reduce((a,b)=>b.score>a.score?b:a,scored[0]);

  // Most traded asset
  const assetCount={};
  trades.forEach(t=>{assetCount[t.asset]=(assetCount[t.asset]||0)+1;});
  const favAsset=Object.entries(assetCount).sort((a,b)=>b[1]-a[1])[0];

  const rc=v=>`<div class="record-card">`;
  const records=[
    {medal:'🏅',val:(bestTrade.gain>=0?'+':'')+bestTrade.gain+'R',lbl:'Meilleur Trade',ctx:`${bestTrade.asset} · ${bestTrade.date} · ${bestTrade.setup}`},
    {medal:'💸',val:(worstTrade.gain>=0?'+':'')+worstTrade.gain+'R',lbl:'Pire Trade',ctx:`${worstTrade.asset} · ${worstTrade.date}`,bad:true},
    {medal:'📅',val:bestMonth?(bestMonth[1]>=0?'+':'')+bestMonth[1].toFixed(1)+'R':'—',lbl:'Meilleur Mois',ctx:bestMonth?bestMonth[0]:'—'},
    {medal:'📉',val:worstMonth?(worstMonth[1]>=0?'+':'')+worstMonth[1].toFixed(1)+'R':'—',lbl:'Pire Mois',ctx:worstMonth?worstMonth[0]:'—',bad:true},
    {medal:'🔥',val:maxWStreak+' W',lbl:'Meilleure Série',ctx:`${maxWStreak} victoires consécutives`},
    {medal:'❄️',val:maxLStreak+' SL',lbl:'Pire Série',ctx:`${maxLStreak} SL consécutifs`,bad:true},
    {medal:'🎯',val:bestRR.rr?bestRR.rr+'R':'—',lbl:'Meilleur RR Visé',ctx:bestRR.rr?`${bestRR.asset} · ${bestRR.date}`:'Remplis le champ RR'},
    {medal:'⭐',val:bestScore.score+'/10',lbl:'Meilleur Score Qualité',ctx:`${bestScore.asset} · ${bestScore.date} · ${bestScore.setup}`},
    {medal:'💎',val:favAsset?favAsset[0]:'—',lbl:'Actif Favori',ctx:favAsset?`${favAsset[1]} trades tradés`:'—'},
    {medal:'📊',val:trades.length,lbl:'Total Trades',ctx:`${wins.length} gagnants · ${trades.length-wins.length} perdants/BE`},
  ];

  el.innerHTML=records.map(r=>`<div class="record-card">
    <div class="record-medal">${r.medal}</div>
    <div class="record-val" style="color:${r.bad?'var(--red)':'var(--gold)'}">${r.val}</div>
    <div class="record-lbl">${r.lbl}</div>
    <div class="record-ctx">${r.ctx}</div>
  </div>`).join('');
}

// ============================================================
// PLAN ÉDITABLE

// RECHERCHE DE TRADES
// ============================================================
function runSearch(){
  const q=(document.getElementById('searchQuery')?.value||'').toLowerCase().trim();
  const asset=document.getElementById('searchAsset')?.value||'';
  const setup=document.getElementById('searchSetup')?.value||'';
  const result=document.getElementById('searchResult')?.value||'';
  const session=document.getElementById('searchSession')?.value||'';

  let filtered=[...trades].reverse().filter(t=>{
    if(asset&&t.asset!==asset)return false;
    if(setup&&t.setup!==setup)return false;
    if(session&&t.session!==session)return false;
    if(result==='win'&&['SL','BE'].includes(t.result))return false;
    if(result==='SL'&&t.result!=='SL')return false;
    if(result==='BE'&&t.result!=='BE')return false;
    if(q){
      const blob=[t.date,t.asset,t.setup,t.session,t.dir,t.result,t.plan,
        ...(t.errors||[]),(t.comments?.pre||''),(t.comments?.post||''),(t.comments?.lessons||'')
      ].join(' ').toLowerCase();
      if(!blob.includes(q))return false;
    }
    return true;
  });

  const cnt=document.getElementById('searchCount');
  if(cnt)cnt.textContent=`${filtered.length} trade${filtered.length!==1?'s':''} trouvé${filtered.length!==1?'s':''}`;

  const el=document.getElementById('searchResults');
  if(!el)return;
  if(!filtered.length){el.innerHTML=`<div class="empty-st"><div class="empty-icon">🔍</div>Aucun trade trouvé.</div>`;return;}

  const rc=r=>r==='SL'?'var(--red)':r==='BE'?'var(--text-dim)':'var(--green)';
  const hi=(str,q)=>{
    if(!q)return str;
    const re=new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi');
    return String(str).replace(re,'<mark class="search-highlight">$1</mark>');
  };

  el.innerHTML=filtered.map(t=>{
    const score=calcTradeScore(t);
    const sCls=scoreClass(score);
    return`<div style="background:var(--panel);border:1px solid var(--border);padding:16px 18px;margin-bottom:8px;display:flex;align-items:center;gap:16px;flex-wrap:wrap;cursor:pointer;transition:border-color .2s" onclick="openModal(${t.id})" onmouseover="this.style.borderColor='var(--gold-dim)'" onmouseout="this.style.borderColor='var(--border)'">
      <div class="trade-score-badge ${sCls}">${score}</div>
      <span class="mono" style="font-size:10px;color:var(--text-dim);min-width:80px">${hi(t.date,q)}</span>
      <span class="mono" style="font-size:10px;color:var(--gold);min-width:60px">${hi(t.asset,q)}</span>
      <span style="font-family:'Space Mono',monospace;font-size:11px;padding:2px 7px;border:1px solid var(--gold-dim);color:var(--gold)">${hi(t.setup,q)}</span>
      <span class="mono" style="font-size:11px;color:var(--text-dim)">${hi(t.session,q)}</span>
      <span style="color:${t.dir==='LONG'?'var(--green)':'var(--red)'};font-family:'Space Mono',monospace;font-size:11px">${t.dir}</span>
      <span style="color:${rc(t.result)};font-family:'Space Mono',monospace;font-size:11px">${hi(t.result,q)}</span>
      <span class="mono" style="font-size:10px;color:${t.gain>=0?'var(--green)':'var(--red)'}">${t.gain>=0?'+':''}${t.gain}R</span>
      <span style="font-size:11px;color:${t.plan==='OUI'?'var(--green)':'var(--red)'}">${t.plan==='OUI'?'✅ Plan':'❌ Plan'}</span>
      ${t.comments?.lessons?`<span style="font-size:11px;color:var(--text-dim);font-style:italic;flex:1;min-width:120px">"${hi(t.comments.lessons.substring(0,60),q)}..."</span>`:''}
      <span style="margin-left:auto;font-family:'Space Mono',monospace;font-size:10px;color:var(--gold-dim)">VOIR →</span>
    </div>`;
  }).join('');
}

// ============================================================
// HEATMAP

// HEATMAP
// ============================================================
let chartHeatmap=null;
function renderHeatmap(){
  const el=document.getElementById('heatmapWrap');
  const insEl=document.getElementById('heatmapInsight');
  if(!el)return;
  if(!trades.length){el.innerHTML=`<div class="empty-st"><div class="empty-icon">🕐</div>Ajoute des trades pour voir la heatmap.</div>`;return;}

  // Map: day(0-6) x hour(0-23) → {gains, count}
  const grid={};
  const days=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
  for(let d=0;d<7;d++)for(let h=0;h<24;h++)grid[`${d}_${h}`]={r:0,n:0};

  trades.forEach(t=>{
    const d=new Date(t.date);
    const dow=(d.getDay()+6)%7; // 0=Mon
    // We don't store exact time so use session as proxy
    const sessionHours={
      'Asian.KZ':[2,3,4,5,6,7,8,9],
      'LDN.KZ':[9,10,11,12],
      'NY.AM':[14,15,16,17,18],
      'NY.PM':[19,20,21,22]
    };
    const hours=sessionHours[t.session]||[12];
    const h=hours[Math.floor(hours.length/2)];
    const k=`${dow}_${h}`;
    grid[k].r+=t.gain;
    grid[k].n++;
  });

  // Find max abs value for color scaling
  const vals=Object.values(grid).map(v=>Math.abs(v.r));
  const maxVal=Math.max(...vals,0.1);

  let html=`<div class="heatmap-grid" style="overflow-x:auto">`;
  // Header row: hours
  html+=`<div class="heatmap-label"></div>`;
  for(let h=0;h<24;h++)html+=`<div style="font-family:'Space Mono',monospace;font-size:8px;color:var(--text-dim);text-align:center;padding-bottom:4px">${String(h).padStart(2,'0')}</div>`;
  // Day rows
  days.forEach((day,d)=>{
    html+=`<div class="heatmap-label">${day}</div>`;
    for(let h=0;h<24;h++){
      const v=grid[`${d}_${h}`];
      let bg='rgba(255,255,255,.03)';
      let title='Aucun trade';
      if(v.n>0){
        const ratio=v.r/maxVal;
        if(ratio>0)bg=`rgba(46,204,113,${Math.min(.85,ratio*.7+.15)})`;
        else if(ratio<0)bg=`rgba(192,57,43,${Math.min(.85,Math.abs(ratio)*.7+.15)})`;
        else bg='rgba(200,200,200,.15)';
        title=`${v.n} trade${v.n>1?'s':''} · ${v.r>=0?'+':''}${v.r.toFixed(1)}R`;
      }
      html+=`<div class="heatmap-cell" style="background:${bg}" title="${title}"></div>`;
    }
  });
  html+='</div>';
  el.innerHTML=html;

  // Insight
  if(insEl){
    const bestSlot=Object.entries(grid).filter(([k,v])=>v.n>0).sort((a,b)=>b[1].r-a[1].r)[0];
    const worstSlot=Object.entries(grid).filter(([k,v])=>v.n>0).sort((a,b)=>a[1].r-b[1].r)[0];
    if(bestSlot&&worstSlot){
      const [bd,bh]=bestSlot[0].split('_').map(Number);
      const [wd,wh]=worstSlot[0].split('_').map(Number);
      insEl.innerHTML=`<span style="color:var(--green)">🟢 Meilleur créneau : ${days[bd]} ${String(bh).padStart(2,'0')}h — ${bestSlot[1].r>=0?'+':''}${bestSlot[1].r.toFixed(1)}R</span><span style="margin:0 16px;color:var(--border2)">|</span><span style="color:var(--red)">🔴 Créneau à éviter : ${days[wd]} ${String(wh).padStart(2,'0')}h — ${worstSlot[1].r.toFixed(1)}R</span>`;
    }
  }
}

// ============================================================
// SIMULATEUR DE CROISSANCE

// SIMULATEUR DE CROISSANCE
// ============================================================
let chartSim=null;
function runSimulator(){
  const cap=parseFloat(document.getElementById('simCapital')?.value)||5000;
  const wr=parseFloat(document.getElementById('simWR')?.value)/100||0.6;
  const rr=parseFloat(document.getElementById('simRR')?.value)||2;
  const riskPct=parseFloat(document.getElementById('simRisk')?.value)/100||0.01;
  const tpm=parseInt(document.getElementById('simTPM')?.value)||20;
  const months=parseInt(document.getElementById('simMonths')?.value)||12;

  // Monte Carlo light: run 3 scenarios
  const scenarios={pessimiste:{wr:wr*0.85,color:'rgba(192,57,43,.7)'},réaliste:{wr,color:'rgba(201,168,76,.8)'},optimiste:{wr:Math.min(wr*1.15,.95),color:'rgba(46,204,113,.7)'}};
  const labels=['Départ',...Array.from({length:months},(_,i)=>`M${i+1}`)];
  const datasets=[];
  let finalCaps={};

  Object.entries(scenarios).forEach(([name,sc])=>{
    let c=cap;
    const data=[c];
    for(let m=0;m<months;m++){
      for(let t=0;t<tpm;t++){
        const win=Math.random()<sc.wr;
        if(win)c+=c*riskPct*rr;
        else c-=c*riskPct;
        c=Math.max(0,c);
      }
      data.push(Math.round(c));
    }
    finalCaps[name]=Math.round(c);
    datasets.push({label:name.charAt(0).toUpperCase()+name.slice(1),data,borderColor:sc.color,backgroundColor:'transparent',pointRadius:3,tension:.4});
  });

  const kpiEl=document.getElementById('simKpis');
  if(kpiEl){
    kpiEl.innerHTML=Object.entries(finalCaps).map(([name,fc])=>{
      const delta=fc-cap;const pct=Math.round(delta/cap*100);
      return`<div class="sim-kpi"><div class="sim-kpi-val" style="color:${delta>=0?'var(--green)':'var(--red)'};font-size:18px">${fc.toLocaleString('fr-FR')}€</div><div class="sim-kpi-lbl">${name}</div><div style="font-family:'Space Mono',monospace;font-size:10px;color:${delta>=0?'var(--green)':'var(--red)'};margin-top:3px">${delta>=0?'+':''}${pct}%</div></div>`;
    }).join('');
  }

  if(chartSim){chartSim.destroy();chartSim=null;}
  const c=document.getElementById('cSimulator');
  if(c)chartSim=new Chart(c,{type:'line',data:{labels,datasets},options:{responsive:true,plugins:{legend:{labels:{color:'#bdb5a6',font:{family:'Space Mono',size:9}}}},scales:{x:{ticks:{color:'#5a5448',font:{family:'Space Mono',size:8},maxTicksLimit:13},grid:{color:'rgba(255,255,255,.03)'}},y:{ticks:{color:'#5a5448',font:{family:'Space Mono',size:9},callback:v=>v.toLocaleString('fr-FR')+'€'},grid:{color:'rgba(255,255,255,.03)'}}}}});

  const ins=document.getElementById('simInsight');
  if(ins){
    const expectancy=(wr*rr-(1-wr))*riskPct*100;
    ins.style.display='block';
    ins.textContent=`Expectancy par trade : ${expectancy>=0?'+':''}${expectancy.toFixed(2)}% du capital. ${expectancy>0?'Ton edge est positif — le temple travaille pour toi avec le temps.':'Attention : expectancy négative. Améliore ton WR ou ton RR avant de scaler.'}`;
  }
}

// ============================================================
// BADGES & ACHIEVEMENTS

// BADGES & ACHIEVEMENTS
// ============================================================
const BADGES=[
  {id:'first_trade',icon:'🎌',name:'Premier Pas',desc:'Enregistre ton premier trade',check:t=>t.length>=1},
  {id:'ten_trades',icon:'⚔️',name:'Apprenti',desc:'10 trades enregistrés',check:t=>t.length>=10,target:10,progress:t=>t.length},
  {id:'fifty_trades',icon:'🔱',name:'Guerrier',desc:'50 trades enregistrés',check:t=>t.length>=50,target:50,progress:t=>t.length},
  {id:'hundred_trades',icon:'🏯',name:'Maître',desc:'100 trades enregistrés',check:t=>t.length>=100,target:100,progress:t=>t.length},
  {id:'first_win',icon:'✅',name:'Première Victoire',desc:'Remporte ton premier trade',check:t=>t.some(x=>!['SL','BE'].includes(x.result))},
  {id:'streak_5',icon:'🔥',name:'En Feu',desc:'5 wins consécutifs',check:t=>{let max=0,cur=0;t.forEach(x=>{if(!['SL','BE'].includes(x.result)){cur++;max=Math.max(max,cur);}else cur=0;});return max>=5;},target:5},
  {id:'streak_10',icon:'💥',name:'Inarrêtable',desc:'10 wins consécutifs',check:t=>{let max=0,cur=0;t.forEach(x=>{if(!['SL','BE'].includes(x.result)){cur++;max=Math.max(max,cur);}else cur=0;});return max>=10;},target:10},
  {id:'winrate_60',icon:'🎯',name:'Sniper',desc:'60% winrate sur 20+ trades',check:t=>t.length>=20&&t.filter(x=>!['SL','BE'].includes(x.result)).length/t.length>=0.6},
  {id:'winrate_70',icon:'🏹',name:'Précision Chirurgicale',desc:'70% winrate sur 30+ trades',check:t=>t.length>=30&&t.filter(x=>!['SL','BE'].includes(x.result)).length/t.length>=0.7},
  {id:'plan_10',icon:'📋',name:'Discipliné',desc:'10 trades avec plan respecté',check:t=>t.filter(x=>x.plan==='OUI').length>=10,target:10,progress:t=>t.filter(x=>x.plan==='OUI').length},
  {id:'plan_50',icon:'🧘',name:'Zen',desc:'50 trades avec plan respecté',check:t=>t.filter(x=>x.plan==='OUI').length>=50,target:50,progress:t=>t.filter(x=>x.plan==='OUI').length},
  {id:'score_9',icon:'⭐',name:'Trade Parfait',desc:'Score qualité de 9/10 ou plus',check:t=>t.some(x=>calcTradeScore(x)>=9)},
  {id:'no_errors',icon:'🌸',name:'Sans Faute',desc:'5 trades consécutifs sans erreur',check:t=>{let cur=0,max=0;[...t].forEach(x=>{if(!(x.errors&&x.errors.length)){cur++;max=Math.max(max,cur);}else cur=0;});return max>=5;},target:5},
  {id:'aplus_plus',icon:'💎',name:'A++ Seulement',desc:'10 setups A++ enregistrés',check:t=>t.filter(x=>x.setup==='A++').length>=10,target:10,progress:t=>t.filter(x=>x.setup==='A++').length},
  {id:'positive_month',icon:'📈',name:'Mois Vert',desc:'Terminer un mois en profit',check:t=>{const m={};t.forEach(x=>{const k=x.date.substring(0,7);m[k]=(m[k]||0)+x.gain;});return Object.values(m).some(v=>v>0);}},
  {id:'big_win',icon:'🏆',name:'Grande Chasse',desc:'Un trade à +5R ou plus',check:t=>t.some(x=>x.gain>=5)},
  {id:'both_assets',icon:'🌍',name:'Polyvalent',desc:'Trades sur BTC et XAU',check:t=>t.some(x=>x.asset==='BTC/USD')&&t.some(x=>x.asset==='XAU/USD')},
  {id:'sanctuaire',icon:'⛩️',name:'Le Moine',desc:'Visite le Sanctuaire (clique!)',check:()=>!!localStorage.getItem('ttt_sanc_visited')},
];

const unlockedBefore=new Set(JSON.parse(localStorage.getItem('ttt_badges')||'[]'));

function renderBadges(){
  const el=document.getElementById('badgeGrid');
  if(!el)return;
  const unlocked=new Set();
  const newOnes=new Set();

  BADGES.forEach(b=>{
    if(b.check(trades)){
      unlocked.add(b.id);
      if(!unlockedBefore.has(b.id))newOnes.add(b.id);
    }
  });
  localStorage.setItem('ttt_badges',JSON.stringify([...unlocked]));

  el.innerHTML=BADGES.map(b=>{
    const isUnlocked=unlocked.has(b.id);
    const isNew=newOnes.has(b.id);
    const prog=b.progress?Math.min(100,Math.round(b.progress(trades)/(b.target||1)*100)):isUnlocked?100:0;
    return`<div class="badge-card ${isUnlocked?'unlocked':'locked'}">
      ${isNew?'<div class="badge-new">NOUVEAU !</div>':''}
      <div class="badge-icon">${b.icon}</div>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
      <div class="badge-progress"><div class="badge-progress-fill" style="width:${prog}%"></div></div>
      ${b.target?`<div style="font-family:'Space Mono',monospace;font-size:9px;color:var(--text-dim);margin-top:4px">${b.progress?b.progress(trades):isUnlocked?b.target:0} / ${b.target}</div>`:''}
    </div>`;
  }).join('');
}

// Mark sanctuaire visit
if(document.querySelector('.nav-link[onclick="gotoPage(\'sanctuaire\')"]')){
  document.querySelector('.nav-link[onclick="gotoPage(\'sanctuaire\')"]').addEventListener('click',()=>{
    localStorage.setItem('ttt_sanc_visited','1');
  });
}

// ============================================================
// SPLASH SCREEN

// ============================================================
// COURBE D'ÉQUITÉ
// ============================================================
let chartEquity = null
function renderEquityCurve() {
  const ctx = document.getElementById('cEquityCurve')
  if (!ctx || !trades.length) return
  if (chartEquity) { chartEquity.destroy(); chartEquity = null }

  // Build cumulative R curve
  const sorted = [...trades].sort((a,b) => new Date(a.date) - new Date(b.date))
  let cumR = 0
  const labels = []
  const data = []
  const colors = []

  sorted.forEach((t, i) => {
    cumR += (t.gain || 0)
    cumR = Math.round(cumR * 100) / 100
    labels.push(`#${i+1} ${t.date}`)
    data.push(cumR)
    colors.push(cumR >= 0 ? 'rgba(46,204,113,0.8)' : 'rgba(231,76,60,0.8)')
  })

  // Max drawdown
  let peak = 0, maxDD = 0
  data.forEach(v => { if (v > peak) peak = v; const dd = peak - v; if (dd > maxDD) maxDD = dd })

  // Best streak
  let streak = 0, maxStreak = 0, cur = 0
  sorted.forEach(t => { if (!['SL','BE'].includes(t.result)) { cur++; maxStreak = Math.max(maxStreak, cur) } else cur = 0 })

  const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 300)
  gradient.addColorStop(0, 'rgba(201,168,76,0.3)')
  gradient.addColorStop(1, 'rgba(201,168,76,0.01)')

  chartEquity = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Cumul R',
        data,
        borderColor: data[data.length-1] >= 0 ? '#2ecc71' : '#e74c3c',
        backgroundColor: gradient,
        borderWidth: 2,
        pointRadius: data.length > 30 ? 0 : 4,
        pointHoverRadius: 6,
        pointBackgroundColor: colors,
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => {
              const v = ctx.parsed.y
              return ` ${v >= 0 ? '+' : ''}${v}R`
            }
          }
        }
      },
      scales: {
        x: { display: false },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#706858', font: { family: 'Space Mono', size: 10 }, callback: v => v+'R' }
        }
      }
    }
  })

  // Insight
  const ins = document.getElementById('equityInsight')
  if (ins) {
    const final = data[data.length - 1]
    const wins = sorted.filter(t => !['SL','BE'].includes(t.result)).length
    const wr = Math.round(wins / sorted.length * 100)
    ins.innerHTML = `
      <span style="color:var(--gold);font-family:'Space Mono',monospace;font-size:10px;letter-spacing:2px">BILAN · </span>
      P/L total : <strong style="color:${final>=0?'var(--green)':'var(--red)'}">${final>=0?'+':''}${final}R</strong> ·
      Max drawdown : <strong style="color:var(--red)">-${maxDD.toFixed(1)}R</strong> ·
      Meilleure série : <strong style="color:var(--green)">${maxStreak} W 🔥</strong> ·
      WR global : <strong style="color:${wr>=50?'var(--green)':'var(--red)'}">${wr}%</strong>
    `
  }
}

// ============================================================
// SCORE DE FORME RÉCENT (10 derniers trades)
// ============================================================
let chartFormeRecent = null
function renderFormeRecent() {
  const ctx = document.getElementById('cFormeRecent')
  const wrap = document.getElementById('formeRecentWrap')
  if (!ctx || !trades.length) return
  if (chartFormeRecent) { chartFormeRecent.destroy(); chartFormeRecent = null }

  const sorted = [...trades].sort((a,b) => new Date(a.date) - new Date(b.date))
  const last10 = sorted.slice(-10)
  const scored = last10.map(t => ({ ...t, score: calcTradeScore(t) }))

  const avgScore = Math.round(scored.reduce((s,t) => s+t.score, 0) / scored.length * 10) / 10
  const wins = scored.filter(t => !['SL','BE'].includes(t.result)).length
  const wr = Math.round(wins / scored.length * 100)
  const totalR = scored.reduce((s,t) => s + (t.gain||0), 0)

  // Forme level
  let formeLevel, formeColor, formeEmoji
  if (avgScore >= 8) { formeLevel = 'EXCELLENTE'; formeColor = 'var(--green)'; formeEmoji = '🔥' }
  else if (avgScore >= 6.5) { formeLevel = 'BONNE'; formeColor = 'var(--gold)'; formeEmoji = '⚡' }
  else if (avgScore >= 5) { formeLevel = 'MOYENNE'; formeColor = 'var(--orange, #e67e22)'; formeEmoji = '😐' }
  else { formeLevel = 'EN DIFFICULTÉ'; formeColor = 'var(--red)'; formeEmoji = '⚠️' }

  // Render KPI cards
  if (wrap) wrap.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      <div class="card" style="text-align:center;padding:20px 12px">
        <div style="font-size:32px;margin-bottom:6px">${formeEmoji}</div>
        <div style="font-family:'Cinzel',serif;font-size:18px;color:${formeColor};margin-bottom:4px">${formeLevel}</div>
        <div class="mono" style="font-size:9px;color:var(--text-dim);letter-spacing:2px">FORME ACTUELLE</div>
      </div>
      <div class="card" style="text-align:center;padding:20px 12px">
        <div style="font-family:'Cinzel',serif;font-size:36px;color:var(--gold);margin-bottom:4px">${avgScore}/10</div>
        <div class="mono" style="font-size:9px;color:var(--text-dim);letter-spacing:2px">SCORE MOYEN</div>
      </div>
      <div class="card" style="text-align:center;padding:20px 12px">
        <div style="font-family:'Cinzel',serif;font-size:36px;color:${wr>=50?'var(--green)':'var(--red)'};margin-bottom:4px">${wr}%</div>
        <div class="mono" style="font-size:9px;color:var(--text-dim);letter-spacing:2px">WINRATE</div>
      </div>
      <div class="card" style="text-align:center;padding:20px 12px">
        <div style="font-family:'Cinzel',serif;font-size:36px;color:${totalR>=0?'var(--green)':'var(--red)'};margin-bottom:4px">${totalR>=0?'+':''}${totalR.toFixed(1)}R</div>
        <div class="mono" style="font-size:9px;color:var(--text-dim);letter-spacing:2px">NET P/L</div>
      </div>
    </div>
  `

  // Chart — score per trade
  chartFormeRecent = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: scored.map((t,i) => `#${sorted.length - 10 + i + 1}`),
      datasets: [{
        label: 'Score',
        data: scored.map(t => t.score),
        backgroundColor: scored.map(t => {
          if (t.result === 'SL') return 'rgba(192,57,43,0.8)'
          if (t.result === 'BE') return 'rgba(74,64,53,0.8)'
          return 'rgba(201,168,76,0.8)'
        }),
        borderColor: scored.map(t => {
          if (t.result === 'SL') return '#c0392b'
          if (t.result === 'BE') return '#4a4035'
          return '#c9a84c'
        }),
        borderWidth: 1,
        borderRadius: 3
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#706858', font: { family: 'Space Mono', size: 10 } }, grid: { display: false } },
        y: {
          min: 0, max: 10,
          ticks: { color: '#706858', font: { family: 'Space Mono', size: 10 }, stepSize: 2 },
          grid: { color: 'rgba(255,255,255,0.04)' }
        }
      }
    }
  })
}

// ============================================================
// STATS PAR JOUR DE LA SEMAINE
// ============================================================
let chartDayStats = null
function renderDayStats() {
  const ctx = document.getElementById('cDayStats')
  const grid = document.getElementById('dayStatsGrid')
  if (!ctx || !trades.length) return
  if (chartDayStats) { chartDayStats.destroy(); chartDayStats = null }

  const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven']
  const dayData = DAYS.map((d, i) => {
    const dayTrades = trades.filter(t => {
      const day = new Date(t.date).getDay()
      return day === i + 1 // 1=Mon, 5=Fri
    })
    const wins = dayTrades.filter(t => !['SL','BE'].includes(t.result)).length
    const wr = dayTrades.length ? Math.round(wins / dayTrades.length * 100) : 0
    const pl = dayTrades.reduce((s,t) => s + (t.gain||0), 0)
    return { label: d, count: dayTrades.length, wr, pl: Math.round(pl*100)/100 }
  })

  // Best day
  const best = dayData.reduce((b, d) => d.count > 0 && d.wr > b.wr ? d : b, { wr: -1 })

  // Cards
  if (grid) grid.innerHTML = dayData.map(d => `
    <div class="card" style="text-align:center;padding:18px 10px;${d.label === best.label && d.count > 0 ? 'border-color:var(--gold)' : ''}">
      <div style="font-family:'Cinzel',serif;font-size:14px;color:var(--gold);margin-bottom:8px;letter-spacing:2px">${d.label}</div>
      <div style="font-family:'Cinzel',serif;font-size:28px;color:${d.wr>=50?'var(--green)':'var(--red)'};margin-bottom:2px">${d.count > 0 ? d.wr+'%' : '—'}</div>
      <div class="mono" style="font-size:9px;color:var(--text-dim);letter-spacing:1px">WR · ${d.count} trades</div>
      <div style="margin-top:6px;font-size:13px;color:${d.pl>=0?'var(--green)':'var(--red)'}">${d.count > 0 ? (d.pl>=0?'+':'')+d.pl+'R' : ''}</div>
      ${d.label === best.label && d.count > 0 ? '<div style="margin-top:6px;font-size:10px;color:var(--gold)">🏆 Meilleur jour</div>' : ''}
    </div>
  `).join('')

  chartDayStats = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: dayData.map(d => d.label),
      datasets: [
        {
          label: 'WR %',
          data: dayData.map(d => d.count > 0 ? d.wr : 0),
          backgroundColor: dayData.map(d => d.wr >= 50 ? 'rgba(46,204,113,0.6)' : 'rgba(231,76,60,0.5)'),
          borderColor: dayData.map(d => d.wr >= 50 ? '#2ecc71' : '#e74c3c'),
          borderWidth: 1, borderRadius: 3, yAxisID: 'y'
        },
        {
          label: 'P/L R',
          data: dayData.map(d => d.pl),
          type: 'line',
          borderColor: 'rgba(201,168,76,0.8)',
          backgroundColor: 'transparent',
          borderWidth: 2, pointRadius: 4,
          pointBackgroundColor: '#c9a84c',
          tension: 0.3, yAxisID: 'y2'
        }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#706858', font: { family: 'Space Mono', size: 9 } } } },
      scales: {
        x: { ticks: { color: '#706858', font: { family: 'Space Mono', size: 10 } }, grid: { display: false } },
        y: { position: 'left', min: 0, max: 100, ticks: { color: '#706858', font: { family: 'Space Mono', size: 9 }, callback: v => v+'%' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y2: { position: 'right', ticks: { color: '#706858', font: { family: 'Space Mono', size: 9 }, callback: v => v+'R' }, grid: { display: false } }
      }
    }
  })
}

// ============================================================
// STATS PAR SESSION
// ============================================================
let chartSessionStats = null
function renderSessionStats() {
  const ctx = document.getElementById('cSessionStats')
  const grid = document.getElementById('sessionStatsGrid')
  if (!ctx || !trades.length) return
  if (chartSessionStats) { chartSessionStats.destroy(); chartSessionStats = null }

  const SESSIONS = ['Asian.KZ', 'LDN.KZ', 'NY.AM', 'NY.PM']
  const EMOJIS = { 'Asian.KZ': '🌏', 'LDN.KZ': '🇬🇧', 'NY.AM': '🗽', 'NY.PM': '🌆' }

  const sessData = SESSIONS.map(sess => {
    const st = trades.filter(t => t.session === sess)
    const wins = st.filter(t => !['SL','BE'].includes(t.result)).length
    const wr = st.length ? Math.round(wins / st.length * 100) : 0
    const pl = st.reduce((s,t) => s + (t.gain||0), 0)
    const avgScore = st.length ? Math.round(st.reduce((s,t) => s + calcTradeScore(t), 0) / st.length * 10) / 10 : 0
    return { label: sess, emoji: EMOJIS[sess], count: st.length, wr, pl: Math.round(pl*100)/100, avgScore }
  })

  const best = sessData.reduce((b, s) => s.count > 0 && s.wr > b.wr ? s : b, { wr: -1 })

  if (grid) grid.innerHTML = sessData.map(s => `
    <div class="card" style="padding:18px 20px;${s.label === best.label && s.count > 0 ? 'border-color:var(--gold)' : ''}">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <div style="font-family:'Cinzel',serif;font-size:13px;color:var(--gold);letter-spacing:2px">${s.emoji} ${s.label}</div>
        ${s.label === best.label && s.count > 0 ? '<div style="font-size:10px;color:var(--gold)">🏆 Meilleure</div>' : ''}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;text-align:center">
        <div><div style="font-family:'Cinzel',serif;font-size:22px;color:${s.wr>=50?'var(--green)':'var(--red)'}">${s.count>0?s.wr+'%':'—'}</div><div class="mono" style="font-size:8px;color:var(--text-dim)">WR</div></div>
        <div><div style="font-family:'Cinzel',serif;font-size:22px;color:${s.pl>=0?'var(--green)':'var(--red)'}">${s.count>0?(s.pl>=0?'+':'')+s.pl+'R':'—'}</div><div class="mono" style="font-size:8px;color:var(--text-dim)">P/L</div></div>
        <div><div style="font-family:'Cinzel',serif;font-size:22px;color:var(--gold)">${s.count>0?s.avgScore+'/10':'—'}</div><div class="mono" style="font-size:8px;color:var(--text-dim)">SCORE</div></div>
        <div><div style="font-family:'Cinzel',serif;font-size:22px;color:var(--text-dim)">${s.count}</div><div class="mono" style="font-size:8px;color:var(--text-dim)">TRADES</div></div>
      </div>
    </div>
  `).join('')

  chartSessionStats = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sessData.map(s => s.emoji + ' ' + s.label.split('.')[0]),
      datasets: [
        {
          label: 'WR %',
          data: sessData.map(s => s.count > 0 ? s.wr : 0),
          backgroundColor: sessData.map(s => s.wr >= 50 ? 'rgba(46,204,113,0.6)' : 'rgba(231,76,60,0.5)'),
          borderColor: sessData.map(s => s.wr >= 50 ? '#2ecc71' : '#e74c3c'),
          borderWidth: 1, borderRadius: 3, yAxisID: 'y'
        },
        {
          label: 'Score moy.',
          data: sessData.map(s => s.avgScore),
          type: 'line',
          borderColor: 'rgba(201,168,76,0.8)',
          backgroundColor: 'transparent',
          borderWidth: 2, pointRadius: 5,
          pointBackgroundColor: '#c9a84c',
          tension: 0.2, yAxisID: 'y2'
        }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#706858', font: { family: 'Space Mono', size: 9 } } } },
      scales: {
        x: { ticks: { color: '#706858', font: { family: 'Space Mono', size: 10 } }, grid: { display: false } },
        y: { position: 'left', min: 0, max: 100, ticks: { color: '#706858', font: { family: 'Space Mono', size: 9 }, callback: v => v+'%' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y2: { position: 'right', min: 0, max: 10, ticks: { color: '#706858', font: { family: 'Space Mono', size: 9 }, callback: v => v+'/10' }, grid: { display: false } }
      }
    }
  })
}
