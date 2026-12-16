'use strict';
(() => {
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const body=document.body, audio=$('#scoreAudio'), panel=$('#panel'), stage=$('#stage');
const portrait=matchMedia('(max-aspect-ratio: 4/5)');
const decks=[$('#a'),$('#b')], still=$('#still'), total=171.232667;
let it=false, lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
try{it=localStorage.getItem('beach-language')==='it';lowMotion=JSON.parse(localStorage.getItem('beach-calm'))??lowMotion}catch{}
const tr=s=>s.split('|')[+it]||s.split('|')[0];
const time=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
const pad=n=>String(n).padStart(2,'0'), clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function icon(button,name){button.querySelector('use').setAttribute('href','#i-'+name)}
function tag(name,value,cls){
 const e=document.createElement(name);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e
}
let timer, idle, atHome=true, finished=false, remote=null, playing=false, position=0, previous=0;
let current=-1, live=null, switching=null, power=0, screenOnly=false, locked=false, playToken=0;
const titles=['The Dive|L’immersione','Crystal Keys|Piano di vetro','Moonlit Bay|Baia di luna','Neon Coast|Costa al neon','The Crowd|La folla','Main Stage|Sul palco'];
// Each edit is [start on the score, source, in, out]. 55.55 + 5.61 lands at the first kick.
const cuts=[
 [0,1,0,14.78],[15,2,0,14.96],[30.5,3,0,14.96],[45.45,4,0,9.96],[55.55,5,0,9.96],[65.51,6,0,8.85],
 [74.18,2,2.52,10.43],[83.38,1,8.64,14.78],[90.8,3,7.56,14.94],[98.35,5,1.51,9.95],[105.83,6,.45,8.84],
 [115.08,2,4.76,14.94],[126.24,3,0,8.94],[135.62,4,2.1,9.96],[143.15,1,5.91,12.88],
 [150.64,5,0,9.96],[160.0,6,0,8.85],[169.28,1,6.53,8.2]
].map(([start,id,from,to])=>({start,id,from,to}));
cuts.forEach((s,i)=>{s.end=cuts[i+1]?.start||total;s.rate=(s.to-s.from)/(s.end-s.start);
 const bar=tag('i');bar.style.flexGrow=s.end-s.start;$('#cuts').append(bar);s.bar=bar});
const albumTracks=window.catalog.flatMap((album,index)=>album.tracks.map(t=>({...t,album:index})));
let album=0;
const bars=window.wave.map(h=>{const el=tag('i');el.style.height=Math.max(h,4)+'%';$('#wave').append(el);return el});
function notify(msg){
 $('#notice').textContent=tr(msg);$('#notice').hidden=false;clearTimeout(timer);
 timer=setTimeout(()=>$('#notice').hidden=true,3600)
}
function wake(){
 body.classList.remove('sleep');clearTimeout(idle);
 if(!atHome&&!finished&&playing&&!panel.open&&!document.activeElement?.matches(':focus-visible'))idle=setTimeout(()=>{
   if(!panel.open&&!atHome&&!finished&&playing&&!locked)body.classList.add('sleep')
 },3050);
}
function labels(){
 icon($('#toggle'),playing?'pause':'play');icon($('#scorePlay'),playing&&!remote?'pause':'play');
 $$('.sound').forEach(e=>icon(e,audio.muted?'muted':'volume'));
 $('#introFoot .sound span').textContent=tr(audio.muted?'Sound off|Audio off':'Sound on|Audio on');
 $('#fx').textContent=tr(lowMotion?'Enable effects|Attiva effetti':'Reduce motion|Riduci movimento');
 $('#scorePlay').title=tr(remote?'Return to soundtrack|Torna alla colonna sonora':'Play or pause|Riproduci o metti in pausa');
 $('#trackName').textContent=remote?.title||'Tonight We Come Alive';
 $('#albumName').textContent=remote?'Suno':'Piano Paradise';
 $('#chapterNumber').textContent=tr('Scene |Scena ')+pad(cuts[Math.max(0,current)].id)+' / 06';
 $('#chapterName').textContent=tr(titles[cuts[Math.max(0,current)].id-1]);
}
function translate(){
 document.documentElement.lang=it?'it':'en';
 $$('[data-tr]').forEach(n=>n.textContent=tr(n.dataset.tr));
 $$('[data-a]').forEach(n=>{n.title=tr(n.dataset.a);n.setAttribute('aria-label',n.title)});
 $('#lang').textContent=it?'EN':'IT';$('#lang2').textContent=it?'English':'Italiano';
 $('#search').placeholder=tr('Search songs|Cerca brani');$('#search').setAttribute('aria-label',$('#search').placeholder);
 $('#countLabel').textContent=albumTracks.length+tr(' songs on Suno| brani su Suno');
 $('#scenes').replaceChildren();
 titles.forEach((s,i)=>{
  const b=tag('button'),img=tag('img'),t=tag('span');img.alt='';img.loading='lazy';img.src='posters-'+(i+1)+'.jpg';
  t.append(tag('small',pad(i+1)),tr(s));b.append(img,t);b.onclick=()=>{close();jump(cuts[i].start,true)};
  $('#scenes').append(b)
 });
 labels();renderTracks();
}
function lang(){
 it=!it;try{localStorage.setItem('beach-language',it?'it':'en')}catch{}translate();close()
}
$('#lang').onclick=$('#lang2').onclick=lang;
$('#fx').onclick=()=>{
 lowMotion=!lowMotion;body.classList.toggle('lite',lowMotion);try{localStorage.setItem('beach-calm',JSON.stringify(lowMotion))}catch{}labels();
};
body.classList.toggle('lite',lowMotion);

// The local MP3 is the master clock. The independent timeline runs only for an embed or an unavailable MP3.
function fileFor(id){return (portrait.matches?'portrait-':'films-')+id+'.mp4'}
function source(v,id,preload='auto'){
 const path=fileFor(id);
 if(v.dataset.file!==path){
  v.pause();v.syncCut=-1;v.lastSync=-1000;v.dataset.file=path;v.preload=preload;v.muted=true;v.defaultMuted=true;v.playsInline=true;
  v.src=path;v.load()
 }else if(v.preload!==preload)v.preload=preload;
}
function needed(t){let i=0;while(i+1<cuts.length&&t>=cuts[i+1].start)i++;return i}
function select(i){
 current=i;labels();
 const s=cuts[i];
 $$('#scenes button').forEach((b,j)=>b.setAttribute('aria-current',j===s.id-1));
 still.hidden=true;
}
function show(v,idx,ms){
 if(live===v)return;
 const old=live;live=v;switching=null;
 if(old){old.className='outgoing';old.pause();old.reuse=ms+430}
 v.className='live';v.reuse=Infinity;
 still.hidden=true;$('#buffer').hidden=true;
}
function target(s){return clamp(s.from+(position-s.start)*s.rate,s.from,s.to)}
let loadingAt=0, lastLook=-1;
function renderFilm(ms){
 const idx=needed(position),s=cuts[idx];
 if(current!==idx){select(idx);loadingAt=0}
 const file=fileFor(s.id);
 let v=decks.find(d=>d.dataset.file===file);
 if(!v)v=decks.find(d=>d!==live);
 if(v!==live){
  if(!loadingAt)loadingAt=ms;
  switching=v;v.className='';source(v,s.id);
  if(v.error){
   if(still.hidden){still.src='posters-'+s.id+'.jpg';still.hidden=false;$('#buffer').hidden=true}
   return
  }
  if(ms-loadingAt>550)$('#buffer').hidden=false;
 }
 const local=target(s);
 if(v.readyState>=1&&!v.seeking&&Math.abs(v.currentTime-local)>(v===live&&playing ? .29 : .105)){
   // Seek once on entry, then let the decoder deliver a frame before correcting drift.
   const initial=v.syncCut!==idx;
   const drifting=v===live&&v.readyState>=2&&ms-(v.lastSync||-500)>(playing?680:95);
   if(initial||drifting){
     v.currentTime=Math.min(local,Math.max(0,v.duration-.05));v.lastSync=ms;v.syncCut=idx
   }
 }
 if(v.readyState>=2&&!v.seeking){
   if(v!==live){show(v,idx,ms);loadingAt=0;v.lastSync=ms;v.syncCut=idx}
   if(v===live){$('#buffer').hidden=true;still.hidden=true}
   const rate=clamp(s.rate+(local-v.currentTime)*.22,.55,1.6);
   if(Math.abs(v.playbackRate-rate)>.025)v.playbackRate=rate;
   if(playing&&v.paused&&!v.asking&&!v.ended&&!document.hidden){
    v.asking=true;v.play().catch(err=>{
     if(err.name==='NotAllowedError'){pause();notify('Tap Play to continue|Tocca Play per continuare')}
    }).finally(()=>{v.asking=false})
   }
   if(!playing&&!v.paused)v.pause();
 }
 if(v===live){
   const other=decks.find(d=>d!==v);
   if(ms>(other.reuse||0)){
     other.className='';
     const next=cuts[idx+1]||(remote?cuts[0]:null);
     if(next&&s.end-position<Math.max(6,(s.end-s.start)*.77)&&next.id!==s.id){
       source(other,next.id);
       if(other.readyState>=1&&!other.seeking&&Math.abs(other.currentTime-next.from)>.075)other.currentTime=next.from;
     }
   }
 }
 if(ms-lastLook>=30){
  lastLook=ms;
  const hand=window.filmPointer, zoom=lowMotion?1:1.021+(idx>5?.055:0)+power*.012;
  v.style.setProperty('--zoom',zoom);
  v.style.setProperty('--pan',lowMotion?'0px':(hand.x-.5)*Math.min(14,innerWidth*.015)+'px');
  v.style.setProperty('--tilt',lowMotion?'0px':(hand.y-.5)*Math.min(10,innerHeight*.015)+'px')
 }
}
function resetDecks(){
 for(const v of decks){v.pause();v.className='';v.reuse=0;v.lastSync=-1000}
 current=-1;live=switching=null;loadingAt=0;still.hidden=true;$('#buffer').hidden=true;
}
let lastTick=0;
function progress(force=false){
 if(!force&&Math.abs(position-lastTick)<.065)return;
 lastTick=position;
 const localTime=remote?audio.currentTime:position;
 $('#elapsed').textContent=time(position);$('#playTime').textContent=time(localTime);
 $('#seek').value=position;$('#playhead').value=localTime;
 $('#seek').setAttribute('aria-valuetext',time(position));
 for(const c of cuts)c.bar.style.setProperty('--part',clamp((position-c.start)/(c.end-c.start)*100,0,100)+'%');
 if(panel.open||force)bars.forEach((b,i)=>b.classList.toggle('played',i/bars.length<=localTime/total))
}
function frame(ms){
 const dt=previous?(ms-previous)/1000:0;previous=ms;
 if(!atHome&&!finished){
  if(playing){
   if(remote||screenOnly)position=(position+dt);
   else position=audio.currentTime;
   if(position>=total-.02||(!remote&&audio.ended&&!screenOnly)){
    if(remote){position=0;current=-1}else finish()
   }
  }
  if(!finished){
   const beat=!lowMotion&&!remote&&playing&&!screenOnly?(window.pulse[Math.floor(position*25)]||0)*.01:0;
   power+=(beat-power)*(beat>power?.62:.18);
   $('#radiance').style.opacity=power*.34;
   renderFilm(ms);progress()
  }
 }
 const underwater=position>8&&((cuts[current]?.id||0)<3||cuts[current]?.id===3&&position-cuts[current].start<3);
 window.seaFrame(ms,atHome,power,!lowMotion&&!finished&&(atHome||playing),underwater);
 requestAnimationFrame(frame)
}
function play(){
 if(finished||atHome){jump(0,true);return}
 const token=++playToken;
 playing=true;previous=0;
 if(!remote&&!screenOnly){
  audio.play().catch(e=>{
    if(token!==playToken||e.name==='AbortError')return;
    if(e.name==='NotAllowedError'){pause();notify('Tap Play for sound|Tocca Play per l’audio')}
    else{screenOnly=true;notify('Soundtrack unavailable|Colonna sonora non disponibile')}
  })
 }
 labels();wake()
}
function pause(){
 playToken++;playing=false;audio.pause();decks.forEach(d=>d.pause());labels();wake();
}
function toggle(){playing?pause():play()}
function jump(t,run=playing){
 if(atHome||finished){
  atHome=false;finished=false;body.classList.remove('cover','finished');previous=0;
 }
 position=clamp(t,0,total-.055);current=-1;
 if(!remote&&!screenOnly&&Math.abs(audio.currentTime-position)>.015)audio.currentTime=position;
 const cut=cuts[needed(position)];const v=decks.find(x=>x.dataset.file===fileFor(cut.id))||decks.find(x=>x!==live);
 source(v,cut.id);v.lastSync=-1000;v.syncCut=-1;
 if(run)play();else pause();progress(true);wake()
}
function finish(){
 finished=true;position=total;pause();$('#buffer').hidden=true;$('#radiance').style.opacity=0;
 body.classList.add('finished');progress(true)
}
function home(){
 close();stopStream();pause();atHome=true;finished=false;screenOnly=false;position=0;
 audio.currentTime=0;body.classList.add('cover');body.classList.remove('finished','sleep');
 resetDecks();$('#radiance').style.opacity=0;progress(true)
}
function step(n){
 if(atHome||finished){jump(n>0?0:cuts[5].start,true);return}
 const i=needed(position);
 jump(cuts[(i+n+cuts.length)%cuts.length].start,playing)
}
function toggleAudio(){
 audio.muted=!audio.muted;if(!audio.muted&&audio.volume===0){audio.volume=.84;$('#volume').value=.84}labels()
}
try{audio.volume=.84}catch{}
$$('.sound').forEach(b=>b.onclick=toggleAudio);
$('#volume').oninput=e=>{audio.volume=+e.target.value;audio.muted=audio.volume===0;labels()};
$('#brand').onclick=home;
$('#enter').onclick=$('#replay').onclick=()=>jump(0,true);
$('#experience').onclick=()=>atHome||finished?jump(0,true):showPanel('chapters');
$('#menuHome').onclick=()=>{close();if(atHome||finished)jump(0,true);else wake()};
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#toggle').onclick=toggle;
$('#seek').oninput=e=>jump(+e.target.value,playing);
$('#playhead').oninput=e=>{if(remote)stopStream();jump(+e.target.value,playing)};
$('#scorePlay').onclick=()=>{
 if(remote){stopStream();jump(audio.currentTime,true)}
 else if(playing)pause();
 else {if(audio.muted)toggleAudio();play()}
};
async function fullscreen(){
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else if(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)
    await(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement);
  else throw Error('native fullscreen unavailable')
 }catch{
  if(atHome||finished)jump(0,true);
  body.classList.add('sleep');notify('Cinema mode · Tap to show controls|Modalità cinema · Tocca per i comandi');
 }
}
$('#fullscreen').onclick=fullscreen;
for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,()=>icon($('#fullscreen'),document.fullscreenElement||document.webkitFullscreenElement?'shrink':'expand'));
portrait.addEventListener('change',()=>{
 if(atHome)source(decks[0],1,'metadata');else{loadingAt=0;wake()}
});


