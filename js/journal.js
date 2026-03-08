// JOURNAL — ADD
// ============================================================
let selectedErrors=[];
function toggleErr(el,val){
  if(el.classList.contains('selected')){el.classList.remove('selected');selectedErrors=selectedErrors.filter(e=>e!==val);}
  else{el.classList.add('selected');selectedErrors.push(val);}
}
function resetErrs(){document.querySelectorAll('.err-chip').forEach(c=>c.classList.remove('selected'));selectedErrors=[];}

async function addTrade(){
  const date=document.getElementById('fDate').value;
  const gain=parseFloat(document.getElementById('fGain').value);
  if(!date){alert('Remplis la date.');return;}
  const localId=Date.now(); // only for local/demo use
  const t={
    id:localId,date,
    account_id: (typeof getActiveAccount === 'function' && getActiveAccount()) ? getActiveAccount().id : null,
    asset:document.getElementById('fAsset').value,
    session:document.getElementById('fSession').value,
    setup:document.getElementById('fSetup').value,
    poi1:document.getElementById('fPoi1').value,
    poi2:document.getElementById('fPoi2').value,
    dir:document.getElementById('fDir').value,
    result:document.getElementById('fResult').value,
    risk:parseFloat(document.getElementById('fRisk').value)||1,
    gain:isNaN(gain)?0:gain,
    rr:parseFloat(document.getElementById('fRR').value)||0,
    capital:parseFloat(document.getElementById('fCapital').value)||0,
    plan:document.querySelector('input[name="fPlan"]:checked')?.value||'OUI',
    errors:[...selectedErrors],
    screens:{htf:null,mtf:null,ltf:null},
    comments:{entry:'',management:'',emotions:'',lessons:''}
  };

  // Save to Supabase if logged in, otherwise localStorage
  if(typeof dbAddTrade==='function' && typeof currentUser!=='undefined' && currentUser){
    const {id:_localId, ...tForDb} = t;
    const saved = await dbAddTrade(tForDb);
    if(saved){
      t.id = saved.id; // use Supabase UUID
      if(typeof showToast==='function') showToast('✅ Trade sauvegardé dans ton compte');
    } else { return; } // error already shown by dbAddTrade
  } else {
    // Not logged in → save to localStorage
    trades.push(t);
    trades.sort((a,b)=>new Date(a.date)-new Date(b.date));
    localStorage.setItem('ttt_trades_v3', JSON.stringify(trades));
  }

  // Always reload from Supabase after add if logged in
  if(typeof loadUserTrades==='function' && typeof currentUser!=='undefined' && currentUser){
    await loadUserTrades();
  } else {
    renderAll(); renderHomeKPIs(); updateDataInfo();
  }

  resetErrs();
  ['fGain','fRR','fCapital'].forEach(id=>document.getElementById(id).value='');
  document.querySelector('input[name="fPlan"][value="OUI"]').checked=true;
  document.getElementById('fDate').value=new Date().toISOString().split('T')[0];
}

async function deleteTrade(id){
  if(!confirm('Supprimer ce trade ?'))return;
  if(typeof dbDeleteTrade==='function' && typeof currentUser!=='undefined' && currentUser){
    await dbDeleteTrade(id);
    await loadUserTrades();
    if(typeof showToast==='function') showToast('🗑️ Trade supprimé');
  } else {
    trades=trades.filter(t=>String(t.id)!==String(id));
    try { localStorage.setItem('ttt_trades_v3', JSON.stringify(trades)); } catch(e) {}
    renderAll(); renderHomeKPIs(); updateDataInfo();
  }
}

