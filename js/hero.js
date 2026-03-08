// HERO IMMERSIF — particules dorées améliorées
// ============================================================
(function(){
  const hero=document.querySelector('.hero');
  if(!hero)return;
  // remove old particles
  hero.querySelectorAll('.hero-particle-old').forEach(p=>p.remove());
  for(let i=0;i<28;i++){
    const p=document.createElement('div');
    const s=Math.random()*2.5+.5;
    const dur=Math.random()*18+10;
    const delay=Math.random()*8;
    const opacity=Math.random()*.3+.04;
    p.style.cssText=`position:absolute;width:${s}px;height:${s}px;background:rgba(201,168,76,${opacity});border-radius:50%;top:${Math.random()*100}%;left:${Math.random()*100}%;animation:pf ${dur}s ease-in-out ${delay}s infinite alternate;pointer-events:none;z-index:0;`;
    hero.appendChild(p);
  }
})();

// ============================================================
// RECHERCHE DE TRADES
