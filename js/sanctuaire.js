// SANCTUAIRE
// ============================================================
const MOOD_DATA={
  sl:{title:'Tu as pris un SL.',text:'C\'est le coût de faire du business. Chaque trader professionnel sur terre prend des SL tous les jours. Ce n\'est pas un échec — c\'est la preuve que tu as respecté ton plan et protégé ton capital. Un SL respecté est une victoire sur toi-même.',actions:['J\'ai respecté mon SL ✓','Je reprends le contrôle ✓','Je passe à l\'étape suivante ✓']},
  frustrated:{title:'Tu es frustré.',text:'La frustration vient de l\'écart entre ce que tu attendais et ce qui s\'est passé. Mais le marché ne te doit rien — et toi, tu ne lui dois rien non plus. Pose cette émotion ici. Elle n\'a pas sa place sur les prochains trades.',actions:['Je pose la frustration ✓','Je respire ✓','Je continue ✓']},
  angry:{title:'Tu es en colère.',text:'La colère est l\'ennemie numéro 1 de ton capital. Un trade pris en colère est un trade perdu d\'avance. Le marché ne sait même pas que tu existes — il ne t\'en veut pas. Pose le clavier. Respire. Reviens quand tu es prêt.',actions:['Je pose le clavier ✓','Je ne retrade pas maintenant ✓','Je respire d\'abord ✓']},
  sad:{title:'Tu es découragé.',text:'Le découragement arrive à tous les traders, même aux meilleurs. Ce n\'est pas ta valeur en tant que personne. C\'est du bruit statistique sur une longue carrière. Une série de SL ne définit pas ton avenir en trading.',actions:['C\'est du bruit statistique ✓','Je continue quand même ✓','Je fais confiance au process ✓']},
  fomo:{title:'Tu as eu FOMO.',text:'Le FOMO est l\'un des pièges les plus coûteux du trading. Le trade que tu as manqué n\'est pas le dernier. Il y en aura des centaines d\'autres. Un setup que tu n\'as pas pris ne peut pas te faire perdre. Rappelle-toi : la patience est ta position la plus rentable.',actions:['Il y aura d\'autres setups ✓','Je ne poursuis pas le marché ✓','Je respecte mes règles ✓']},
  calm:{title:'Tu es déjà calme.',text:'Parfait. Tu es dans le bon état d\'esprit. Utilise ce sanctuaire pour ancrer cet équilibre, pour écrire ce que tu as appris, et pour repartir plus solide encore.',actions:['Je suis prêt ✓','Je reste ancré ✓']}
};

const ERROR_DATA={
  fomo:{title:'FOMO',lesson:'Avant chaque trade : est-ce que ce setup existait il y a 5 minutes ? Si non, c\'est du FOMO. Le marché créera toujours un autre setup. Ta règle : si tu le "chasses", tu ne le prends pas.'},
  revenge:{title:'Revenge trade',lesson:'Après un SL, tu es en mode survie — pas en mode trading. Ton cerveau veut récupérer, pas analyser. Règle absolue : après un SL, minimum 15 minutes de pause avant de regarder les charts à nouveau.'},
  hors_zone:{title:'Hors zone / POI',lesson:'Sans zone définie sur H4 ou M15, tu tires dans le vide. Aucun setup ne vaut quelque chose sans une zone. La prochaine fois : if no zone, no trade. Point.'},
  hors_session:{title:'Hors session',lesson:'Tu n\'es autorisé qu\'entre 09h-12h et 14h-18h. En dehors, la liquidité est faible et les mouvements erratiques. Ferme TradingView en dehors de ces fenêtres si nécessaire.'},
  no_confirm:{title:'Pas de confirmation',lesson:'La confirmation M1 existe pour une raison : elle filtre les faux signaux. Sans clôture ou engulfing, c\'est une intuition, pas un setup. Intuition ≠ edge.'},
  mauvais_biais:{title:'Mauvais biais directionnel',lesson:'Trader contre le biais H4, c\'est nager à contre-courant. Avant toute entrée : quel est le biais H4 ? Est-ce que mon trade va dans ce sens ? Si non, passe ton tour.'},
  over_risk:{title:'Risque trop élevé',lesson:'Quand tu augmentes le risque, c\'est souvent pour "récupérer" ou parce que tu es "sûr". Les deux sont des drapeaux rouges. Ton risque est fixe : 1R maximum, zone selon drawdown. Ce n\'est pas négociable.'},
  impatient:{title:'Impatience',lesson:'L\'impatience te fait entrer trop tôt, souvent avant la confirmation, parfois avant même que le prix soit en zone. Rappelle-toi : le marché sera encore là dans 5 minutes. Ton setup aussi.'},
  greedy:{title:'Trop gourmand',lesson:'Tu as déplacé ton SL, tu n\'as pas pris TP1, tu as ajouté en position ? La gourmandise annule les trades qui auraient été gagnants. Ton plan TP1/TP2/TP3 existe pour que tu n\'aies pas à décider dans le feu de l\'action.'},
  overtrade:{title:'Overtrade',lesson:'Trop de trades = bruit. Ton edge se dilue. Si tu prends plus de 3 trades par jour, quelque chose ne va pas. Moins de trades, plus de patience, meilleure sélection.'},
  no_sl:{title:'SL mal placé',lesson:'Un SL sous la structure protège ton capital. Un SL "au hasard" ou trop serré crée des sorties prématurées. Règle : le SL doit être logique, pas pratique. Sous le swing low, au-dessus du swing high — pas à un rond chiffre.'},
  emotions:{title:'État émotionnel compromis',lesson:'Tu tradais fatigué, énervé, ou distrait. Le cerveau émotionnel prend le dessus sur le cerveau analytique. Avant chaque session : comment je me sens vraiment ? Si la réponse n\'est pas "calme et concentré", le marché peut attendre.'}
};

