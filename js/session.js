// SESSION CLOCK
const SESSIONS=[
  {id:'asian',name:'Asian.KZ',start:2,end:9,allowed:false,emoji:'🌏'},
  {id:'ldn',name:'LDN.KZ',start:9,end:12,allowed:true,emoji:'🇬🇧'},
  {id:'nyam',name:'NY.AM',start:14,end:18,allowed:true,emoji:'🗽'},
  {id:'nypm',name:'NY.PM',start:18,end:22,allowed:false,emoji:'🌆'},
];
function pad(n){return String(n).padStart(2,'0');}

// isWeekend: computed ONCE using Intl, refreshed every 60s
function computeIsWeekend(){
  const d = new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Paris',weekday:'long'}).format(new Date());
  return d === 'Saturday' || d === 'Sunday';
}
let isWeekend = computeIsWeekend();
setInterval(()=>{ isWeekend = computeIsWeekend(); }, 60000);

function updateClock(){
  // Get Paris time using Intl parts — no toLocaleString flicker
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US',{
    timeZone:'Europe/Paris',
    hour:'2-digit', minute:'2-digit', second:'2-digit',
    hour12: false
  }).formatToParts(now);
  const get = (t) => parts.find(p=>p.type===t)?.value||'00';
  const h = parseInt(get('hour')) % 24;
  const m = parseInt(get('minute'));
  const s = parseInt(get('second'));
  const totalMin = h*60+m;
  const timeStr = `${pad(h)}:${pad(m)}:${pad(s)}`;

  // Only update the time text — no layout changes
  const ct=document.getElementById('clockTime'); if(ct) ct.textContent=timeStr;
  const ht=document.getElementById('homeClockTime'); if(ht) ht.textContent=timeStr;
}

