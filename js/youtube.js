// AMBIANCE YOUTUBE — IFRAME API
// ============================================================
let ytPlayer=null;
let ytCurrentIdx=null;
let ytPlaying=false;
let ytFillInterval=null;
let ytAPIReady=false;

// Load YT IFrame API
(function(){
  const tag=document.createElement('script');
  tag.src='https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
})();

window.onYouTubeIframeAPIReady=function(){
  ytAPIReady=true;
  ytPlayer=new YT.Player('ytPlayer',{
    height:'0',width:'0',
    videoId:'',
    playerVars:{autoplay:0,controls:0,rel:0,modestbranding:1,loop:1},
    events:{
      onStateChange:function(e){
        // If video ended (shouldn't with loop, but just in case)
        if(e.data===YT.PlayerState.ENDED&&ytCurrentIdx!==null){
          ytPlayer.playVideo();
        }
      }
    }
  });
};

const YT_TRACKS=[
  {id:'6K7-SUkyZf8', label:'🌿 Nature 1'},
  {id:'oaExU0D1hB0', label:'🌊 Nature 2'},
  {id:'FULCBFlX3Eo', label:'⛩️ Temple'},
  {id:'bvMmeAs3Jyc', label:'🌙 Nuit'},
];

function switchYT(idx){
  if(!ytAPIReady||!ytPlayer)return;

  // Same track playing → pause/resume
  if(ytCurrentIdx===idx&&ytPlaying){
    ytPlayer.pauseVideo();
    ytPlaying=false;
    setTrackUI(idx,false);
    clearInterval(ytFillInterval);
    return;
  }

  // Same track paused → resume (no reload)
  if(ytCurrentIdx===idx&&!ytPlaying){
    ytPlayer.playVideo();
    ytPlaying=true;
    setTrackUI(idx,true);
    ytStartFill(idx);
    return;
  }

  // New track → load & play
  ytStopAll();
  ytCurrentIdx=idx;
  ytPlayer.loadVideoById({videoId:YT_TRACKS[idx].id,suggestedQuality:'small'});
  ytPlayer.playVideo();
  ytPlaying=true;
  setTrackUI(idx,true);
  ytStartFill(idx);
}

function setTrackUI(idx,playing){
  YT_TRACKS.forEach((_,i)=>{
    const el=document.getElementById('ytrack-'+i);
    const btn=document.getElementById('ybtn-'+i);
    if(el)el.classList.remove('playing');
    if(btn)btn.textContent='▶';
  });
  if(playing){
    const el=document.getElementById('ytrack-'+idx);
    const btn=document.getElementById('ybtn-'+idx);
    if(el)el.classList.add('playing');
    if(btn)btn.textContent='⏸';
  }
}

function ytStopAll(){
  clearInterval(ytFillInterval);
  if(ytPlayer&&ytAPIReady)ytPlayer.stopVideo();
  ytPlaying=false;
  ytCurrentIdx=null;
  YT_TRACKS.forEach((_,i)=>{
    const el=document.getElementById('ytrack-'+i);
    const btn=document.getElementById('ybtn-'+i);
    const fill=document.getElementById('yfill-'+i);
    if(el)el.classList.remove('playing');
    if(btn)btn.textContent='▶';
    if(fill)fill.style.width='0%';
  });
}

function ytStartFill(idx){
  clearInterval(ytFillInterval);
  const fill=document.getElementById('yfill-'+idx);
  if(!fill)return;
  let pct=0;
  const interval=200;
  const step=100/(60000/interval);
  ytFillInterval=setInterval(()=>{
    if(!ytPlaying){clearInterval(ytFillInterval);return;}
    pct+=step;
    if(pct>=100)pct=0;
    fill.style.width=pct+'%';
  },interval);
}

// ============================================================
// MATINALE
