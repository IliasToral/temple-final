// CALENDRIER
// ============================================================
let calDate = new Date();
function calPrev(){calDate.setMonth(calDate.getMonth()-1);renderCalendar();}
function calNext(){calDate.setMonth(calDate.getMonth()+1);renderCalendar();}

function renderCalendar(){
  const y=calDate.getFullYear(),m=calDate.getMonth();
  const MONTHS=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const DOWS=['LUN','MAR','MER','JEU','VEN','SAM','DIM'];
  const titleEl=document.getElementById('calTitle');
  if(titleEl)titleEl.textContent=`${MONTHS[m]} ${y}`;

  // DOW headers
  const dowsEl=document.getElementById('calDows');
  if(dowsEl)dowsEl.innerHTML=DOWS.map(d=>`<div class="cal-dow">${d}</div>`).join('');

  // Build days
  const firstDay=new Date(y,m,1);
  const lastDay=new Date(y,m+1,0);
  const startDow=(firstDay.getDay()+6)%7; // 0=Mon
  const today=new Date();

  // Group trades by date
  const tradesByDate={};
  trades.forEach(t=>{if(!tradesByDate[t.date])tradesByDate[t.date]=[];tradesByDate[t.date].push(t);});

  let days=[];
  // prev month padding
  for(let i=0;i<startDow;i++){
    const d=new Date(y,m,1-startDow+i);
    days.push({date:d,cur:false});
  }
  // current month
  for(let i=1;i<=lastDay.getDate();i++) days.push({date:new Date(y,m,i),cur:true});
  // next month padding
  while(days.length%7!==0) days.push({date:new Date(y,m+1,days.length-lastDay.getDate()-startDow+1),cur:false});

  const daysEl=document.getElementById('calDays');
  if(!daysEl)return;
  daysEl.innerHTML=days.map(({date,cur})=>{
    const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
    const dayTrades=tradesByDate[key]||[];
    const isToday=date.toDateString()===today.toDateString();
    const totalPnl=dayTrades.reduce((s,t)=>s+t.gain,0);
    const hasTrades=dayTrades.length>0;
    const dots=dayTrades.slice(0,3).map(t=>{
      const cls=t.result==='SL'?'loss':t.result==='BE'?'be':'win';
      return`<span class="cal-trade-dot ${cls}" onclick="event.stopPropagation();openModal(${t.id})">${t.asset} ${t.setup}</span>`;
    }).join('');
    const more=dayTrades.length>3?`<span style="font-family:'Space Mono',monospace;font-size:9px;color:var(--text-dim)">+${dayTrades.length-3} autres</span>`:'';
    const pnlHtml=hasTrades?`<div class="cal-day-pnl" style="color:${totalPnl>=0?'var(--green)':'var(--red)'}">${totalPnl>=0?'+':''}${totalPnl.toFixed(1)}R</div>`:'';
    return`<div class="cal-day${!cur?' other-month':''}${isToday?' today':''}${hasTrades?' has-trades':''}" onclick="calDayClick('${key}')">
      <div class="cal-day-num">${date.getDate()}</div>
      ${dots}${more}${pnlHtml}
    </div>`;
  }).join('');
}

function calDayClick(dateKey){
  const dayTrades=trades.filter(t=>t.date===dateKey);
  const summaryEl=document.getElementById('calDaySummary');
  const titleEl=document.getElementById('calDaySummaryTitle');
  const contentEl=document.getElementById('calDaySummaryContent');
  if(!summaryEl||!titleEl||!contentEl)return;
  summaryEl.style.display='block';
  titleEl.textContent=`Trades du ${dateKey}`;
  if(!dayTrades.length){contentEl.innerHTML='<span style="color:var(--text-dim);font-style:italic">Aucun trade ce jour.</span>';return;}
  const totalPnl=dayTrades.reduce((s,t)=>s+t.gain,0);
  contentEl.innerHTML=`<div style="margin-bottom:12px;font-family:'Space Mono',monospace;font-size:10px;color:${totalPnl>=0?'var(--green)':'var(--red)'}">P&L du jour : ${totalPnl>=0?'+':''}${totalPnl.toFixed(1)}R</div>`+
  dayTrades.map(t=>`<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border:1px solid var(--border);margin-bottom:6px;background:var(--panel2)">
    <div style="display:flex;gap:12px;align-items:center">
      <span style="font-family:'Space Mono',monospace;font-size:11px;color:var(--gold)">${t.asset}</span>
      <span style="font-family:'Space Mono',monospace;font-size:11px;padding:2px 6px;border:1px solid var(--gold-dim);color:var(--gold)">${t.setup}</span>
      <span style="font-family:'Space Mono',monospace;font-size:11px;color:${t.dir==='LONG'?'var(--green)':'var(--red)'}">${t.dir}</span>
    </div>
    <div style="display:flex;gap:10px;align-items:center">
      <span style="font-family:'Space Mono',monospace;font-size:10px;color:${t.result==='SL'?'var(--red)':t.result==='BE'?'var(--text-dim)':'var(--green)'}">${t.result}</span>
      <span style="font-family:'Space Mono',monospace;font-size:10px;color:${t.gain>=0?'var(--green)':'var(--red)'}">${t.gain>=0?'+':''}${t.gain}R</span>
      <button class="view-btn" onclick="openModal(${t.id})">DÉTAIL</button>
    </div>
  </div>`).join('');
}

// ============================================================
// GOALS

// CALENDRIER — VUE SEMAINE
// ============================================================
let calView='mois'; // 'mois' | 'semaine'
let calWeekStart=new Date(); // Monday of current week