// Everything else: run once per minute
function updateStatus(){
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US',{
    timeZone:'Europe/Paris',
    hour:'2-digit', minute:'2-digit', second:'2-digit',
    day:'2-digit', month:'2-digit', year:'numeric',
    hour12: false
  }).formatToParts(now);
  const get = (t) => parts.find(p=>p.type===t)?.value||'00';
  const h = parseInt(get('hour')) % 24;
  const m = parseInt(get('minute'));
  const totalMin = h*60+m;

  // Date string
  const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dayFR = {Sun:'Dim',Mon:'Lun',Tue:'Mar',Wed:'Mer',Thu:'Jeu',Fri:'Ven',Sat:'Sam'};
  const monthFR = ['','Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const dowStr = new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Paris',weekday:'short'}).format(now);
  const dayNum = get('day');
  const monNum = parseInt(get('month'));
  const yr = get('year');
  const dateStr = `${dayFR[dowStr]||dowStr} ${parseInt(dayNum)} ${monthFR[monNum]||monNum} ${yr}`;

  const cd=document.getElementById('clockDate'); if(cd) cd.textContent=dateStr;
  const hd=document.getElementById('homeClockDate'); if(hd) hd.textContent=dateStr;

  // Session status — uses global isWeekend (stable)
  let inAllowed = false;
  if(!isWeekend){
    SESSIONS.forEach(sess=>{
      if(totalMin>=sess.start*60 && totalMin<sess.end*60 && sess.allowed) inAllowed=true;
    });
  }

  const statusHtml = isWeekend
    ? `<span style="color:var(--text-dim)">● WEEKEND — Marchés fermés, pas de trade</span>`
    : inAllowed
      ? `<span style="color:var(--green)">● SESSION ACTIVE — Tu peux trader</span>`
      : `<span style="color:var(--red)">● HORS SESSION — Pas de trade</span>`;

  const cs=document.getElementById('clockStatus'); if(cs) cs.innerHTML=statusHtml;
  const hs=document.getElementById('homeClockStatus'); if(hs) hs.innerHTML=statusHtml;

  // Nav pill
  const pill=document.getElementById('navPill');
  const pillEl=document.getElementById('navPillTxt');
  if(pill && pillEl){
    if(isWeekend){ pill.className='nav-session-pill closed'; pillEl.textContent='WEEKEND'; }
    else if(inAllowed){ pill.className='nav-session-pill open'; pillEl.textContent='EN SESSION'; }
    else{ pill.className='nav-session-pill closed'; pillEl.textContent='HORS SESSION'; }
  }

  // Session cards
  const cardsEl=document.getElementById('sessionCards');
  if(cardsEl){
    cardsEl.innerHTML=SESSIONS.map(sess=>{
      const isOpen=!isWeekend&&totalMin>=sess.start*60&&totalMin<sess.end*60;
      const timeLeft=isOpen?sess.end*60-totalMin:0;
      return`<div class="sess-card ${isOpen?'open':'closed'}">
        <div class="sess-dot ${isOpen?'open':'closed'}"></div>
        <div class="sess-card-name" style="color:${isOpen?'var(--white)':'var(--text-dim)'}">${sess.emoji} ${sess.name}</div>
        <div class="sess-card-hours">${pad(sess.start)}h00 → ${pad(sess.end)}h00</div>
        ${isOpen?`<div class="mono" style="font-size:10px;color:var(--text-dim)">Ferme dans <span style="color:var(--gold)">${Math.floor(timeLeft/60)}h${pad(timeLeft%60)}m</span></div>`:''}
        ${sess.allowed?`<div class="sess-allowed-badge">✅ AUTORISÉE</div>`:`<div class="mono" style="font-size:9px;color:var(--text-dim);margin-top:6px;letter-spacing:1px">hors plan</div>`}
      </div>`;
    }).join('');
  }

  const hsMini=document.getElementById('homeSessionMini');
  if(hsMini){
    hsMini.innerHTML=SESSIONS.map(sess=>{
      const isOpen=!isWeekend&&totalMin>=sess.start*60&&totalMin<sess.end*60;
      return`<div style="padding:8px 10px;border:1px solid ${isOpen?(sess.allowed?'var(--green-border)':'var(--border)'):'var(--border)'};background:${isOpen?'rgba(46,204,113,.04)':'transparent'};opacity:${isOpen?1:.5}">
        <div style="font-family:'Cinzel',serif;font-size:11px;color:${isOpen?'var(--white)':'var(--text-dim)'}">${sess.emoji} ${sess.name}</div>
        <div class="mono" style="font-size:10px;color:var(--text-dim)">${pad(sess.start)}h→${pad(sess.end)}h</div>
      </div>`;
    }).join('');
  }

  // Next session
  if(isWeekend){
    // Calculate time until Monday 02h00
    const now2 = new Date();
    const parisFmt = new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Paris',weekday:'long',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(now2);
    const getP = (t) => parisFmt.find(p=>p.type===t)?.value||'0';
    const dowNow = getP('weekday'); // Saturday or Sunday
    const hNow = parseInt(getP('hour'))%24;
    const mNow = parseInt(getP('minute'));
    // Minutes until next Monday 02h00
    let daysUntilMon = dowNow === 'Saturday' ? 2 : 1; // Sun=1 day away, Sat=2
    let minsUntilMon = daysUntilMon*24*60 - (hNow*60+mNow) + 2*60; // +2h for 02h00
    const wh = Math.floor(minsUntilMon/60);
    const wm = minsUntilMon%60;
    const countdownStr = `Dans ${wh}h ${pad(wm)}min`;
    const hns=document.getElementById('homeNextSession'); if(hns) hns.textContent='🌏 Asian.KZ — Lundi 02h00';
    const hnc=document.getElementById('homeNextCountdown'); if(hnc) hnc.textContent=countdownStr;
    const ns=document.getElementById('nextSessionLabel'); if(ns) ns.textContent='🌏 Asian.KZ — Lundi 02h00';
    const nc=document.getElementById('nextSessionCountdown'); if(nc) nc.textContent=countdownStr;
  } else if(inAllowed){
    const ns=document.getElementById('nextSessionLabel'); if(ns) ns.textContent='Tu es en session autorisée ✅';
    const nc=document.getElementById('nextSessionCountdown'); if(nc) nc.textContent='';
    const hns=document.getElementById('homeNextSession'); if(hns) hns.textContent='En session ✅';
    const hnc=document.getElementById('homeNextCountdown'); if(hnc) hnc.textContent='';
  } else {
    const allowed=SESSIONS.filter(s=>s.allowed);
    let next=null,minWait=Infinity;
    allowed.forEach(sess=>{ let w=sess.start*60-totalMin; if(w<=0)w+=24*60; if(w<minWait){minWait=w;next=sess;} });
    if(next){
      const wh=Math.floor(minWait/60),wm=minWait%60;
      const ns=document.getElementById('nextSessionLabel'); if(ns) ns.textContent=`${next.emoji} ${next.name} — ${pad(next.start)}h00`;
      const nc=document.getElementById('nextSessionCountdown'); if(nc) nc.textContent=`Dans ${wh}h ${pad(wm)}min`;
      const hns=document.getElementById('homeNextSession'); if(hns) hns.textContent=`${next.emoji} ${next.name} — ${pad(next.start)}h00`;
      const hnc=document.getElementById('homeNextCountdown'); if(hnc) hnc.textContent=`Dans ${wh}h ${pad(wm)}min`;
    }
  }
}

