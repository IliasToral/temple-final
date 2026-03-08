// CALCULATEUR
// ============================================================
function setRisk(v){document.getElementById('calcRisk').value=v;syncRiskBtns();calcPosition();}
function syncRiskBtns(){const v=parseFloat(document.getElementById('calcRisk').value);document.querySelectorAll('.risk-btn').forEach(b=>b.classList.toggle('active',parseFloat(b.dataset.r)===v));}
function calcPosition(){
  const capital=parseFloat(document.getElementById('calcCapital').value)||0;
  const riskPct=parseFloat(document.getElementById('calcRisk').value)||1;
  const slPips=parseFloat(document.getElementById('calcSL').value)||20;
  const asset=document.getElementById('calcAsset').value;
  const riskEur=capital*riskPct/100;
  let lotSize,pipValPerLot,lotLabel;
  if(asset==='GOLD'){pipValPerLot=100*0.01;lotSize=riskEur/(slPips*pipValPerLot);lotLabel=lotSize.toFixed(2)+' lot';}
  else{pipValPerLot=1*1;lotSize=riskEur/(slPips*pipValPerLot);lotLabel=lotSize.toFixed(4)+' BTC';}
  const pipValue=(lotSize*pipValPerLot).toFixed(2);
  const s=(id,v,c)=>{const e=document.getElementById(id);if(e){e.textContent=v;if(c)e.style.color=c;}};
  s('rEuros',riskEur.toFixed(2)+' €','');
  s('rLot',lotLabel,'');
  s('rPip',pipValue+' € / pip','');
  let zl,zc;
  if(riskPct<=0.25){zl='NOIRE ⬛';zc='#8a8070';}
  else if(riskPct<=0.5){zl='ROUGE 🟥';zc='var(--red)';}
  else if(riskPct<=0.75){zl='ORANGE 🟧';zc='var(--orange)';}
  else{zl='VERTE 🟩';zc='var(--green)';}
  const rz=document.getElementById('rZone');if(rz)rz.innerHTML=`<span class="mono" style="font-size:10px;color:${zc}">${zl}</span>`;
  const partEur=riskEur/3;
  const tp1=partEur*1,tp2=partEur*3,tp3=partEur*6;
  const rt=document.getElementById('rTargets');
  if(rt)rt.innerHTML=[{l:'TP1',r:'1R',g:tp1,cum:tp1,n:'TP1 seul'},{l:'TP2',r:'3R',g:tp2,cum:tp1+tp2,n:'TP1+TP2'},{l:'TP3',r:'6R+',g:tp3,cum:tp1+tp2+tp3,n:'TP1+TP2+TP3'}].map(t=>`
    <div style="text-align:center;padding:12px 6px;border:1px solid var(--border);background:var(--panel2)">
      <div class="mono" style="font-size:10px;color:var(--gold-dim);margin-bottom:3px">${t.l} · ${t.r}</div>
      <div style="font-family:'Cinzel',serif;font-size:16px;color:var(--green)">+${t.g.toFixed(2)}€</div>
      <div style="height:1px;background:var(--border);margin:5px 0"></div>
      <div class="mono" style="font-size:9px;color:var(--gold-dim);margin-bottom:2px">CUMULÉ</div>
      <div style="font-family:'Cinzel',serif;font-size:18px;color:var(--gold)">+${t.cum.toFixed(2)}€</div>
      <div class="mono" style="font-size:9px;color:var(--text-dim);margin-top:3px">${t.n}</div>
    </div>`).join('');
}

// ============================================================
