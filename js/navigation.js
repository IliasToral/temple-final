// NAVIGATION — updated to handle new pages
// ============================================================
function gotoPage(name){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-link,.nav-drop-item').forEach(l=>l.classList.remove('active'));
  const target=document.getElementById('page-'+name);
  if(!target){document.getElementById('page-404')?.classList.add('active');return;}
  target.classList.add('active');
  // Highlight nav-link or drop-item
  const btn=document.querySelector(`.nav-link[onclick="gotoPage('${name}')"]`);
  if(btn)btn.classList.add('active');
  const dropBtn=document.querySelector(`.nav-drop-item[onclick*="gotoPage('${name}')"]`);
  if(dropBtn){dropBtn.classList.add('active');}
  window.scrollTo({top:0,behavior:'instant'});
  document.getElementById('navLinks').classList.remove('open');
  if(name==='outils'){calcPosition();loadFearGreed();}
  if(name==='journal'){renderAll();}
  if(name==='review'){renderReviewYearTabs();if(activeReviewTab==='semaine')renderWeekReview();else renderReviewYearPanel(activeReviewYear);}
  if(name==='home'){renderHomeKPIs();loadFearGreed();}
  if(name==='calendrier'){renderCalendar();}
  if(name==='goals'){renderGoals();}
  if(name==='sanctuaire'){resetSanc();}
  if(name==='analyse'){renderAnalyse();}
  if(name==='search'){runSearch();}
  if(name==='matinale'){initMatinale();}
  if(name==='accounts'){if(typeof renderAccountsList==='function')renderAccountsList();}
}

// ============================================================
// CALENDRIER
