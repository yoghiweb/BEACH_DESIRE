'use strict'
const $=id=>document.getElementById(id), db=window.catalog.sort((a,b)=>a.order-b.order)
const names=["01-the-arrival","02-tuscan-soul","03-piano-paradise","04-after-the-dark","05-neon-memories","06-live-at-the-arena","07-into-the-light"]
const titles=['The Arrival','Tuscan Soul',...Array.from({length:5},(_,i)=>db.find(a=>a.id===i+1).title)]
const headlines=[['Feel the rhythm.','Follow the sea.'],['Born in Tuscany.','Made for the world.'],['Let the melody','take you.'],['When the night','comes alive.'],['Some nights','never fade.'],['One crowd.','One heartbeat.'],['This is where','we belong.']]
const italian=[['Senti il ritmo.','Segui il mare.'],['Radici toscane.','Orizzonti lontani.'],['Lasciati guidare','dalla melodia.'],['La notte','prende vita.'],['Certe notti','restano per sempre.'],['Una folla.','Un solo battito.'],['Qui ci sentiamo','a casa.']]
let it=false,chapter=-1,entered=false,selected=0,lite=matchMedia('(prefers-reduced-motion: reduce)').matches||!!navigator.connection?.saveData
const tr=(a,b)=>it?b:a, pad=n=>String(n).padStart(2,'0'), clamp=n=>Math.min(1,Math.max(0,n))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const link=(url,label)=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+label+' ↗</a>'
const media=new Map()
function layer(i){
 if(media.has(i))return media.get(i)
 const box=document.createElement('div'),v=document.createElement('video')
 box.style.cssText='opacity:0;z-index:'+i+';--pos:'+ [57,66,23,41,38,50,62][i]+'%;background-image:url('+names[i]+'.webp)'
 $('stage').append(box)
 if(!lite){
 v.muted=true;v.playsInline=true;v.preload='auto'
 v.onloadedmetadata=v.onseeked=()=>{if(Number.isFinite(v.duration)&&Math.abs(v.currentTime-v.goal)>.035&&!v.seeking)v.currentTime=v.goal}
 v.onloadeddata=()=>v.hidden=false;v.onerror=()=>v.hidden=true;v.hidden=true
 v.src=''+names[i]+'.mp4';box.append(v)
 }
 media.set(i,{box,v});return media.get(i)
}
function drop(i){const {box,v}=media.get(i);box.remove();v.removeAttribute('src');v.load();media.delete(i)}
function render(){
 const i=chapter,a=db.find(v=>v.id===i-1),h=(it?italian:headlines)[i]
 const landing=!entered&&!i
 $('story').className=landing?'center':''
 let content=landing?'<small class="kicker">'+tr('A journey through sound','Un viaggio nel suono')+'</small><h1>BEACH DESIRE</h1><div class="tag">'+h.join(' ')+'</div><button class="cta" id="enter">'+tr('Enter the experience','Entra nel viaggio')+' <b>→</b></button><button class="silent" id="quiet">'+tr('Enter without sound','Entra senza audio')+'</button>':
 '<small>'+tr('Chapter ','Capitolo ')+pad(i+1)+' &nbsp; / &nbsp; '+titles[i]+'</small><h2>'+h[0]+'<br><em>'+h[1]+'</em></h2>'
 if(i===1)content+='<p class="bio">'+tr('Born with a Tuscan soul and an endless passion for the sea. Beach Desire is a musical journey through freedom, emotion and unforgettable Mediterranean nights.','Beach Desire nasce in Toscana, da una passione sconfinata per il mare. È un viaggio musicale tra libertà, emozioni e indimenticabili notti mediterranee.')+'</p>'
 if(i>=2)content+='<div class="album"><img src="'+esc(a.cover)+'" alt="'+esc(a.title)+'"><div><strong>'+esc(a.title)+' · '+esc(a.genre)+'</strong>'+link(a.url,tr('Listen on Suno','Ascolta su Suno'))+'<button id="detail">'+(i===6?tr('Explore the music','Esplora la musica'):tr('Tracklist','Brani'))+' →</button></div></div>'
 $('story').innerHTML='<div>'+content+'</div>'
 if(landing){$('enter').onclick=()=>{entered=true;start(current);render()};$('enter').title=tr('Enter with sound · Sea ambience','Entra con audio · Risacca');$('quiet').onclick=()=>{entered=true;audio.pause();render()}}
 if(a)$('detail').onclick=()=>openMusic(db.indexOf(a),true)
 $('chapter').innerHTML='<b>'+pad(i+1)+'</b><i></i>'+titles[i]
 $('prev').disabled=i===0&&!entered
 $('scroll').textContent=tr('Scroll to feel the journey','Scorri per iniziare il viaggio')
 $('scroll').hidden=i!==0
 $('about').classList.toggle('on',i===1)
 $('home').classList.toggle('on',i!==1)
 $('shade').style.background=landing?'':'linear-gradient(90deg,#021425bb,transparent 90%),linear-gradient(#04132570,transparent 32%,#03122570 80%,#031225d9)'
}
function draw(){
 if(!$('library').hidden)return
 const x=7*scrollY/(document.body.offsetHeight-innerHeight),i=Math.min(6,Math.floor(Math.max(x,0))),p=clamp(x-i),fade=clamp((p-.8)*5)
 if(x>.03)entered=true
 if(x>=6.997&&!endReached){endReached=true;openMusic(db.findIndex(v=>v.id===5));return}
 if(x<6.9)endReached=false
 const visible=i+(fade>.5&&i<6?1:0)
 if(chapter!==visible||(entered&&$('enter'))){chapter=visible;render()}
 for(const k of media.keys())if(k<i||k>i+1||(k>i&&p<=.52))drop(k)
 for(let k=i;k<=Math.min(6,p>.52?i+1:i);k++){
 const {box,v}=layer(k)
 box.style.opacity=k===i?1:fade
 v.goal=clamp((x-k)/.98)*Math.max(0,(v.duration||10)-.06)
 if(v.readyState>=1&&!v.seeking&&Math.abs(v.currentTime-v.goal)>.035)v.currentTime=v.goal
 if(v.hidden&&!lite)box.style.transform='scale('+(1+.05*clamp(x-k))+')'
 }
 $('glow').style.opacity=lite?0:Math.sin(fade*Math.PI)*([1,5].includes(i)?.53:.12)
 $('progress').style.width=x/7*100+'%'
 $('story').style.opacity=lite||i===6?1:1-Math.sin(Math.PI*fade)
}
let scheduled=false,endReached=false
addEventListener('scroll',()=>{skipIntro();if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;draw()})}},{passive:true})
addEventListener('resize',draw)
function skipIntro(){$('intro').hidden=true;$('opening').pause()}
function go(i){
 skipIntro();$('links').classList.remove('open')
 if(i>6)return openMusic(0)
 document.body.classList.remove('reading')
 $('library').hidden=true
 $('albums').classList.remove('on');$('music').classList.remove('on')
 entered=i>=0;chapter=-1
 scrollTo({top:(Math.max(0,i)+(i>0?.16:0))*(document.body.offsetHeight-innerHeight)/7,behavior:'instant'})
 draw()
}
$('next').onclick=$('scroll').onclick=$('chapter').onclick=()=>go(chapter+1)
$('prev').onclick=()=>go(chapter-1)
$('brand').onclick=$('home').onclick=()=>go(-1)
$('about').onclick=()=>go(1)
$('menu').onclick=()=>$('links').classList.toggle('open')
$('mode').onclick=()=>{lite=!lite;for(const k of media.keys())drop(k);update();draw();visual()}
$('lang').onclick=()=>{it=!it;update();render();if(!$('library').hidden)gallery()}
addEventListener('keydown',e=>{
 if(e.key==='Escape'){skipIntro();$('links').classList.remove('open');$('player').classList.remove('big');$('list').hidden=true;if(!$('library').hidden)go(chapter);return}
 if(/INPUT|SELECT/.test(e.target.tagName)||e.altKey||e.ctrlKey)return
 let n=({ArrowRight:1,ArrowLeft:-1,PageDown:1,PageUp:-1})[e.key]
 if(n){e.preventDefault();if($('library').hidden)go(chapter+n);else change(n)}
})
function update(){
 document.documentElement.lang=it?'it':'en'
 $('lang').textContent=it?'EN':'IT'
 $('mode').classList.toggle('on',lite)
 $('mode').title=tr('Data saver','Risparmio dati')+(lite?' ON':' OFF')
 $('mode').setAttribute('aria-label',$('mode').title)
 $('home').textContent=tr('Experience','Viaggio');$('music').textContent=tr('Music','Musica');$('about').textContent=tr('About','Storia')
 $('soul').textContent=tr('Seven worlds. One soul.','Sette mondi. Una sola anima.')
 $('find').placeholder=tr('Search all tracks','Cerca tra i brani')
 $('genre').innerHTML='<option value="">'+tr('All genres','Tutti i generi')+'</option>'+[...new Set(db.map(a=>a.genre))].map(g=>'<option>'+esc(g)+'</option>').join('')
 $('single').textContent=tr('Singles','Singoli')
 $('local').textContent=tr('+ Local audio','+ Audio locale')
 $('queue').title=tr('Queue','Coda');statusAudio()
}
function openMusic(i,detail=false){
 skipIntro();$('links').classList.remove('open');selected=i
 $(detail?"music":"albums").classList.add("on");$(detail?"albums":"music").classList.remove("on")
 $('library').hidden=false;document.body.classList.add('reading')
 $('home').classList.remove('on');$('about').classList.remove('on')
 $('find').value=$('genre').value='';gallery()
 $('library').scrollTop=detail?$('tracks').offsetTop-innerHeight*.17:0
}
$('music').onclick=()=>{openMusic(selected,true);$('find').focus({preventScroll:true});$('library').scrollTop=0}
$('albums').onclick=()=>openMusic(0)
$('single').onclick=()=>openMusic(db.findIndex(a=>a.genre==='Singles'),true)
$('genre').onchange=()=>{selected=Math.max(0,db.findIndex(a=>a.genre===$('genre').value));$('find').value='';gallery()}
$('find').oninput=gallery
function change(d){$('genre').value='';$('find').value='';selected=(selected+db.length+d)%db.length;gallery()}
$('left').onclick=()=>change(-1);$('right').onclick=()=>change(1)
$('covers').onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&innerWidth>980){e.preventDefault();change(Math.sign(e.deltaY))}}
function gallery(){
 const q=$('find').value.trim().toLowerCase(),g=$('genre').value,c=$('covers'),s=$('tracks')
 c.replaceChildren();s.replaceChildren()
 db.forEach((a,i)=>{
 if(g&&g!==a.genre)return
 let tracks=a.tracks.filter(t=>(t.title+' '+a.title+' '+a.genre).toLowerCase().includes(q))
 if(!tracks.length&&q)return
 const b=document.createElement('button')
 b.innerHTML='<img alt="" src="'+esc(a.cover)+'">'+esc(a.genre==='Singles'?tr('Singles','Singoli'):a.title)
 b.className=selected===i?'on':'';b.onclick=()=>openMusic(i,true);c.append(b)
 if(!q&&i!==selected)return
 const h=document.createElement('div');h.className='head';h.innerHTML='<strong>'+esc(a.genre==='Singles'?tr('Singles','Singoli'):a.title+' · '+a.genre)+'</strong>'+link(a.url,'Suno');s.append(h)
 tracks.forEach(t=>{
 let row=document.createElement('div');row.className='row'
 row.innerHTML='<small>'+pad(a.tracks.indexOf(t)+1)+'</small><span>'+esc(t.title)+'</span><i>'+(t.duration||'')+'</i>'+link(t.url,'Suno')
 if(t.audio){const play=document.createElement('button');play.textContent='▶';play.onclick=()=>start(queue.findIndex(x=>x.url===t.url));row.append(play)}
 s.append(row)
 })
 })
 if(!s.children.length)s.textContent=tr('No matching tracks','Nessun brano trovato')
 let active=c.querySelector('.on')
 if(active)c.scrollLeft=active.offsetLeft-c.offsetLeft-(c.clientWidth-active.offsetWidth)/2
}
const audio=$('audio'),player=$('player')
const queue=db.flatMap(a=>a.tracks.filter(t=>t.audio).map(t=>({...t,album:a.title,cover:a.cover})))
queue.push({title:'Mediterranean surf',album:'Ambient sound',cover:'01-the-arrival.webp',audio:window.surf||'surf.m4a',sea:true})
let current=0,ctx,analyser,data,frame,random=false,repeat=false
audio.volume=.75
$('bars').innerHTML=[6,13,20,10,16,7].map(n=>'<i style="height:'+n+'px"></i>').join('')
function statusAudio(){
 $('state').textContent=tr('Sound','Audio')+(audio.paused?' off':' on')
 $('sound').setAttribute('aria-label',$('state').textContent)
 $('play').textContent=audio.paused?'▶':'Ⅱ'
 $('mute').textContent=audio.muted?tr('Unmute','Riattiva'):tr('Mute','Silenzia')
}
function visual(){
 cancelAnimationFrame(frame)
 const g=$('wave').getContext('2d')
 g.clearRect(0,0,240,50)
 document.body.style.setProperty('--pulse',1)
 $('brand').style.filter='';$('bars').style.transform='';if(!analyser||audio.paused||document.hidden||lite||audio.muted)return
 analyser.getByteFrequencyData(data)
 g.fillStyle='#edc583'
 for(let i=0;i<60;i++){let h=data[i]/5.2;g.fillRect(i*4,25-h/2,2,h)}
 const energy=data[2]/255
 document.body.style.setProperty('--pulse',1+.04*energy)
 $('bars').style.transform='scaleY('+(1+energy*.55)+')'
 $('brand').style.filter='drop-shadow(0 0 '+(energy*12)+'px #35c8e680)'
 frame=requestAnimationFrame(visual)
}
function start(i){
 if(i<0)return
 const t=queue[i];current=i
 $('back').disabled=$('forward').disabled=$('shuffle').disabled=queue.length===1
 if(!ctx&&window.AudioContext&&(location.protocol!=='file:'||queue.every(x=>/^(blob:|data:)/.test(x.audio)))){
 ctx=new AudioContext();analyser=ctx.createAnalyser();analyser.fftSize=256;data=new Uint8Array(analyser.frequencyBinCount)
 ctx.createMediaElementSource(audio).connect(analyser).connect(ctx.destination)
 }
 ctx?.resume()
 if(audio.getAttribute('src')!==t.audio)audio.src=t.audio
 audio.loop=(!!t.sea&&queue.length===1)||repeat;audio.muted=false
 $('art').src=t.cover;$('now').innerHTML=esc(t.title)+'<em>'+esc(t.sea?tr('Sea ambience','Risacca'):(t.artist?'': 'Beach Desire · ')+t.album)+'</em>'
 player.hidden=false;document.body.classList.add('playing')
 $('list').hidden=true
 audio.play().catch(e=>{if(e.name!=='AbortError')$('now').textContent=tr('Audio unavailable','Audio non disponibile')})
 if('mediaSession' in navigator){
 navigator.mediaSession.metadata=new MediaMetadata({title:t.title,album:t.album,artist:t.sea?'':t.artist||'Beach Desire'})
 for(let [name,fn] of Object.entries({nexttrack:()=>step(1),previoustrack:()=>step(-1),play:()=>start(current),pause:()=>audio.pause()}))try{navigator.mediaSession.setActionHandler(name,fn)}catch{}
 }
}
function step(n){start(random?Math.floor(Math.random()*queue.length):(current+n+queue.length)%queue.length)}
$('sound').onclick=$('play').onclick=()=>audio.paused?start(current):audio.pause()
$('close').onclick=()=>{audio.pause();player.hidden=true;player.classList.remove('big');document.body.classList.remove('playing')}
$('expand').onclick=()=>player.classList.toggle('big')
$('back').onclick=()=>step(-1);$('forward').onclick=()=>step(1)
$('repeat').onclick=()=>{repeat=!repeat;audio.loop=repeat||(!!queue[current].sea&&queue.length===1);$('repeat').classList.toggle('on',repeat)}
$('shuffle').onclick=()=>{random=!random;$('shuffle').classList.toggle('on',random)}
$('mute').onclick=()=>{audio.muted=!audio.muted;statusAudio();visual()}
$('vol').oninput=e=>{audio.volume=e.target.value/100;audio.muted=false;statusAudio();visual()}
$('seek').oninput=e=>{if(audio.duration)audio.currentTime=e.target.value*audio.duration/1000}
const clock=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60))
audio.ontimeupdate=()=>{$('elapsed').textContent=clock(audio.currentTime);$('duration').textContent=clock(audio.duration||0);$('seek').value=audio.currentTime/(audio.duration||1)*1000}
audio.onpause=audio.onplay=()=>{statusAudio();visual()}
audio.onended=()=>step(1)
document.onvisibilitychange=visual
$('queue').onclick=()=>{
 $('list').hidden=!$('list').hidden;$('list').replaceChildren()
 queue.forEach((t,i)=>{const b=document.createElement('button');b.textContent=t.title+' · '+t.album;b.onclick=()=>start(i);$('list').append(b)})
}
$('local').onclick=()=>$('files').click()
$('files').onchange=e=>{
 const i=queue.length
 for(const file of e.target.files)queue.push({title:file.name,artist:'Local',album:tr('Local files','File locali'),cover:'BD.webp',audio:URL.createObjectURL(file)})
 if(queue.length>i)start(i)
}
const seo=document.createElement('script');seo.type='application/ld+json'
seo.textContent=JSON.stringify({'@context':'https://schema.org','@type':'MusicGroup',name:'Beach Desire',sameAs:'https://suno.com/@beachdesire',album:db.filter(a=>a.genre!=='Singles').map(a=>({'@type':'MusicAlbum',name:a.description+' — '+a.title,url:a.url,track:a.tracks.map(t=>({'@type':'MusicRecording',name:t.title,url:t.url}))}))})
document.head.append(seo)
history.scrollRestoration='manual'
update();draw()
if(!lite&&innerWidth>680){
 $('intro').hidden=false;$('opening').src='00-intro.mp4';$('opening').play().catch(skipIntro);$('skip').onclick=skipIntro;setTimeout(skipIntro,2800)
}