// ============================================================
// JOURNAL — KPIs
// ============================================================
function renderKPIs(){
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  if(!trades.length){['kWR','kTrades','kGain','kStreak','kPlan','kZone'].forEach(id=>document.getElementById(id).textContent='—');return;}
  const wins=trades.filter(t=>!['SL','BE'].includes(t.result));
  const wr=Math.round(wins.length/trades.length*100);
  const totalR=trades.reduce((s,t)=>s+t.gain,0);
  const planOk=Math.round(trades.filter(t=>t.plan==='OUI').length/trades.length*100);
  const lastCap=trades.filter(t=>t.capital>0).slice(-1)[0]?.capital||0;
  const zone=lastCap?getZone(lastCap):null;
  let streak=0,sType='';
  for(let i=trades.length-1;i>=0;i--){const w=trades[i].result!=='SL';if(i===trades.length-1){sType=w?'W':'L';streak=1;}else if((w&&sType==='W')||(!w&&sType==='L'))streak++;else break;}
  const el=(id,v,c)=>{const e=document.getElementById(id);if(e){e.textContent=v;if(c)e.style.color=c;}};
  el('kWR',wr+'%',wr>=50?'var(--green)':'var(--red)');
  el('kTrades',trades.length,'');
  el('kGain',(totalR>=0?'+':'')+totalR.toFixed(1)+'R',totalR>=0?'var(--green)':'var(--red)');
  el('kStreak',streak+(sType==='W'?' W 🔥':' L ❄️'),'');
  el('kPlan',planOk+'%',planOk>=80?'var(--green)':'var(--orange)');
  if(zone)document.getElementById('kZone').innerHTML=`<span class="zbadge ${zone.c}">${zone.l}</span>`;
  else document.getElementById('kZone').textContent='—';
}

function renderHomeKPIs(){
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  if(!trades.length){['hkWR','hkTrades','hkPL','hkStreak','hkCapital','hkZone'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent='—';});return;}
  const wins=trades.filter(t=>!['SL','BE'].includes(t.result));
  const wr=Math.round(wins.length/trades.length*100);
  const totalR=trades.reduce((s,t)=>s+t.gain,0);
  const lastCap=trades.filter(t=>t.capital>0).slice(-1)[0]?.capital||0;
  const zone=lastCap?getZone(lastCap):null;
  let streak=0,sType='';
  for(let i=trades.length-1;i>=0;i--){const w=trades[i].result!=='SL';if(i===trades.length-1){sType=w?'W':'L';streak=1;}else if((w&&sType==='W')||(!w&&sType==='L'))streak++;else break;}
  const s=(id,v,c)=>{const e=document.getElementById(id);if(e){e.textContent=v;if(c)e.style.color=c;}};
  s('hkWR',wr+'%',wr>=50?'var(--green)':'var(--red)');
  s('hkTrades',trades.length,'');
  s('hkPL',(totalR>=0?'+':'')+totalR.toFixed(1)+'R',totalR>=0?'var(--green)':'var(--red)');
  s('hkStreak',streak+(sType==='W'?' W 🔥':' L ❄️'),'');
  s('hkCapital',lastCap?lastCap.toFixed(0)+'€':'—','var(--gold)');
  if(zone&&document.getElementById('hkZone'))document.getElementById('hkZone').innerHTML=`<span class="zbadge ${zone.c}" style="font-size:11px">${zone.l}</span>`;
}

// ============================================================
// JOURNAL — TABLE
// ============================================================
function renderTable(){
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  const tbody=document.getElementById('tBody');
  if(!tbody)return;
  if(!trades.length){tbody.innerHTML=`<tr><td colspan="15"><div class="empty-st"><div class="empty-icon">📋</div>Aucun trade pour ce compte.</div></td></tr>`;return;}
  const pois=t=>[t.poi1,t.poi2].filter(Boolean).join(' + ')||'—';
  const rc=r=>r==='SL'?'var(--red)':r==='BE'?'var(--text-dim)':'var(--green)';
  const eb=t=>t.errors&&t.errors.length?t.errors.map(e=>`<span style="font-family:'Space Mono',monospace;font-size:9px;padding:1px 5px;border:1px solid var(--red);color:var(--red);margin:1px;display:inline-block">${e}</span>`).join(''):'<span style="color:var(--text-dim);font-size:11px">—</span>';
  tbody.innerHTML=[...trades].reverse().map(t=>{
    const score=calcTradeScore(t);
    const sCls=scoreClass(score);
    return`<tr>
    <td><div class="trade-score-badge ${sCls}">${score}</div></td>
    <td class="mono" style="font-size:10px">${t.date}</td>
    <td class="mono" style="font-size:10px;color:var(--gold)">${t.asset}</td>
    <td class="mono" style="font-size:11px;color:var(--text-dim)">${t.session}</td>
    <td><span style="font-family:'Space Mono',monospace;font-size:11px;padding:2px 6px;border:1px solid var(--gold-dim);color:var(--gold)">${t.setup}</span></td>
    <td style="font-size:11px;color:var(--text-dim)">${pois(t)}</td>
    <td style="color:${t.dir==='LONG'?'var(--green)':'var(--red)'};font-family:'Space Mono',monospace;font-size:11px">${t.dir}</td>
    <td style="color:${rc(t.result)};font-family:'Space Mono',monospace;font-size:11px">${t.result}</td>
    <td class="mono" style="font-size:10px">${t.risk}R</td>
    <td class="mono" style="font-size:10px;color:${t.gain>=0?'var(--green)':'var(--red)'}">${t.gain>=0?'+':''}${t.gain}R</td>
    <td class="mono" style="font-size:10px;color:var(--text-dim)">${t.rr||'—'}</td>
    <td style="font-size:11px;color:${t.plan==='OUI'?'var(--green)':'var(--red)'}">${t.plan==='OUI'?'✅':'❌'}</td>
    <td style="max-width:150px">${eb(t)}</td>
    <td class="mono" style="font-size:10px">${t.capital?t.capital.toFixed(2)+'€':'—'}</td>
    <td><button class="view-btn" onclick="openModal('${t.id}')">DÉTAIL</button></td>
    <td><button class="view-btn" style="border-color:var(--gold-dim);color:var(--gold)" onclick="openEditModal('${t.id}')">✏️</button></td>
    <td><button class="del-btn" onclick="deleteTrade('${t.id}')">✕</button></td>
  </tr>`;}).join('');
}

