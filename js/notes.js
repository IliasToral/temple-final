// NOTES RAPIDES
// ============================================================
let qnCurrentTab='general';
const QN_KEYS={general:'ttt_qn_general',setups:'ttt_qn_setups',idees:'ttt_qn_idees'};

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