function setCalView(view,btn){
  calView=view;
  document.querySelectorAll('.cal-view-btn').forEach(b=>b.classList.remove('active'));
  if(btn)btn.classList.add('active');
  document.getElementById('calMonthView').style.display=view==='mois'?'block':'none';
  document.getElementById('calWeekView').style.display=view==='semaine'?'block':'none';
  if(view==='semaine'){
    // Set week start to this Monday if first time
    const today=new Date();
    const dow=(today.getDay()+6)%7;
    calWeekStart=new Date(today);calWeekStart.setDate(today.getDate()-dow);calWeekStart.setHours(0,0,0,0);
    renderCalendar();
  } else {
    renderCalendar();
  }
}

function calPrev(){
  if(calView==='mois'){calDate.setMonth(calDate.getMonth()-1);}
  else{calWeekStart.setDate(calWeekStart.getDate()-7);}
  renderCalendar();
}
function calNext(){
  if(calView==='mois'){calDate.setMonth(calDate.getMonth()+1);}
  else{calWeekStart.setDate(calWeekStart.getDate()+7);}
  renderCalendar();
}

function renderWeekView(){
  const MONTHS=['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const DAYS=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
  const SESSIONS=['Asian.KZ','LDN.KZ','NY.AM','NY.PM'];
  const today=new Date();today.setHours(0,0,0,0);

  // Build 7 days from calWeekStart
  const weekDays=Array.from({length:7},(_,i)=>{
    const d=new Date(calWeekStart);d.setDate(calWeekStart.getDate()+i);return d;
  });

  const titleEl=document.getElementById('calTitle');
  if(titleEl)titleEl.textContent=`${String(weekDays[0].getDate()).padStart(2,'0')} ${MONTHS[weekDays[0].getMonth()]} — ${String(weekDays[6].getDate()).padStart(2,'0')} ${MONTHS[weekDays[6].getMonth()]} ${weekDays[6].getFullYear()}`;

  // Group trades by date
  const tbd={};
  trades.forEach(t=>{if(!tbd[t.date])tbd[t.date]=[];tbd[t.date].push(t);});

  const fmtDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  const el=document.getElementById('weekGrid');
  if(!el)return;

  // Header
  const isToday=d=>d.toDateString()===today.toDateString();
  let html=`<div class="week-grid">`;
  // Header row
  html+=`<div class="week-row">`;
  html+=`<div class="week-header-cell" style="background:var(--panel)">Session</div>`;
  weekDays.forEach((d,i)=>{
    const tot=tbd[fmtDate(d)]?.reduce((s,t)=>s+t.gain,0)||0;
    const hasTrd=(tbd[fmtDate(d)]||[]).length>0;
    html+=`<div class="week-header-cell${isToday(d)?' today-col':''}">
      <div style="font-size:11px;letter-spacing:1px">${DAYS[i]}</div>
      <div style="font-family:'Cinzel',serif;font-size:16px;margin:2px 0">${d.getDate()}</div>
      ${hasTrd?`<div style="font-family:'Space Mono',monospace;font-size:9px;color:${tot>=0?'var(--green)':'var(--red)'}">${tot>=0?'+':''}${tot.toFixed(1)}R</div>`:''}
    </div>`;
  });
  html+=`</div>`;

  // Session rows
  SESSIONS.forEach(sess=>{
    html+=`<div class="week-row">`;
    html+=`<div class="week-time-label" style="font-size:9px;padding:6px 8px;line-height:1.4;text-align:right">${sess}</div>`;
    weekDays.forEach(d=>{
      const key=fmtDate(d);
      const dayTrades=(tbd[key]||[]).filter(t=>t.session===sess);
      html+=`<div class="week-day-cell${isToday(d)?' today-col':''}" onclick="calDayClick('${key}')">`;
      dayTrades.forEach(t=>{
        const cls=t.result==='SL'?'loss':t.result==='BE'?'be':'win';
        html+=`<div class="week-trade-chip ${cls}" onclick="event.stopPropagation();openModal(${t.id})">${t.setup} ${t.gain>=0?'+':''}${t.gain}R</div>`;
      });
      html+=`</div>`;
    });
    html+=`</div>`;
  });

  // Summary row
  html+=`<div class="week-summary-row">`;
  html+=`<div class="week-summary-cell" style="color:var(--text-dim)">Total</div>`;
  weekDays.forEach(d=>{
    const key=fmtDate(d);
    const dayTrades=tbd[key]||[];
    const pnl=dayTrades.reduce((s,t)=>s+t.gain,0);
    const wins=dayTrades.filter(t=>!['SL','BE'].includes(t.result)).length;
    html+=`<div class="week-summary-cell">`;
    if(dayTrades.length){
      html+=`<div style="color:${pnl>=0?'var(--green)':'var(--red)'};font-size:11px">${pnl>=0?'+':''}${pnl.toFixed(1)}R</div>`;
      html+=`<div style="color:var(--text-dim);font-size:9px">${wins}/${dayTrades.length} W</div>`;
    } else {
      html+=`<span style="color:var(--border2)">—</span>`;
    }
    html+=`</div>`;
  });
  html+=`</div>`;
  html+=`</div>`;
  el.innerHTML=html;
}

// Patch renderCalendar to handle both views
const _origRenderCalendar=renderCalendar;
renderCalendar=function(){
  if(calView==='semaine'){renderWeekView();return;}
  _origRenderCalendar();
};

// ============================================================
// AMBIANCE YOUTUBE — IFRAME API