// ============================================================
// JOURNAL — MONTHLY
// ============================================================
function renderMonthly(){
  const trades = typeof getActiveTrades==='function' ? getActiveTrades() : window.trades||[];
  const md={};
  trades.forEach(t=>{const k=t.date.substring(0,7);if(!md[k])md[k]=[];md[k].push(t);});
  const tbody=document.getElementById('monBody');
  if(!tbody)return;
  if(!Object.keys(md).length){tbody.innerHTML=`<tr><td colspan="7"><div class="empty-st"><div class="empty-icon">📅</div>Aucune donnée.</div></td></tr>`;return;}
  const M=['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  tbody.innerHTML=Object.entries(md).sort().map(([month,ts])=>{
    const wins=ts.filter(t=>!['SL','BE'].includes(t.result)).length;
    const wr=Math.round(wins/ts.length*100);
    const gainR=ts.reduce((s,t)=>s+t.gain,0);
    const lastCap=ts.filter(t=>t.capital>0).slice(-1)[0]?.capital;
    const zone=lastCap?getZone(lastCap):null;
    const[y,m]=month.split('-');
    return`<tr><td>${M[parseInt(m)-1]} ${y}</td><td>${ts.length}</td><td>${wins}</td><td style="color:${wr>=50?'var(--green)':'var(--red)'}">${wr}%</td><td style="color:${gainR>=0?'var(--green)':'var(--red)'}">${gainR>=0?'+':''}${gainR.toFixed(1)}R</td><td class="mono" style="font-size:10px">${lastCap?lastCap.toFixed(2)+'€':'—'}</td><td>${zone?`<span class="zbadge ${zone.c}">${zone.l}</span>`:'—'}</td></tr>`;
  }).join('');
}

