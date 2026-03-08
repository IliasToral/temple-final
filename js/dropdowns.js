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
// INIT — trades are loaded by auth.js, do not call renderAll here
// ============================================================
document.getElementById('fDate').value=new Date().toISOString().split('T')[0];
if(typeof loadPlanData==='function') loadPlanData();
if(typeof renderMantras==='function') renderMantras();
