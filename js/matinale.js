// MATINALE
// ============================================================
let matAsset='BTC';
let matData={};
const MAT_KEY='ttt_matinale_v1';
const MAT_HIST_KEY='ttt_matinale_hist_v1';

function initMatinale(){
  const today=new Date().toISOString().split('T')[0];
  const dateEl=document.getElementById('matDate');
  if(dateEl&&!dateEl.value)dateEl.value=today;
  updateMatDate();
  loadMatinale();
  // Open step 1 by default
  const s=document.getElementById('mstep-1');
  if(s&&!s.classList.contains('open'))s.classList.add('open');
}

function updateMatDate(){
  const v=document.getElementById('matDate')?.value||new Date().toISOString().split('T')[0];
  const d=new Date(v+'T12:00:00');
  const DAYS=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
  const MONTHS=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const el=document.getElementById('matDateDisplay');
  if(el)el.textContent=`${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function switchMatAsset(asset,btn){
  matAsset=asset;
  document.querySelectorAll('.mat-asset-tab').forEach(b=>b.classList.remove('active'));
  if(btn)btn.classList.add('active');
  loadMatinale();
}

function toggleMatStep(n){
  const el=document.getElementById('mstep-'+n);
  if(el)el.classList.toggle('open');
}

function selectMatOpt(btn,group,val,cls){
  const parent=document.getElementById('mopts-'+group);
  if(!parent)return;
  parent.querySelectorAll('.mat-opt').forEach(b=>{b.classList.remove('sel','sel-bear','sel-green');});
  btn.classList.add(cls);
  if(!matData[matAsset])matData[matAsset]={};
  matData[matAsset][group]=val;
  checkMatStep(getStepForGroup(group));
}

function toggleMatMulti(btn,group,val){
  if(!matData[matAsset])matData[matAsset]={};
  if(!matData[matAsset][group])matData[matAsset][group]=[];
  const arr=matData[matAsset][group];
  const idx=arr.indexOf(val);
  if(idx>-1){arr.splice(idx,1);btn.classList.remove('sel');}
  else{arr.push(val);btn.classList.add('sel');}
  checkMatStep(getStepForGroup(group));
}

function toggleMatNews(btn){
  btn.classList.toggle('active');
}

function getStepForGroup(g){
  const map={'daily-dir':1,'daily-mom':1,'h4-phase':2,'liq':3,'zones':4,'biais':6,'correl':7};
  return map[g]||1;
}

function checkMatStep(n){
  const filled=isStepFilled(n);
  const el=document.getElementById('mstep-'+n);
  const chk=document.getElementById('mcheck-'+n);
  if(el){el.classList.toggle('filled',filled);}
  if(chk)chk.textContent=filled?'✓':'—';
}

function isStepFilled(n){
  const d=matData[matAsset]||{};
  if(n===1)return !!(d['daily-dir']||document.getElementById('mtxt-daily')?.value.trim());
  if(n===2)return !!(d['h4-phase']||document.getElementById('mtxt-h4')?.value.trim());
  if(n===3)return !!(document.getElementById('mtxt-liq')?.value.trim());
  if(n===4)return !!(document.getElementById('mtxt-zones')?.value.trim());
  if(n===5)return !!(document.getElementById('mtxt-bull')?.value.trim()||document.getElementById('mtxt-bear')?.value.trim());
  if(n===6)return !!(d['biais']||document.getElementById('mtxt-biais')?.value.trim());
  if(n===7)return true; // optional
  return false;
}

function saveMatinale(){
  const date=document.getElementById('matDate')?.value||new Date().toISOString().split('T')[0];
  const snapshot={
    date,asset:matAsset,
    opts:matData[matAsset]||{},
    daily:document.getElementById('mtxt-daily')?.value||'',
    h4:document.getElementById('mtxt-h4')?.value||'',
    liq:document.getElementById('mtxt-liq')?.value||'',
    zones:document.getElementById('mtxt-zones')?.value||'',
    bull:document.getElementById('mtxt-bull')?.value||'',
    bear:document.getElementById('mtxt-bear')?.value||'',
    biais:document.getElementById('mtxt-biais')?.value||'',
    news:document.getElementById('mtxt-news')?.value||'',
  };
  localStorage.setItem(MAT_KEY+'-'+date+'-'+matAsset,JSON.stringify(snapshot));

  // Add to history
  let hist=JSON.parse(localStorage.getItem(MAT_HIST_KEY)||'[]');
  const idx=hist.findIndex(h=>h.date===date&&h.asset===matAsset);
  if(idx>-1)hist[idx]=snapshot; else hist.unshift(snapshot);
  hist=hist.slice(0,30);
  localStorage.setItem(MAT_HIST_KEY,JSON.stringify(hist));
  showToast('✅ Parchemin sauvegardé !');
}

function loadMatinale(){
  const date=document.getElementById('matDate')?.value||new Date().toISOString().split('T')[0];
  const raw=localStorage.getItem(MAT_KEY+'-'+date+'-'+matAsset);
  if(!raw)return;
  const s=JSON.parse(raw);
  if(!matData[matAsset])matData[matAsset]={};
  matData[matAsset]=s.opts||{};
  const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v||'';};
  set('mtxt-daily',s.daily);set('mtxt-h4',s.h4);set('mtxt-liq',s.liq);
  set('mtxt-zones',s.zones);set('mtxt-bull',s.bull);set('mtxt-bear',s.bear);
  set('mtxt-biais',s.biais);set('mtxt-news',s.news);
  [1,2,3,4,5,6,7].forEach(n=>checkMatStep(n));
}

function resetMatinale(){
  if(!confirm('Réinitialiser la matinale ?'))return;
  ['mtxt-daily','mtxt-h4','mtxt-liq','mtxt-zones','mtxt-bull','mtxt-bear','mtxt-biais','mtxt-news'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.value='';
  });
  document.querySelectorAll('.mat-opt').forEach(b=>b.classList.remove('sel','sel-bear','sel-green'));
  document.querySelectorAll('.mat-news-item').forEach(b=>b.classList.remove('active'));
  matData[matAsset]={};
  [1,2,3,4,5,6,7].forEach(n=>checkMatStep(n));
  document.getElementById('matSummaryWrap').style.display='none';
}

function generateMatSummary(){
  const d=matData[matAsset]||{};
  const daily=document.getElementById('mtxt-daily')?.value||'';
  const h4=document.getElementById('mtxt-h4')?.value||'';
  const liq=document.getElementById('mtxt-liq')?.value||'';
  const zones=document.getElementById('mtxt-zones')?.value||'';
  const bull=document.getElementById('mtxt-bull')?.value||'';
  const bear=document.getElementById('mtxt-bear')?.value||'';
  const biais_txt=document.getElementById('mtxt-biais')?.value||'';
  const news=document.getElementById('mtxt-news')?.value||'';
  const biais=d['biais']||'neutre';
  const date=document.getElementById('matDateDisplay')?.textContent||'';
  const assetLabel=matAsset==='BTC'?'Bitcoin (BTC/USD)':'Or (XAU/USD)';
  const biaisLabel=biais==='bull'?'🟢 BIAIS HAUSSIER':biais==='bear'?'🔴 BIAIS BAISSIER':'⬜ BIAIS NEUTRE';
  const biaisCls=biais==='bull'?'bull':biais==='bear'?'bear':'neutre';

  let body='';
  if(daily)body+=`📊 Daily\n${daily}\n\n`;
  if(h4)body+=`📐 Structure H4\n${h4}\n\n`;
  if(liq)body+=`💧 Liquidités\n${liq}\n\n`;
  if(zones)body+=`🗺️ Zones clés\n${zones}\n\n`;
  if(bull||bear){
    body+=`📈 Scénario haussier\n${bull||'—'}\n\n`;
    body+=`📉 Scénario baissier\n${bear||'—'}\n\n`;
  }
  if(news)body+=`📰 Macro / News\n${news}\n\n`;

  const wrap=document.getElementById('matSummaryWrap');
  if(!wrap)return;
  wrap.style.display='block';
  wrap.innerHTML=`<div class="mat-summary">
    <div class="mat-summary-title">🌅 ${assetLabel}</div>
    <div class="mat-summary-date">${date}</div>
    <div class="mat-summary-body">${body.trim()}</div>
    <div class="mat-summary-biais ${biaisCls}">${biaisLabel}</div>
    ${biais_txt?`<div style="font-size:15px;color:var(--text-dim);font-style:italic;margin-top:12px">"${biais_txt}"</div>`:''}
  </div>`;
  wrap.scrollIntoView({behavior:'smooth',block:'start'});
  saveMatinale();
}

function exportMatPDF(){
  generateMatSummary();

  const date=document.getElementById('matDateDisplay')?.textContent||'';
  const assetLabel=matAsset==='BTC'?'Bitcoin (BTC/USD)':'Or (XAU/USD)';
  const d=matData[matAsset]||{};
  const biais=d['biais']||'neutre';
  const biaisLabel=biais==='bull'?'Biais Haussier 📈':biais==='bear'?'Biais Baissier 📉':'Biais Neutre ➖';

  const get=id=>(document.getElementById(id)?.value||'').trim();
  const daily=get('mtxt-daily');
  const h4=get('mtxt-h4');
  const liq=get('mtxt-liq');
  const zones=get('mtxt-zones');
  const bull=get('mtxt-bull');
  const bear=get('mtxt-bear');
  const biais_txt=get('mtxt-biais');
  const news=get('mtxt-news');

  // Build clean text blocks — only filled sections
  let sections=[];
  if(daily)sections.push({title:'Daily',text:daily});
  if(h4)sections.push({title:'Structure H4',text:h4});
  if(liq)sections.push({title:'Liquidités',text:liq});
  if(zones)sections.push({title:'Zones clés',text:zones});
  if(bull)sections.push({title:'Scénario haussier',text:bull});
  if(bear)sections.push({title:'Scénario baissier',text:bear});
  if(news)sections.push({title:'News & Macro',text:news});
  if(biais_txt)sections.push({title:'Biais',text:biais_txt});

  const bodyHtml=sections.map(s=>`
    <div class="section">
      <div class="section-title">${s.title}</div>
      <div class="section-text">${s.text.replace(/\n/g,'<br>')}</div>
    </div>`).join('');

  const win=window.open('','_blank','width=800,height=900');
  win.document.write(`<!DOCTYPE html><html><head>
<meta charset="UTF-8">
<title>Matinale · ${assetLabel} · ${date}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Space+Mono&display=swap');
  *{margin:0;padding:0;box-sizing:border-box;}
  body{font-family:'Cormorant Garamond',serif;font-size:15pt;color:#1a1a1a;background:#fff;padding:40px 52px;line-height:1.9;}
  .header{border-bottom:2px solid #c9a84c;padding-bottom:18px;margin-bottom:32px;}
  .header-label{font-family:'Space Mono',monospace;font-size:8pt;letter-spacing:3px;color:#8a6828;text-transform:uppercase;margin-bottom:4px;}
  .header-title{font-family:'Cinzel',serif;font-size:22pt;font-weight:700;color:#1a1a1a;letter-spacing:2px;}
  .header-date{font-family:'Space Mono',monospace;font-size:9pt;color:#6a5a40;letter-spacing:1px;margin-top:6px;}
  .section{margin-bottom:24px;}
  .section-title{font-family:'Space Mono',monospace;font-size:8pt;letter-spacing:3px;color:#8a6828;text-transform:uppercase;margin-bottom:8px;padding-bottom:4px;border-bottom:1px solid #e8e0d0;}
  .section-text{font-size:13pt;color:#2a2a2a;line-height:2;}
  .biais{margin-top:28px;padding:12px 20px;border:1.5px solid #c9a84c;display:inline-block;font-family:'Cinzel',serif;font-size:13pt;letter-spacing:2px;color:#8a5e18;}
  .footer{margin-top:40px;padding-top:14px;border-top:1px solid #e0d8c8;font-family:'Space Mono',monospace;font-size:7pt;color:#b0a090;letter-spacing:2px;text-align:center;}
  @media print{body{padding:24px 36px;}@page{margin:1.5cm;}}
</style>
</head><body>
<div class="header">
  <div class="header-label">⛩ The Trader's Temple · Parchemin du Matin</div>
  <div class="header-title">${assetLabel}</div>
  <div class="header-date">${date}</div>
</div>
${bodyHtml}
<div class="biais">${biaisLabel}</div>
<div class="footer">THE TRADER'S TEMPLE · PARCHEMIN DU MATIN · ${date.toUpperCase()}</div>
<script>window.onload=function(){window.print();}<\/script>
</body></html>`);
  win.document.close();
}

function openMatHistory(){
  const wrap=document.getElementById('matHistoryWrap');
  if(!wrap)return;
  if(wrap.style.display==='block'){wrap.style.display='none';return;}
  const hist=JSON.parse(localStorage.getItem(MAT_HIST_KEY)||'[]');
  if(!hist.length){wrap.innerHTML='<div style="color:var(--text-dim);font-style:italic;padding:20px">Aucune matinale sauvegardée.</div>';wrap.style.display='block';return;}
  const biaisCls=b=>b==='bull'?'bull':b==='bear'?'bear':'neutre';
  const biaisLabel=b=>b==='bull'?'📈 Haussier':b==='bear'?'📉 Baissier':'➖ Neutre';
  wrap.innerHTML=`<div style="font-family:'Cinzel',serif;font-size:13px;color:var(--gold-dim);letter-spacing:2px;margin-bottom:14px">📚 HISTORIQUE DES PARCHEMINS</div>`+
    hist.map(s=>`<div style="padding:14px 18px;background:var(--panel);border:1px solid var(--border);margin-bottom:8px;display:flex;align-items:center;gap:16px;flex-wrap:wrap;cursor:pointer" onclick="loadHistEntry('${s.date}','${s.asset}')">
      <span style="font-family:'Space Mono',monospace;font-size:10px;color:var(--text-dim)">${s.date}</span>
      <span style="font-family:'Space Mono',monospace;font-size:9px;color:var(--gold)">${s.asset==='BTC'?'₿ BTC':'🪙 XAU'}</span>
      <span class="mat-summary-biais ${biaisCls(s.opts?.biais)}" style="font-size:8px;padding:3px 10px">${biaisLabel(s.opts?.biais)}</span>
      <span style="font-size:13px;color:var(--text-dim);font-style:italic;flex:1;min-width:120px">${(s.daily||'').substring(0,60)}...</span>
      <span style="font-family:'Space Mono',monospace;font-size:8px;color:var(--gold-dim)">CHARGER →</span>
    </div>`).join('');
  wrap.style.display='block';
}

function loadHistEntry(date,asset){
  document.getElementById('matDate').value=date;
  updateMatDate();
  matAsset=asset;
  document.querySelectorAll('.mat-asset-tab').forEach(b=>b.classList.remove('active'));
  document.querySelector(`.mat-asset-tab[onclick*="${asset}"]`)?.classList.add('active');
  loadMatinale();
  document.getElementById('matHistoryWrap').style.display='none';
  window.scrollTo({top:0,behavior:'smooth'});
}

// ============================================================
// NAV DROPDOWNS