// ============================================================
// JOURNAL — CHARTS
// ============================================================
let charts={};
function killChart(id){if(charts[id]){charts[id].destroy();delete charts[id];}}
function renderCharts(){
  const empty=document.getElementById('chartsEmpty');
  const wrap=document.getElementById('chartsWrap');
  if(!empty||!wrap)return;
  if(!trades.length){empty.style.display='block';wrap.style.display='none';return;}
  empty.style.display='none';wrap.style.display='block';
  const FONT={family:'Space Mono',size:9};
  const TICK={color:'#5a5448',font:FONT};
  const GRID={color:'rgba(255,255,255,.03)'};
  const LEG={labels:{color:'#bdb5a6',font:FONT}};
  const sc={x:{ticks:TICK,grid:GRID},y:{ticks:TICK,grid:GRID}};

  killChart('cCapital');
  const caps=[{label:'Start',v:5000},...trades.filter(t=>t.capital>0).map(t=>({label:t.date.substring(5),v:t.capital}))];
  charts.cCapital=new Chart(document.getElementById('cCapital'),{type:'line',data:{labels:caps.map(c=>c.label),datasets:[{label:'Capital €',data:caps.map(c=>c.v),borderColor:'#c9a84c',backgroundColor:'rgba(201,168,76,.04)',pointBackgroundColor:caps.map((c,i)=>i===0?'#c9a84c':c.v>=(caps[i-1]?.v||0)?'#2ecc71':'#c0392b'),pointRadius:4,tension:.3,fill:true}]},options:{responsive:true,plugins:{legend:LEG},scales:sc}});

  killChart('cResult');
  const resCnt={TP1:0,TP2:0,TP3:0,SL:0,BE:0};
  trades.forEach(t=>{if(resCnt[t.result]!==undefined)resCnt[t.result]++;});
  charts.cResult=new Chart(document.getElementById('cResult'),{type:'doughnut',data:{labels:Object.keys(resCnt),datasets:[{data:Object.values(resCnt),backgroundColor:['#5a4a20','#c9a84c','#f0d060','#c0392b','#4a4035'],borderColor:'#0f0f12',borderWidth:2}]},options:{responsive:true,plugins:{legend:LEG}}});

  killChart('cSetup');
  const setupR={'A-':0,'A':0,'A+':0,'A++':0,'Scalp':0};
  trades.forEach(t=>{if(setupR[t.setup]!==undefined)setupR[t.setup]+=t.gain;});
  const sK=Object.keys(setupR),sV=Object.values(setupR);
  charts.cSetup=new Chart(document.getElementById('cSetup'),{type:'bar',data:{labels:sK,datasets:[{label:'Gain (R)',data:sV,backgroundColor:sV.map(v=>v>=0?'rgba(46,204,113,.4)':'rgba(192,57,43,.4)'),borderColor:sV.map(v=>v>=0?'#2ecc71':'#c0392b'),borderWidth:1}]},options:{responsive:true,plugins:{legend:LEG},scales:sc}});

  killChart('cErrors');
  const errCnt={};
  trades.forEach(t=>(t.errors||[]).forEach(e=>{errCnt[e]=(errCnt[e]||0)+1;}));
  const eK=Object.keys(errCnt).sort((a,b)=>errCnt[b]-errCnt[a]).slice(0,8);
  charts.cErrors=new Chart(document.getElementById('cErrors'),{type:'bar',data:{labels:eK,datasets:[{label:'Fréquence',data:eK.map(k=>errCnt[k]),backgroundColor:'rgba(192,57,43,.4)',borderColor:'#c0392b',borderWidth:1}]},options:{indexAxis:'y',responsive:true,plugins:{legend:LEG},scales:sc}});

  killChart('cSession');
  const sessCnt={'Asian.KZ':{r:0},'LDN.KZ':{r:0},'NY.AM':{r:0},'NY.PM':{r:0}};
  trades.forEach(t=>{if(sessCnt[t.session])sessCnt[t.session].r+=t.gain;});
  const sL=Object.keys(sessCnt),sG=sL.map(k=>sessCnt[k].r);
  charts.cSession=new Chart(document.getElementById('cSession'),{type:'bar',data:{labels:sL,datasets:[{label:'Gain R',data:sG,backgroundColor:sG.map(v=>v>=0?'rgba(201,168,76,.4)':'rgba(192,57,43,.4)'),borderColor:sG.map(v=>v>=0?'#c9a84c':'#c0392b'),borderWidth:1}]},options:{responsive:true,plugins:{legend:LEG},scales:sc}});

  killChart('cRR');
  const rT=trades.filter(t=>t.rr>0);
  charts.cRR=new Chart(document.getElementById('cRR'),{type:'scatter',data:{datasets:[{label:'RR Visé vs Obtenu',data:rT.map(t=>({x:t.rr,y:t.gain})),backgroundColor:'rgba(201,168,76,.5)',borderColor:'#c9a84c',pointRadius:5}]},options:{responsive:true,plugins:{legend:LEG},scales:{x:{...sc.x,title:{display:true,text:'RR Visé',color:'#5a5448',font:FONT}},y:{...sc.y,title:{display:true,text:'Gain R',color:'#5a5448',font:FONT}}}}});
}

function switchJTab(name){
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  document.querySelector(`[onclick="switchJTab('${name}')"]`).classList.add('active');
  document.getElementById(`jtab-${name}`).classList.add('active');
  if(name==='graphiques')renderCharts();
}

function renderAll(){if(typeof trades==='undefined')return;renderKPIs();renderTable();renderMonthly();if(typeof renderAccountsList==='function')renderAccountsList();}

// ============================================================

// TRADE SCORE /10
// ============================================================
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
