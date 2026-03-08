// MODAL
// ============================================================
let currentModalId=null;
function openModal(id){
  const t=trades.find(tr=>String(tr.id)===String(id));if(!t)return;
  currentModalId=id;
  document.getElementById('modalTitle').textContent=`${t.asset} — ${t.date} — ${t.setup}`;
  const pois=[t.poi1,t.poi2].filter(Boolean).join(' + ')||'—';
  document.getElementById('modalBody').innerHTML=`
    <div class="modal-meta">
      <span class="mmeta">${t.date}</span><span class="mmeta" style="color:var(--gold)">${t.asset}</span>
      <span class="mmeta">${t.session}</span><span class="mmeta" style="color:var(--gold)">${t.setup}</span>
      <span class="mmeta">${pois}</span>
      <span class="mmeta" style="color:${t.dir==='LONG'?'var(--green)':'var(--red)'}">${t.dir}</span>
      <span class="mmeta" style="color:${t.result==='SL'?'var(--red)':t.result==='BE'?'var(--text-dim)':'var(--green)'}">${t.result}</span>
      <span class="mmeta">${t.gain>=0?'+':''}${t.gain}R</span>
      <span class="mmeta">Plan: <span style="color:${t.plan==='OUI'?'var(--green)':'var(--red)'}">${t.plan}</span></span>
    </div>
    <div style="margin-bottom:20px">
      <div class="ctitle" style="margin-bottom:10px">📸 Screenshots</div>
      <div class="screens-grid">
        ${['htf','mtf','ltf'].map(tf=>`
          <div>
            <div class="mono" style="font-size:9px;letter-spacing:2px;color:var(--gold-dim);margin-bottom:5px;text-align:center">${tf.toUpperCase()}</div>
            <div class="screen-slot" id="slot_${tf}" onclick="triggerUpload('${tf}')">
              ${t.screens[tf]?`<img src="${t.screens[tf]}" alt="${tf}"><div class="slot-overlay"><button class="slot-del" onclick="removeScreen(event,'${tf}')">Suppr.</button></div>`:`<div class="screen-slot-lbl">${tf.toUpperCase()}</div><div style="font-size:18px;opacity:.25">📷</div>`}
            </div>
            <input type="file" class="screen-file-input" id="file_${tf}" accept="image/*" onchange="uploadScreen('${tf}',this)">
          </div>`).join('')}
      </div>
    </div>
    <div class="comments-grid">
      <div class="comment-section"><div style="font-size:16px;margin-bottom:4px">⚡</div><div class="comment-label">Entry Confluences</div><textarea class="ftxt" id="cEntry" rows="4" placeholder="Confluences, sweep, BOS, OB...">${t.comments.entry||''}</textarea></div>
      <div class="comment-section"><div style="font-size:16px;margin-bottom:4px">🎛️</div><div class="comment-label">Trade Management</div><textarea class="ftxt" id="cManagement" rows="4" placeholder="Gestion BE, TP partiels...">${t.comments.management||''}</textarea></div>
      <div class="comment-section"><div style="font-size:16px;margin-bottom:4px">🧠</div><div class="comment-label">Emotions Involved</div><textarea class="ftxt" id="cEmotions" rows="4" placeholder="FOMO, peur, confiance...">${t.comments.emotions||''}</textarea></div>
      <div class="comment-section"><div style="font-size:16px;margin-bottom:4px">🔑</div><div class="comment-label">Key Lessons</div><textarea class="ftxt" id="cLessons" rows="4" placeholder="Leçon principale...">${t.comments.lessons||''}</textarea></div>
    </div>`;
  document.getElementById('modalOverlay').classList.add('open');
}
function triggerUpload(tf){document.getElementById(`file_${tf}`).click();}
function uploadScreen(tf,input){
  if(!input.files[0])return;
  const reader=new FileReader();
  reader.onload=e=>{const t=trades.find(tr=>String(tr.id)===String(currentModalId));if(!t)return;t.screens[tf]=e.target.result;save();const slot=document.getElementById(`slot_${tf}`);slot.innerHTML=`<img src="${e.target.result}" alt="${tf}"><div class="slot-overlay"><button class="slot-del" onclick="removeScreen(event,'${tf}')">Suppr.</button></div>`;};
  reader.readAsDataURL(input.files[0]);
}
function removeScreen(ev,tf){ev.stopPropagation();const t=trades.find(tr=>String(tr.id)===String(currentModalId));if(!t)return;t.screens[tf]=null;save();document.getElementById(`slot_${tf}`).innerHTML=`<div class="screen-slot-lbl">${tf.toUpperCase()}</div><div style="font-size:18px;opacity:.25">📷</div>`;}
function saveModal(){
  const t=trades.find(tr=>String(tr.id)===String(currentModalId));if(!t)return;
  t.comments.entry=document.getElementById('cEntry').value;
  t.comments.management=document.getElementById('cManagement').value;
  t.comments.emotions=document.getElementById('cEmotions').value;
  t.comments.lessons=document.getElementById('cLessons').value;
  try { localStorage.setItem('ttt_trades_v3', JSON.stringify(trades)); } catch(e) {}
  const btn=document.getElementById('modalSaveBtn');
  btn.textContent='✅ Sauvegardé !';setTimeout(()=>btn.textContent='💾 Sauvegarder',2000);
}
function closeModal(e){if(e.target===document.getElementById('modalOverlay'))closeModalDirect();}
function closeModalDirect(){document.getElementById('modalOverlay').classList.remove('open');currentModalId=null;}

// ============================================================