// Clock ticks every second (time only)
// Status updates every 30s (stable, no flicker possible)
updateClock();
setInterval(updateClock, 1000);
// Delay first updateStatus to ensure DOM is ready
setTimeout(()=>{ updateStatus(); setInterval(updateStatus, 30000); }, 500);

// ============================================================
// FEAR & GREED
// ============================================================
let fgLoaded=false;
async function loadFearGreed(){
  if(fgLoaded)return;
  try{
    const res=await fetch('https://api.alternative.me/fng/?limit=1');
    const data=await res.json();
    const val=parseInt(data.data[0].value);
    const cls=data.data[0].value_classification;
    const ts=new Date(data.data[0].timestamp*1000);
    const M=['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
    const dateStr=`Mis à jour le ${ts.getDate()} ${M[ts.getMonth()]} ${ts.getFullYear()}`;
    const color=val<=24?'#c0392b':val<=44?'#e67e22':val<=55?'#f1c40f':val<=74?'#27ae60':'#c9a84c';
    let signal='';
    if(val<=24)signal=`⚠️ <strong style="color:#c0392b">Peur Extrême (${val})</strong><br>Marché en panique. Zone d'accumulation potentielle.`;
    else if(val<=44)signal=`😟 <strong style="color:#e67e22">Peur (${val})</strong><br>Vendeurs dominants. Favorise les setups short.`;
    else if(val<=55)signal=`😐 <strong style="color:#f1c40f">Neutre (${val})</strong><br>Marché indécis. Reste sur tes niveaux.`;
    else if(val<=74)signal=`😊 <strong style="color:#27ae60">Avidité (${val})</strong><br>Momentum haussier. Favorise les longs.`;
    else signal=`🔥 <strong style="color:#c9a84c">Avidité Extrême (${val})</strong><br>Euphorie. Prudence sur les longs.`;
    const fv=document.getElementById('fgValue'); if(fv){fv.textContent=val;fv.style.color=color;}
    const fl=document.getElementById('fgLabel'); if(fl){fl.textContent=cls.toUpperCase();fl.style.color=color;}
    const fs=document.getElementById('fgSignal'); if(fs) fs.innerHTML=signal;
    const fd=document.getElementById('fgDate'); if(fd) fd.textContent=dateStr;
    drawGauge('fgGauge',val,color,190);
    const hv=document.getElementById('homeFgVal'); if(hv){hv.textContent=val;hv.style.color=color;}
    const hl=document.getElementById('homeFgLbl'); if(hl){hl.textContent=cls.toUpperCase();hl.style.color=color;}
    const hs2=document.getElementById('homeFgSignal'); if(hs2) hs2.innerHTML=signal;
    const hd=document.getElementById('homeFgDate'); if(hd) hd.textContent=dateStr;
    drawGauge('homeFgGauge',val,color,120);
    fgLoaded=true;
  }catch(e){
    ['fgValue','homeFgVal'].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent='?';});
    ['fgSignal','homeFgSignal'].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent='API indisponible.';});
    drawGauge('fgGauge',50,'#7a6230',190);
    drawGauge('homeFgGauge',50,'#7a6230',120);
  }
}
function drawGauge(canvasId,val,color,size){
  const canvas=document.getElementById(canvasId); if(!canvas)return;
  const ctx=canvas.getContext('2d');
  const cx=size/2,cy=size*0.63,r=size*0.4;
  ctx.clearRect(0,0,size,size);
  ctx.beginPath();ctx.arc(cx,cy,r,Math.PI,2*Math.PI);ctx.strokeStyle='#1c1c22';ctx.lineWidth=size*0.07;ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,r,Math.PI,Math.PI+(val/100)*Math.PI);ctx.strokeStyle=color;ctx.lineWidth=size*0.07;ctx.lineCap='round';ctx.stroke();
  const angle=Math.PI+(val/100)*Math.PI;
  ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+(r-size*0.1)*Math.cos(angle),cy+(r-size*0.1)*Math.sin(angle));ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,size*0.04,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
}
loadFearGreed();
