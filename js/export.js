// EXPORT / IMPORT / RESET
// ============================================================
function updateDataInfo(){
  const el=document.getElementById('dataInfo');
  if(!el)return;
  const n=trades.length;
  const last=trades.length?trades[trades.length-1].date:'—';
  const kb=Math.round(JSON.stringify(trades).length/1024*10)/10;
  el.textContent=`${n} trades · dernier : ${last} · ${kb} KB`;
}

function exportAll(){
  const payload={
    version:'ttt_v2',
    exported:new Date().toISOString(),
    trades,
    review:reviewData,
    goals:goalsData,
    sancJournal:localStorage.getItem('ttt_sanc_journal')||''
  };
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  const date=new Date().toISOString().split('T')[0];
  a.href=url;a.download=`traders-temple-backup-${date}.json`;
  document.body.appendChild(a);a.click();
  document.body.removeChild(a);URL.revokeObjectURL(url);
  showToast('✅ Backup exporté ! Garde ce fichier précieusement.');
}

function importAll(input){
  if(!input.files[0])return;
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const data=JSON.parse(e.target.result);
      if(!data.version||!data.trades)throw new Error('Format invalide');
      if(!confirm(`Importer ${data.trades.length} trades depuis ${data.exported?.split('T')[0]||'?'} ?\n\nCela remplacera toutes tes données actuelles.`))return;
      trades=data.trades||[];
      reviewData=data.review||{};
      goalsData=data.goals||{wr:60,r:10,capital:6000,plan:90};
      localStorage.setItem('ttt_trades_v3',JSON.stringify(trades));
      localStorage.setItem('ttt_review_v1',JSON.stringify(reviewData));
      localStorage.setItem('ttt_goals_v1',JSON.stringify(goalsData));
      if(data.sancJournal)localStorage.setItem('ttt_sanc_journal',data.sancJournal);
      renderAll();renderHomeKPIs();updateDataInfo();
      showToast(`✅ ${trades.length} trades importés avec succès !`);
    }catch(err){
      showToast('❌ Fichier invalide. Vérifie que c\'est bien un backup du Temple.');
    }
  };
  reader.readAsText(input.files[0]);
  input.value='';
}

function dangerReset(){
  if(!confirm('⚠️ SUPPRIMER TOUTES LES DONNÉES ?\n\nCette action est irréversible.\nFais un export avant si tu veux garder tes trades.'))return;
  if(!confirm('Dernière confirmation — vraiment tout supprimer ?'))return;
  trades=[];reviewData={};
  localStorage.removeItem('ttt_trades_v3');
  localStorage.removeItem('ttt_review_v1');
  renderAll();renderHomeKPIs();updateDataInfo();
  showToast('🗑 Toutes les données supprimées.');
}

// Toast notification
function showToast(msg){
  let toast=document.getElementById('tttToast');
  if(!toast){
    toast=document.createElement('div');
    toast.id='tttToast';
    toast.style.cssText='position:fixed;bottom:28px;left:50%;transform:translateX(-50%) translateY(20px);background:var(--panel);border:1px solid var(--gold-dim);color:var(--white);font-family:"Space Mono",monospace;font-size:11px;letter-spacing:1px;padding:12px 22px;z-index:9999;opacity:0;transition:all .3s;pointer-events:none;white-space:nowrap;';
    document.body.appendChild(toast);
  }
  toast.textContent=msg;
  toast.style.opacity='1';toast.style.transform='translateX(-50%) translateY(0)';
  clearTimeout(toast._t);
  toast._t=setTimeout(()=>{toast.style.opacity='0';toast.style.transform='translateX(-50%) translateY(10px)';},3500);
}

// ============================================================
// TRADE SCORE /10