let sancCompletedSteps=new Set();

function selectMood(el,mood){
  document.querySelectorAll('.mood-btn').forEach(b=>b.classList.remove('selected'));
  el.classList.add('selected');
  const data=MOOD_DATA[mood];
  if(!data)return;
  const resp=document.getElementById('moodResponse');
  const title=document.getElementById('moodCardTitle');
  const text=document.getElementById('moodCardText');
  const actions=document.getElementById('moodCardActions');
  if(!resp)return;
  title.textContent=data.title;
  text.textContent=data.text;
  actions.innerHTML=data.actions.map((a,i)=>`<span class="mood-action-pill" onclick="markAction(this,${i})">${a}</span>`).join('');
  resp.classList.add('visible');
  setTimeout(()=>resp.scrollIntoView({behavior:'smooth',block:'nearest'}),100);
  sancCompletedSteps.add('mood');
  checkResolve();
}

function markAction(el){
  el.classList.add('done');
}

function selectError(el,key){
  el.classList.toggle('selected');
  const selected=[...document.querySelectorAll('.audit-chip.selected')];
  const resp=document.getElementById('auditResponse');
  if(!resp)return;
  if(!selected.length){resp.classList.remove('visible');return;}
  const lessons=selected.map(c=>{
    const k=c.getAttribute('onclick').match(/'(\w+)'/)?.[1];
    const d=ERROR_DATA[k];
    return d?`<div style="margin-bottom:14px"><strong style="color:var(--white);font-family:'Cinzel',serif;font-size:12px;letter-spacing:1px">${d.title}</strong><br>${d.lesson}</div>`:'';
  }).filter(Boolean).join('<div style="height:1px;background:var(--border);margin:10px 0"></div>');
  resp.innerHTML=lessons;
  resp.classList.add('visible');
  sancCompletedSteps.add('error');
  checkResolve();
}

function checkResolve(){
  const journal=document.getElementById('sancJournal');
  const hasJournal=journal&&journal.value.trim().length>10;
  const hasMood=sancCompletedSteps.has('mood');
  const hasError=sancCompletedSteps.has('error');
  const hasBreath=breathCycleCount>=1;
  const card=document.getElementById('resolveCard');
  if(card&&(hasMood||hasError||hasBreath||hasJournal)){
    card.classList.add('visible');
  }
}

// Mantras
const MANTRAS=[
  '« Je ne cherche pas à avoir raison. Je laisse le marché me donner raison. »',
  '« Un SL respecté est une victoire sur soi-même. »',
  '« La patience est ma position la plus rentable. »',
  '« Je ne trade pas le passé. Je trade ce qui est devant moi. »',
  '« Le plan existe pour les moments où je ne pense pas clairement. »',
  '« La discipline d\'aujourd\'hui est le profit de demain. »',
  '« Un trade que je ne prends pas ne peut pas me faire perdre. »',
  '« Le marché n\'est pas mon ennemi. Mon ego l\'est. »',
  '« Je maîtrise ce que je peux maîtriser. Le reste n\'est pas mon problème. »',
  '« Chaque SL m\'enseigne quelque chose. Chaque TP me prouve quelque chose. »',
  '« Le meilleur trade est parfois l\'absence de trade. »',
  '« Que tu gères 100€ ou 100 000€, la discipline reste identique. »',
  '« Le temple récompense les patients. »',
  '« Je ne suis pas mon dernier trade. Je suis la somme de mes décisions. »',
  '« Après la tempête, le calme. Après le SL, la clarté. »',
  '« Ce trade perdu est une leçon achetée. Assure-toi d\'en tirer le prix. »',
  '« Ferme les charts. Reviens demain avec des yeux neufs. »',
];
let mantraIdx=Math.floor(Math.random()*MANTRAS.length);
function renderMantras(){
  const el=document.getElementById('mantraCurrent');
  const cnt=document.getElementById('mantraCounter');
  if(el)el.textContent=MANTRAS[mantraIdx];
  if(cnt)cnt.textContent=`${mantraIdx+1} / ${MANTRAS.length}`;
}
function nextMantra(){mantraIdx=(mantraIdx+1)%MANTRAS.length;fadeMantra();}
function prevMantra(){mantraIdx=(mantraIdx-1+MANTRAS.length)%MANTRAS.length;fadeMantra();}
function shuffleMantra(){mantraIdx=Math.floor(Math.random()*MANTRAS.length);fadeMantra();}
function fadeMantra(){
  const el=document.getElementById('mantraCurrent');
  if(!el)return;
  el.style.opacity='0';
  setTimeout(()=>{renderMantras();el.style.opacity='1';},300);
}