function showPanel(page){
 wake();$('#heading').textContent='Beach Desire';
 $$('#content section').forEach(sec=>sec.hidden=sec.id!==page);
 if(page==='library'){renderTracks();progress(true)}
 if(!panel.open)panel.showModal();
 $('#content').scrollTop=0;$('#close').focus({preventScroll:true})
}
function close(){if(panel.open)panel.close();wake()}
$$('[data-open]').forEach(b=>b.onclick=()=>showPanel(b.dataset.open));
$('#close').onclick=close;panel.onclose=wake;
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)close()};
window.catalog.forEach((a,i)=>{
 const b=tag('button'),img=tag('img');img.src=a.cover;img.loading='lazy';img.alt='';
 b.append(img,tag('span',a.title));b.onclick=()=>{
  album=i;$('#search').value='';renderTracks();b.scrollIntoView({block:'nearest',inline:'nearest',behavior:lowMotion?'instant':'smooth'});
 };
 $('#shelf').append(b)
});
function renderTracks(){
 const q=$('#search').value.trim().toLowerCase(),a=window.catalog[album];
 const items=albumTracks.filter(t=>q?(t.title+' '+window.catalog[t.album].title).toLowerCase().includes(q):t.album===album);
 $('#openAlbum').href=a.url||'https://suno.com/@beachdesire';$('#openAlbum').hidden=!!q;
 $('#listing').textContent=q?items.length+tr(' results| risultati'):a.title;
 $$('#shelf button').forEach((b,i)=>b.setAttribute('aria-pressed',!q&&i===album));
 $('#tracks').replaceChildren();
 for(const [i,t] of items.entries()){
  const b=tag('button');
  b.innerHTML='<svg><use href="#i-play"/></svg>';
  b.prepend(tag('b',pad(i+1)),tag('span',t.title),tag('small',t.duration||''));
  b.setAttribute('aria-pressed',t===remote);b.setAttribute('aria-label',t.title+' · Suno');
  b.onclick=()=>{close();stream(t)};$('#tracks').append(b)
 }
}
$('#search').oninput=renderTracks;
const dock=$('#stream');
function stream(track){
 const id=track.url.match(/^https:\/\/suno\.com\/song\/([0-9a-f-]{36})(?:[?#].*)?$/i)?.[1];
 if(!id){notify('Invalid Suno link|Link Suno non valido');return}
 if(!remote){playToken++;audio.pause()}
 dock.classList.remove('mini');dock.hidden=false;
 if(remote!==track){
  remote=track;body.classList.add('streaming');
  const box=tag('iframe');box.title='Suno · '+track.title;box.allow='autoplay; encrypted-media; fullscreen';box.referrerPolicy='strict-origin-when-cross-origin';
  box.src='https://suno.com/embed/'+id;
  $('#embed').replaceChildren(box);$('#openSong').href=track.url;
  $('#streamName').textContent=track.title;
  $('#streamToggle').setAttribute('aria-label',track.title+' · '+tr('Minimize or expand|Riduci o espandi'));
 }
 if(atHome||finished)jump(0,true);else if(!playing)play();
 labels();wake()
}
function adjacent(n){
 const i=albumTracks.indexOf(remote);
 stream(albumTracks[(i+n+albumTracks.length)%albumTracks.length])
}
function stopStream(){
 if(!remote)return;
 $('#embed').replaceChildren();remote=null;body.classList.remove('streaming');dock.hidden=true;labels()
}
$('#streamNext').onclick=()=>adjacent(1);$('#streamPrev').onclick=()=>adjacent(-1);
$('#streamToggle').onclick=()=>{dock.classList.toggle('mini');wake()};
$('#leaveStream').onclick=()=>{stopStream();jump(audio.currentTime,playing)};

let finger=null, wheelTime=-1e4;
stage.addEventListener('pointerdown',e=>{
 if(e.target.closest('button,a,input')||!e.isPrimary)return;
 finger={x:e.clientX,y:e.clientY,id:e.pointerId,hidden:body.classList.contains('sleep')};
 if(stage.hasPointerCapture(e.pointerId)||e.isTrusted)stage.setPointerCapture(e.pointerId)
});
stage.addEventListener('pointerup',e=>{
 if(!finger||finger.id!==e.pointerId)return;
 const dx=finger.x-e.clientX,dy=finger.y-e.clientY,dist=Math.max(Math.abs(dx),Math.abs(dy));
 if(dist>=45){step((Math.abs(dx)>Math.abs(dy)?dx:dy)>0?1:-1)}
 else if(!atHome&&!finished){
  if(finger.hidden||!playing)wake();else body.classList.add('sleep')
 }
 finger=null
});
stage.onpointercancel=()=>finger=null;
window.addEventListener('wheel',e=>{
 if(panel.open||e.target.closest('#stream')||e.ctrlKey||Math.abs(e.deltaY)<9)return;
 if(performance.now()-wheelTime<820)return;
 wheelTime=performance.now();step(Math.sign(e.deltaY))
},{passive:true});
window.addEventListener('keydown',e=>{
 if(panel.open||e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey)return;
 wake();
 if(e.key===' '){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();step(1)}
 if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();step(-1)}
 if(e.key.toLowerCase()==='m'&&!remote)toggleAudio();
 if(e.key.toLowerCase()==='f')fullscreen();
 if(e.key==='Escape'&&!document.fullscreenElement){if(remote)dock.classList.toggle('mini');else home()}
});
window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')wake()},{passive:true});
document.addEventListener('focusin',()=>wake());
for(const el of $$('input[type=range]')){
 el.onpointerdown=()=>{locked=true;wake()};
 el.onpointerup=el.onlostpointercapture=el.onpointercancel=()=>{locked=false;wake()};
}
let restart=false;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){restart=playing;if(playing)pause()}
 else if(restart){restart=false;play()}
});
translate();progress(true);
source(decks[0],1,navigator.connection?.saveData?'none':'metadata');
requestAnimationFrame(frame);
})();



