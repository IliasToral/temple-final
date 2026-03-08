// Particles
(function(){
  const hero = document.querySelector('.hero');
  if(!hero) return;
  for(let i=0;i<18;i++){
    const p=document.createElement('div');
    const s=Math.random()*2+.6;
    p.style.cssText=`position:absolute;width:${s}px;height:${s}px;background:rgba(201,168,76,${Math.random()*.25+.06});border-radius:50%;top:${Math.random()*100}%;left:${Math.random()*100}%;animation:pf ${Math.random()*12+8}s ease-in-out ${Math.random()*5}s infinite alternate;pointer-events:none;`;
    hero.appendChild(p);
  }
  const s=document.createElement('style');
  s.textContent='@keyframes pf{0%{transform:translateY(0) translateX(0);opacity:.1;}100%{transform:translateY(-44px) translateX(16px);opacity:.4;}}';
  document.head.appendChild(s);
})();

// Reveal observer
const revObs=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting)x.target.classList.add('visible');}),{threshold:.07});
document.querySelectorAll('.reveal').forEach(el=>revObs.observe(el));

// ============================================================
// NAVIGATION
// ============================================================
function toggleBurger(){document.getElementById('navLinks').classList.toggle('open');}

// ============================================================
// DATA
// ============================================================

function getZone(cap){
  if(cap>=4800)return{l:'VERTE',c:'zv'};
  if(cap>=4700)return{l:'ORANGE',c:'zo'};
  if(cap>=4600)return{l:'ROUGE',c:'zr'};
  return{l:'NOIRE',c:'zn'};
}

// ============================================================

// SESSION CLOCK (defined in session.js)
// ============================================================

// ============================================================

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

// ============================================================
// TRADE SCORE /10

// THEME TOGGLE
// ============================================================
(function(){
  const saved=localStorage.getItem('ttt_theme');
  if(saved==='light'){document.body.classList.add('light');const btn=document.getElementById('themeToggle');if(btn)btn.textContent='☀️';}
})();
function toggleTheme(){
  document.body.classList.toggle('light');
  const isLight=document.body.classList.contains('light');
  localStorage.setItem('ttt_theme',isLight?'light':'dark');
  const btn=document.getElementById('themeToggle');
  if(btn)btn.textContent=isLight?'☀️':'🌙';
}

// ============================================================
// NAVIGATION — updated to handle new pages

// HERO IMMERSIF — particules dorées améliorées
// ============================================================
(function(){
  const hero=document.querySelector('.hero');
  if(!hero)return;
  // remove old particles
  hero.querySelectorAll('.hero-particle-old').forEach(p=>p.remove());
  for(let i=0;i<28;i++){
    const p=document.createElement('div');
    const s=Math.random()*2.5+.5;
    const dur=Math.random()*18+10;
    const delay=Math.random()*8;
    const opacity=Math.random()*.3+.04;
    p.style.cssText=`position:absolute;width:${s}px;height:${s}px;background:rgba(201,168,76,${opacity});border-radius:50%;top:${Math.random()*100}%;left:${Math.random()*100}%;animation:pf ${dur}s ease-in-out ${delay}s infinite alternate;pointer-events:none;z-index:0;`;
    hero.appendChild(p);
  }
})();

// ============================================================
// RECHERCHE DE TRADES

// SPLASH SCREEN
// ============================================================
(function(){
  const QUOTES=[
    '« La discipline crée la liberté. »',
    '« Un SL respecté est une victoire sur soi-même. »',
    '« La patience est ma position la plus rentable. »',
    '« Le plan existe pour les moments où je ne pense pas clairement. »',
    '« Le marché récompense la patience. »',
    '« Chaque jour sans trade est un jour sans perte inutile. »',
  ];
  const q=document.getElementById('splashQuote');
  if(q)q.textContent=QUOTES[Math.floor(Math.random()*QUOTES.length)];

  const splash=document.getElementById('splash');
  if(!splash)return;
  // Hide after 2.8s
  setTimeout(()=>{
    splash.classList.add('hidden');
    setTimeout(()=>{splash.style.display='none';},650);
  },2800);
})();

// ============================================================
// NOTES RAPIDES

// NOTES RAPIDES
// ============================================================

function toggleQuickNote(){
  const panel=document.getElementById('quickNotePanel');
  if(!panel)return;
  panel.classList.toggle('open');
  if(panel.classList.contains('open'))loadQN();
}

function switchQNTab(tab,btn){
  saveQNCurrentText();
  qnCurrentTab=tab;
  document.querySelectorAll('.qn-tab').forEach(b=>b.classList.remove('active'));
  if(btn)btn.classList.add('active');
  loadQN();
}

function loadQN(){
  const ta=document.getElementById('qnText');
  if(!ta)return;
  ta.value=localStorage.getItem(QN_KEYS[qnCurrentTab])||'';
  ta.placeholder={general:'Notes générales, observations du marché...',setups:'Setups en attente, analyses HTF...',idees:'Idées, règles à tester, améliorations...'}[qnCurrentTab]||'';
}

function saveQNCurrentText(){
  const ta=document.getElementById('qnText');
  if(!ta)return;
  localStorage.setItem(QN_KEYS[qnCurrentTab],ta.value);
}

function clearQN(){
  if(!confirm('Effacer cette note ?'))return;
  localStorage.removeItem(QN_KEYS[qnCurrentTab]);
  const ta=document.getElementById('qnText');
  if(ta)ta.value='';
}

// Auto-save on input
document.getElementById('qnText')?.addEventListener('input',function(){
  localStorage.setItem(QN_KEYS[qnCurrentTab],this.value);
  const st=document.getElementById('qnStatus');
  if(st){st.textContent='✅ Sauvegardé';setTimeout(()=>st.textContent='Sauvegarde auto',1500);}
});

// Close on outside click
document.addEventListener('click',e=>{
  const panel=document.getElementById('quickNotePanel');
  const btn=document.getElementById('quickNoteBtn');
  if(panel?.classList.contains('open')&&!panel.contains(e.target)&&e.target!==btn&&!btn?.contains(e.target)){
    saveQNCurrentText();
    panel.classList.remove('open');
  }
});

// ============================================================
// CALENDRIER — VUE SEMAINE

// NAV DROPDOWNS
// ============================================================
function toggleDrop(id){
  const menu=document.getElementById(id);
  if(!menu)return;
  const isOpen=menu.classList.contains('open');
  closeDrop();
  if(!isOpen)menu.classList.add('open');
}
function closeDrop(){
  document.querySelectorAll('.nav-drop-menu').forEach(m=>m.classList.remove('open'));
}
// Close on outside click
document.addEventListener('click',e=>{
  if(!e.target.closest('.nav-dropdown'))closeDrop();
});

// ============================================================
// INIT
// ============================================================
document.getElementById('fDate').value=new Date().toISOString().split('T')[0];
// renderAll() is called by auth.js after loading trades (Supabase or demo)
// Just init non-trade UI here
if(typeof loadPlanData==='function') loadPlanData();
if(typeof renderMantras==='function') renderMantras();

// Auth init — called after DOM ready
// initAuth() is defined in auth.js (module)
// It loads trades from Supabase or demo data
document.addEventListener('DOMContentLoaded', () => {
  if (typeof initAuth === 'function') initAuth()
})
