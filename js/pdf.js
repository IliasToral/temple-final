// PDF EXPORT
// ============================================================
function exportPDF(){
  if(!trades.length){showToast('❌ Aucun trade à exporter.');return;}
  const now=new Date();
  const months=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

  const wins=trades.filter(t=>!['SL','BE'].includes(t.result));
  const wr=Math.round(wins.length/trades.length*100);
  const totalR=trades.reduce((s,t)=>s+t.gain,0);
  const planOk=Math.round(trades.filter(t=>t.plan==='OUI').length/trades.length*100);
  const avgScore=Math.round(trades.map(t=>calcTradeScore(t)).reduce((a,b)=>a+b,0)/trades.length*10)/10;
  const lastCap=trades.filter(t=>t.capital>0).slice(-1)[0]?.capital||5000;

  const tradeRows=trades.map(t=>`
    <tr>
      <td>${t.date}</td>
      <td>${t.asset}</td>
      <td>${t.session}</td>
      <td>${t.setup}</td>
      <td style="color:${t.dir==='LONG'?'#1a9a52':'#c0392b'}">${t.dir}</td>
      <td style="color:${t.result==='SL'?'#c0392b':t.result==='BE'?'#888':'#1a9a52'}">${t.result}</td>
      <td style="color:${t.gain>=0?'#1a9a52':'#c0392b'}">${t.gain>=0?'+':''}${t.gain}R</td>
      <td>${t.plan==='OUI'?'✅':'❌'}</td>
      <td>${calcTradeScore(t)}/10</td>
      <td>${t.capital?t.capital.toFixed(0)+'€':'—'}</td>
    </tr>`).join('');

  const html=`<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>The Trader's Temple — Rapport</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box;}
  body{font-family:'Georgia',serif;color:#1a1208;background:#fff;padding:40px;}
  h1{font-size:28px;letter-spacing:3px;color:#a8782a;margin-bottom:4px;}
  .sub{font-size:12px;letter-spacing:2px;color:#9a9080;margin-bottom:32px;}
  .divider{height:1px;background:linear-gradient(90deg,#a8782a,transparent);margin:24px 0;}
  .kpis{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;margin-bottom:32px;}
  .kpi{text-align:center;padding:16px 8px;border:1px solid #ddd8cc;}
  .kpi-val{font-size:22px;font-weight:bold;color:#a8782a;margin-bottom:4px;}
  .kpi-lbl{font-size:11px;letter-spacing:1px;color:#9a9080;text-transform:uppercase;}
  table{width:100%;border-collapse:collapse;font-size:11px;}
  th{background:#f7f4ed;padding:8px 6px;text-align:left;font-size:11px;letter-spacing:1px;color:#9a9080;text-transform:uppercase;border-bottom:2px solid #ddd8cc;}
  td{padding:7px 6px;border-bottom:1px solid #ede8dc;}
  tr:nth-child(even) td{background:#faf8f4;}
  .footer{margin-top:32px;text-align:center;font-size:10px;color:#9a9080;letter-spacing:2px;}
  @media print{body{padding:20px;}}
</style></head><body>
<h1>⛩ THE TRADER'S TEMPLE</h1>
<div class="sub">RAPPORT D'ACTIVITÉ · ${months[now.getMonth()].toUpperCase()} ${now.getFullYear()} · EXPORTÉ LE ${now.toLocaleDateString('fr-FR')}</div>
<div class="kpis">
  <div class="kpi"><div class="kpi-val">${trades.length}</div><div class="kpi-lbl">Trades</div></div>
  <div class="kpi"><div class="kpi-val" style="color:${wr>=50?'#1a9a52':'#c0392b'}">${wr}%</div><div class="kpi-lbl">Winrate</div></div>
  <div class="kpi"><div class="kpi-val" style="color:${totalR>=0?'#1a9a52':'#c0392b'}">${totalR>=0?'+':''}${totalR.toFixed(1)}R</div><div class="kpi-lbl">Net P/L</div></div>
  <div class="kpi"><div class="kpi-val">${planOk}%</div><div class="kpi-lbl">Plan respecté</div></div>
  <div class="kpi"><div class="kpi-val">${avgScore}/10</div><div class="kpi-lbl">Score moy.</div></div>
  <div class="kpi"><div class="kpi-val">${lastCap.toFixed(0)}€</div><div class="kpi-lbl">Capital</div></div>
</div>
<div class="divider"></div>
<table>
  <thead><tr><th>Date</th><th>Actif</th><th>Session</th><th>Setup</th><th>Dir.</th><th>Résultat</th><th>Gain R</th><th>Plan</th><th>Score</th><th>Capital</th></tr></thead>
  <tbody>${tradeRows}</tbody>
</table>
<div class="divider"></div>
<div class="footer">THE TRADER'S TEMPLE · V2 · « La discipline crée la liberté. »</div>
</body></html>`;

  const win=window.open('','_blank');
  win.document.write(html);
  win.document.close();
  setTimeout(()=>{win.print();},500);
}

// ============================================================
// THEME TOGGLE