// Breathing 4-7-4
let breathPhase='idle',breathTimer=null,breathTick=0,breathCycleCount=0;
function startBreath(){
  if(breathPhase!=='idle')return;
  runBreathPhase('inhale',4);
}
function runBreathPhase(phase,duration){
  breathPhase=phase;
  const ring=document.getElementById('breathRing');
  const lbl=document.getElementById('breathLabel');
  const cnt=document.getElementById('breathCount');
  const inst=document.getElementById('breathInstruction');
  const labels={inhale:'INSPIRE',hold:'RETIENS',exhale:'EXPIRE'};
  const instrs={inhale:'Inspire profondément par le nez...',hold:'Retiens — reste immobile...',exhale:'Expire lentement par la bouche...'};
  if(ring)ring.className='breath-ring '+phase;
  if(lbl)lbl.textContent=labels[phase]||'';
  if(inst)inst.textContent=instrs[phase]||'';
  breathTick=duration;
  if(cnt)cnt.textContent=breathTick;
  clearInterval(breathTimer);
  breathTimer=setInterval(()=>{
    breathTick--;
    if(cnt)cnt.textContent=Math.max(0,breathTick);
    if(breathTick<=0){
      clearInterval(breathTimer);
      if(phase==='inhale')runBreathPhase('hold',7);
      else if(phase==='hold')runBreathPhase('exhale',4);
      else{
        breathCycleCount++;
        const cc=document.getElementById('breathCycles');
        if(cc)cc.textContent=breathCycleCount;
        breathPhase='idle';
        if(ring)ring.className='breath-ring';
        if(lbl)lbl.textContent=breathCycleCount>=3?'BIEN FAIT 🏯':'CYCLE\nCOMPLET';
        if(cnt)cnt.textContent='';
        if(inst)inst.textContent=breathCycleCount>=3?'3 cycles atteints — tu peux continuer':'Clique pour un autre cycle';
        if(breathCycleCount>=1){sancCompletedSteps.add('breath');checkResolve();}
      }
    }
  },1000);
}

// Journal auto-save
const sancJournalEl=document.getElementById('sancJournal');
if(sancJournalEl){
  sancJournalEl.value=localStorage.getItem('ttt_sanc_journal')||'';
  sancJournalEl.addEventListener('input',()=>{
    localStorage.setItem('ttt_sanc_journal',sancJournalEl.value);
    const st=document.getElementById('sancSaveStatus');
    if(st){st.textContent='✅ Sauvegardé';setTimeout(()=>st.textContent='Sauvegarde auto',1500);}
    if(sancJournalEl.value.trim().length>10){sancCompletedSteps.add('journal');checkResolve();}
  });
}
function clearSancJournal(){
  if(!confirm('Effacer le journal ?'))return;
  if(sancJournalEl)sancJournalEl.value='';
  localStorage.removeItem('ttt_sanc_journal');
}

// Reset sanctuaire on page load
function resetSanc(){
  sancCompletedSteps=new Set();
  document.querySelectorAll('.mood-btn').forEach(b=>b.classList.remove('selected'));
  document.querySelectorAll('.audit-chip').forEach(c=>c.classList.remove('selected'));
  document.getElementById('moodResponse')?.classList.remove('visible');
  document.getElementById('auditResponse')?.classList.remove('visible');
  document.getElementById('resolveCard')?.classList.remove('visible');
  breathPhase='idle';breathCycleCount=0;
  clearInterval(breathTimer);
  const ring=document.getElementById('breathRing');
  if(ring)ring.className='breath-ring';
  const lbl=document.getElementById('breathLabel');
  if(lbl)lbl.textContent='APPUIE\nPOUR\nCOMMENCER';
  const cnt=document.getElementById('breathCount');
  if(cnt)cnt.textContent='';
  const cc=document.getElementById('breathCycles');
  if(cc)cc.textContent='0';
  renderMantras();
}

// ============================================================
// STATS PAR PÉRIODE

// Mark sanctuaire visit
if(document.querySelector('.nav-link[onclick="gotoPage(\'sanctuaire\')"]')){
  document.querySelector('.nav-link[onclick="gotoPage(\'sanctuaire\')"]').addEventListener('click',()=>{
    localStorage.setItem('ttt_sanc_visited','1');
  });
}

// ============================================================
// SPLASH SCREEN
