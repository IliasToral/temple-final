// FEAR & GREED
// ============================================================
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

    // Tools page
    const fv=document.getElementById('fgValue');if(fv){fv.textContent=val;fv.style.color=color;}
    const fl=document.getElementById('fgLabel');if(fl){fl.textContent=cls.toUpperCase();fl.style.color=color;}
    const fs=document.getElementById('fgSignal');if(fs)fs.innerHTML=signal;
    const fd=document.getElementById('fgDate');if(fd)fd.textContent=dateStr;
    drawGauge('fgGauge',val,color,190);

    // Home page
    const hv=document.getElementById('homeFgVal');if(hv){hv.textContent=val;hv.style.color=color;}
    const hl=document.getElementById('homeFgLbl');if(hl){hl.textContent=cls.toUpperCase();hl.style.color=color;}
    const hs=document.getElementById('homeFgSignal');if(hs)hs.innerHTML=signal;
    const hd=document.getElementById('homeFgDate');if(hd)hd.textContent=dateStr;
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
  const canvas=document.getElementById(canvasId);if(!canvas)return;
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

// ============================================================
