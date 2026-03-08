// EDIT TRADE
// ============================================================
let editTradeId=null;
let editSelectedErrors=[];

function openEditModal(id){
  const t=trades.find(tr=>String(tr.id)===String(id));
  if(!t)return;
  editTradeId=id;
  editSelectedErrors=[...(t.errors||[])];

  // Populate fields
  document.getElementById('eFDate').value=t.date;
  document.getElementById('eFAsset').value=t.asset;
  document.getElementById('eFSession').value=t.session;
  document.getElementById('eFSetup').value=t.setup;
  document.getElementById('eFPoi1').value=t.poi1||'';
  document.getElementById('eFPoi2').value=t.poi2||'';
  document.getElementById('eFDir').value=t.dir;
  document.getElementById('eFResult').value=t.result;
  document.getElementById('eFRisk').value=t.risk;
  document.getElementById('eFGain').value=t.gain;
  document.getElementById('eFRR').value=t.rr||'';
  document.getElementById('eFCapital').value=t.capital||'';
  const planRadio=document.querySelector(`input[name="eFPlan"][value="${t.plan}"]`);
  if(planRadio)planRadio.checked=true;

  // Error chips
  document.querySelectorAll('#editErrChips .err-chip').forEach(chip=>{
    chip.classList.toggle('selected',editSelectedErrors.includes(chip.textContent.trim()));
  });

  document.getElementById('editModalOverlay').classList.add('open');
}

function toggleEditErr(el,val){
  if(el.classList.contains('selected')){el.classList.remove('selected');editSelectedErrors=editSelectedErrors.filter(e=>e!==val);}
  else{el.classList.add('selected');editSelectedErrors.push(val);}
}

function syncEditResultGain(){
  const r=document.getElementById('eFResult').value;
  const g=document.getElementById('eFGain');
  const v=parseFloat(g.value);
  if(r==='SL'){if(g.value===''||v>0)g.value=-1;g.style.borderColor='var(--red)';}
  else if(r==='BE'){g.value=0;g.style.borderColor='var(--text-dim)';}
  else{if(v<=0)g.value='';g.style.borderColor='var(--green)';}
}
function syncEditGainResult(){
  const g=document.getElementById('eFGain');
  const r=document.getElementById('eFResult');
  const v=parseFloat(g.value);
  if(isNaN(v))return;
  if(v<0){r.value='SL';g.style.borderColor='var(--red)';}
  else if(v===0){r.value='BE';g.style.borderColor='var(--text-dim)';}
  else{if(r.value==='SL'||r.value==='BE')r.value='TP1';g.style.borderColor='var(--green)';}
}

function saveEditTrade(){
  const t=trades.find(tr=>String(tr.id)===String(editTradeId));
  if(!t)return;
  t.date=document.getElementById('eFDate').value;
  t.asset=document.getElementById('eFAsset').value;
  t.session=document.getElementById('eFSession').value;
  t.setup=document.getElementById('eFSetup').value;
  t.poi1=document.getElementById('eFPoi1').value;
  t.poi2=document.getElementById('eFPoi2').value;
  t.dir=document.getElementById('eFDir').value;
  t.result=document.getElementById('eFResult').value;
  t.risk=parseFloat(document.getElementById('eFRisk').value)||1;
  t.gain=parseFloat(document.getElementById('eFGain').value)||0;
  t.rr=parseFloat(document.getElementById('eFRR').value)||0;
  t.capital=parseFloat(document.getElementById('eFCapital').value)||0;
  t.plan=document.querySelector('input[name="eFPlan"]:checked')?.value||'OUI';
  t.errors=[...editSelectedErrors];
  trades.sort((a,b)=>new Date(a.date)-new Date(b.date));

  // Save to Supabase if logged in, otherwise localStorage
  const updates = {
    date:t.date, asset:t.asset, session:t.session, setup:t.setup,
    poi1:t.poi1, poi2:t.poi2, dir:t.dir, result:t.result,
    risk:t.risk, gain:t.gain, rr:t.rr, capital:t.capital,
    plan:t.plan, errors:t.errors, score:calcTradeScore(t)
  };

  if(window.currentUser && typeof dbUpdateTrade==='function') {
    dbUpdateTrade(String(editTradeId), updates).then(() => {
      if(typeof loadUserTrades==='function') loadUserTrades();
    });
  }

  // Save to localStorage directly
  try { localStorage.setItem('ttt_trades_v3', JSON.stringify(trades)); } catch(e) {}
  renderAll(); renderHomeKPIs(); updateDataInfo();

  closeEditModalDirect();
  showToast('✅ Trade modifié avec succès !');
}

function closeEditModal(e){if(e.target===document.getElementById('editModalOverlay'))closeEditModalDirect();}
function closeEditModalDirect(){document.getElementById('editModalOverlay').classList.remove('open');editTradeId=null;}

// ============================================================
// PDF EXPORT
