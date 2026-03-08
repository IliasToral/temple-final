// PLAN ÉDITABLE
// ============================================================
let planEditMode=false;
let planData=JSON.parse(localStorage.getItem('ttt_plan_v1')||'{}');

function togglePlanEdit(){
  planEditMode=!planEditMode;
  document.querySelectorAll('.plan-editable').forEach(el=>{
    el.contentEditable=planEditMode?'true':'false';
  });
  const btns=document.querySelectorAll('.plan-edit-btn');
  btns.forEach(b=>{
    b.textContent=planEditMode?'💾 Sauvegarder':'✏️ Modifier';
    b.classList.toggle('saving',planEditMode);
  });
  if(!planEditMode){
    // Save all editable content
    document.querySelectorAll('.plan-editable').forEach(el=>{
      planData[el.dataset.key]=el.innerHTML;
    });
    localStorage.setItem('ttt_plan_v1',JSON.stringify(planData));
    showToast('✅ Plan sauvegardé !');
  }
}

function loadPlanData(){
  document.querySelectorAll('.plan-editable').forEach(el=>{
    if(planData[el.dataset.key])el.innerHTML=planData[el.dataset.key];
  });
}

// override switchJTab to handle new tabs
function switchJTab(name){
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('jtab-'+name)?.classList.add('active');
  document.querySelector(`.tab-btn[onclick="switchJTab('${name}')"]`)?.classList.add('active');
  if(name==='graphiques')renderCharts();
  if(name==='stats')renderPeriodStats();
  if(name==='records')renderRecords();
  if(name==='heatmap')renderHeatmap();
  if(name==='simulator')runSimulator();
  if(name==='badges')renderBadges();
}

// ============================================================
// HERO IMMERSIF — particules dorées améliorées
