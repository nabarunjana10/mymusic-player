const $=id=>document.getElementById(id);const dbName='mymusic-db';let db,tracks=[],playlists=[],current=-1,shuffle=false,repeat=false,activePlaylist=null,objectUrl=null,filters=[];const audio=$('audio');
function openDB(){return new Promise((res,rej)=>{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('tracks',{keyPath:'id'});d.createObjectStore('playlists',{keyPath:'id'});};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}function all(store){return new Promise((res,rej)=>{const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}function put(store,v){return new Promise((res,rej)=>{const r=db.transaction(store,'readwrite').objectStore(store).put(v);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}function del(store,id){return new Promise((res,rej)=>{const r=db.transaction(store,'readwrite').objectStore(store).delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2300)}function fmt(n){if(!Number.isFinite(n))return'0:00';return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
async function init(){db=await openDB();tracks=await all('tracks');playlists=await all('playlists');render();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});}
$('importBtn').onclick=()=>$('fileInput').click();$('fileInput').onchange=async e=>{const files=[...e.target.files];for(const f of files){if(!f.type.startsWith('audio/')&&!/\.(mp3|m4a|aac|wav|aiff|flac|ogg|opus)$/i.test(f.name))continue;const id=crypto.randomUUID();const t={id,name:f.name.replace(/\.[^.]+$/,''),artist:'Local audio file',type:f.type||'audio',size:f.size,blob:f,added:Date.now()};await put('tracks',t);tracks.push(t)}render();toast(files.length+' file(s) imported');e.target.value=''};
function render(){ $('songCount').textContent=tracks.length;$('playlistCount').textContent=playlists.length;$('duration').textContent=tracks.length?tracks.length+' files':'0:00';renderSongs();renderPlaylists()}
function renderSongs(){const q=$('search').value.toLowerCase();const list=tracks.filter(t=>t.name.toLowerCase().includes(q));$('songList').innerHTML='';if(!list.length){$('songList').innerHTML='<div class="empty"><div>♫</div><b>No audio files found</b><p>Import audio using the button above.</p></div>';return}for(const t of list){const wrap=document.createElement('div');wrap.className='song-swipe';wrap.dataset.trackId=t.id;const addTray=document.createElement('div');addTray.className='swipe-action add-action';const addBtn=document.createElement('button');addBtn.type='button';addBtn.textContent='＋ Add to playlist';addBtn.onclick=()=>showPlaylistChoices(wrap,t);addTray.append(addBtn);const deleteTray=document.createElement('div');deleteTray.className='swipe-action delete-action';const deleteBtn=document.createElement('button');deleteBtn.type='button';deleteBtn.textContent='Delete';deleteBtn.onclick=()=>removeTrack(t);deleteTray.append(deleteBtn);const el=document.createElement('div');el.className='song song-foreground'+(tracks[current]?.id===t.id?' playing':'');const info=document.createElement('div');info.className='song-info';const b=document.createElement('b');b.textContent=t.name;const sub=document.createElement('span');sub.textContent=t.artist+' · '+(t.type||'audio');info.append(b,sub);const cover=document.createElement('div');cover.className='mini-cover';cover.textContent='♫';const play=document.createElement('button');play.type='button';play.textContent=tracks[current]?.id===t.id&&!audio.paused?'Ⅱ':'▶';play.setAttribute('aria-label','Play '+t.name);play.onclick=()=>playTrack(t.id);const menuBtn=document.createElement('button');menuBtn.type='button';menuBtn.className='song-menu-button';menuBtn.textContent='⋯';menuBtn.setAttribute('aria-label','Song actions for '+t.name);menuBtn.onclick=()=>toggleSongMenu(wrap,t);el.append(cover,info,play,menuBtn);wrap.append(addTray,deleteTray,el);attachSwipe(wrap,el);$('songList').append(wrap)}}
function toggleSongMenu(wrap,t){document.querySelectorAll('.song-action-menu').forEach(m=>{if(m.parentElement!==wrap)m.remove()});let menu=wrap.querySelector('.song-action-menu');if(menu){menu.remove();return}menu=document.createElement('div');menu.className='song-action-menu';const add=document.createElement('button');add.type='button';add.textContent='＋ Add to playlist';add.onclick=()=>{menu.remove();showPlaylistChoices(wrap,t)};const remove=document.createElement('button');remove.type='button';remove.className='menu-delete';remove.textContent='🗑 Delete';remove.onclick=()=>{menu.remove();removeTrack(t)};menu.append(add,remove);wrap.append(menu)}
function closeSwipe(wrap){wrap.classList.remove('swipe-left','swipe-right','show-playlists');const row=wrap.querySelector('.song-foreground');if(row)row.style.transform=''}
function attachSwipe(wrap,row){
 let startX=0,startY=0,dx=0,tracking=false;
 const begin=(x,y)=>{startX=x;startY=y;dx=0;tracking=true};
 const move=(x,y)=>{if(!tracking)return;const deltaX=x-startX,deltaY=y-startY;if(Math.abs(deltaY)>Math.abs(deltaX)+8){tracking=false;return}if(Math.abs(deltaX)>8){dx=Math.max(-145,Math.min(145,deltaX));row.style.transition='none';row.style.transform='translate3d('+dx+'px,0,0)'}};
 const finish=()=>{if(!tracking)return;tracking=false;row.style.transition='transform .2s ease';if(dx<-55){wrap.classList.add('swipe-left');wrap.classList.remove('swipe-right');row.style.transform='translate3d(-112px,0,0)'}else if(dx>55){wrap.classList.add('swipe-right');wrap.classList.remove('swipe-left');row.style.transform='translate3d(128px,0,0)'}else closeSwipe(wrap)};
 row.addEventListener('touchstart',e=>{if(e.target.closest('button'))return;const t=e.changedTouches[0];begin(t.clientX,t.clientY)},{passive:true});
 row.addEventListener('touchmove',e=>{if(!tracking)return;const t=e.changedTouches[0];move(t.clientX,t.clientY)},{passive:true});
 row.addEventListener('touchend',finish,{passive:true});
 row.addEventListener('touchcancel',()=>{tracking=false;closeSwipe(wrap)},{passive:true});
 row.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.target.closest('button'))return;begin(e.clientX,e.clientY)});
 row.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')move(e.clientX,e.clientY)});
 row.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')finish()});
 row.addEventListener('pointercancel',()=>{tracking=false;closeSwipe(wrap)});
}
function showPlaylistChoices(wrap,t){if(!playlists.length){toast('Create a playlist first');return}let panel=wrap.querySelector('.playlist-choices');if(panel){panel.remove();wrap.classList.remove('show-playlists');return}panel=document.createElement('div');panel.className='playlist-choices';const heading=document.createElement('b');heading.textContent='Choose a playlist';panel.append(heading);for(const p of playlists){const option=document.createElement('button');option.type='button';option.textContent=p.name+(p.ids.includes(t.id)?' ✓':'');option.onclick=async()=>{p.ids=[...new Set([...(p.ids||[]),t.id])];await put('playlists',p);renderPlaylists();closeSwipe(wrap);panel.remove();toast('Added to '+p.name)};panel.append(option)}wrap.append(panel);wrap.classList.add('show-playlists')}
async function removeTrack(t){if(!confirm('Remove “'+t.name+'” from your NJMusic library?'))return;const removedIndex=tracks.findIndex(x=>x.id===t.id);const wasCurrent=tracks[current]?.id===t.id;await del('tracks',t.id);tracks=tracks.filter(x=>x.id!==t.id);for(const p of playlists){p.ids=(p.ids||[]).filter(id=>id!==t.id);await put('playlists',p)}if(wasCurrent)stop();else if(removedIndex>=0&&removedIndex<current)current--;render();toast('Song removed from library')}
$('search').oninput=renderSongs;document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));$('songsPanel').hidden=b.dataset.tab!=='songs';$('playlistsPanel').hidden=b.dataset.tab!=='playlists'});
$('newPlaylist').onclick=async()=>{const name=prompt('Playlist name');if(!name?.trim())return;const p={id:crypto.randomUUID(),name:name.trim(),ids:[]};await put('playlists',p);playlists.push(p);render();toast('Playlist created')};function renderPlaylists(){$('playlistList').innerHTML='';if(!playlists.length){$('playlistList').innerHTML='<p class="muted">No playlists yet. Tap + Playlist to create one.</p>';return}for(const p of playlists){const el=document.createElement('div');el.className='song playlist';const c=document.createElement('div');c.className='mini-cover';c.textContent='♫';const info=document.createElement('div');info.className='song-info';const b=document.createElement('b');b.textContent=p.name;const s=document.createElement('span');s.textContent=p.ids.length+' songs';info.append(b,s);const play=document.createElement('button');play.textContent='▶';play.onclick=()=>{activePlaylist=p.id;const t=tracks.find(x=>p.ids.includes(x.id));if(t)playTrack(t.id)};const add=document.createElement('button');add.textContent='＋';add.onclick=()=>{const choices=tracks.map((t,i)=>(i+1)+'. '+t.name).join('\n');const n=Number(prompt('Choose song to add:\n'+choices));if(tracks[n-1]){p.ids=[...new Set([...p.ids,tracks[n-1].id])];put('playlists',p).then(render)}};el.append(c,info,add,play);$('playlistList').append(el)}}
async function playTrack(id){const idx=tracks.findIndex(t=>t.id===id);if(idx<0)return;current=idx;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(tracks[idx].blob);audio.src=objectUrl;audio.playbackRate=Number($('speed').value);try{await audio.play()}catch(e){toast('Tap Play to start audio')}updatePlayer();renderSongs();if('mediaSession'in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:tracks[idx].name,artist:'NJMusic'});navigator.mediaSession.setActionHandler('play',()=>audio.play());navigator.mediaSession.setActionHandler('pause',()=>audio.pause());navigator.mediaSession.setActionHandler('previoustrack',prev);navigator.mediaSession.setActionHandler('nexttrack',next)}}function updatePlayer(){const t=tracks[current];$('nowTitle').textContent=t?.name||'Nothing playing';$('nowArtist').textContent=t?.artist||'Choose a song from your library';$('play').textContent=audio.paused?'▶':'Ⅱ'}function stop(){audio.pause();audio.removeAttribute('src');current=-1;updatePlayer()}
$('play').onclick=()=>{if(current<0){if(tracks[0])playTrack(tracks[0].id)}else if(audio.paused)audio.play();else audio.pause()};function next(){if(!tracks.length)return;let idx;if(shuffle)idx=Math.floor(Math.random()*tracks.length);else idx=(current+1)%tracks.length;if(repeat&&current>=0&&idx===0)idx=current;playTrack(tracks[idx].id)}function prev(){if(audio.currentTime>3){audio.currentTime=0;return}playTrack(tracks[Math.max(0,current-1)].id)}$('next').onclick=next;$('previous').onclick=prev;$('shuffle').onclick=()=>{shuffle=!shuffle;$('shuffle').classList.toggle('active',shuffle);toast(shuffle?'Shuffle on':'Shuffle off')};$('repeat').onclick=()=>{repeat=!repeat;$('repeat').classList.toggle('active',repeat);toast(repeat?'Repeat current song on':'Repeat off')};audio.onended=()=>{if(repeat) {audio.currentTime=0;audio.play()} else next()};audio.onplay=updatePlayer;audio.onpause=updatePlayer;audio.ontimeupdate=()=>{if(!Number.isFinite(audio.duration))return;$('progress').value=audio.currentTime/audio.duration*100;$('elapsed').textContent=fmt(audio.currentTime);$('remaining').textContent=fmt(audio.duration)};$('progress').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(e.target.value)/100};$('speed').oninput=e=>{$('speedValue').textContent=Number(e.target.value).toFixed(1)+'×';audio.playbackRate=Number(e.target.value)};
$('eq').onchange=e=>{const v=e.target.value;$('eqValue').textContent={flat:'Flat',bass:'Bass boost',vocal:'Vocal',treble:'Treble'}[v];toast('Equalizer preset selected: '+$('eqValue').textContent+' (browser support varies)')};init().catch(()=>toast('Storage unavailable. Please open in Safari.'));

/* Live microphone noise meter: relative dBFS only, no recording */
let noiseStream=null,noiseContext=null,noiseAnalyser=null,noiseFrame=0;
function stopNoiseMeter(){
 if(noiseFrame)cancelAnimationFrame(noiseFrame);noiseFrame=0;
 if(noiseStream){noiseStream.getTracks().forEach(t=>t.stop());noiseStream=null}
 if(noiseContext){noiseContext.close().catch(()=>{});noiseContext=null}
 noiseAnalyser=null;
 if($('noiseStart'))$('noiseStart').disabled=false;
 if($('noiseStop'))$('noiseStop').disabled=true;
 if($('noiseValue'))$('noiseValue').textContent='Not measuring';
 if($('noiseBar'))$('noiseBar').style.width='0%';
}
async function startNoiseMeter(){
 if(!navigator.mediaDevices?.getUserMedia){$('noiseStatus').textContent='Microphone measurement is not supported here. Open NJMusic in Safari over HTTPS.';return}
 try{
  stopNoiseMeter();
  $('noiseStatus').textContent='Requesting microphone permission…';
  noiseStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw new Error('Audio measurement is not supported by this browser.');
  noiseContext=new AC();await noiseContext.resume();
  noiseAnalyser=noiseContext.createAnalyser();noiseAnalyser.fftSize=2048;
  noiseContext.createMediaStreamSource(noiseStream).connect(noiseAnalyser);
  const samples=new Float32Array(noiseAnalyser.fftSize);
  $('noiseStart').disabled=true;$('noiseStop').disabled=false;
  $('noiseStatus').textContent='Measuring live microphone input. Nothing is being recorded.';
  const tick=()=>{
   if(!noiseAnalyser)return;
   noiseAnalyser.getFloatTimeDomainData(samples);let sum=0;
   for(let i=0;i<samples.length;i++)sum+=samples[i]*samples[i];
   const rms=Math.sqrt(sum/samples.length);
   const db=Math.max(-60,Math.min(0,20*Math.log10(Math.max(rms,0.000001))));
   const pct=Math.max(0,Math.min(100,(db+60)/60*100));
   $('noiseValue').textContent=db<=-55?'Very quiet · '+db.toFixed(0)+' dBFS':db<=-40?'Quiet · '+db.toFixed(0)+' dBFS':db<=-25?'Moderate · '+db.toFixed(0)+' dBFS':db<=-12?'Loud · '+db.toFixed(0)+' dBFS':'Very loud · '+db.toFixed(0)+' dBFS';
   $('noiseBar').style.width=pct+'%';
   noiseFrame=requestAnimationFrame(tick);
  };tick();
 }catch(err){
  stopNoiseMeter();
  $('noiseStatus').textContent=err.name==='NotAllowedError'?'Microphone access was denied. Allow microphone access in your browser settings and try again.':(err.message||'Could not start the microphone meter.');
 }
}
if($('noiseStart'))$('noiseStart').onclick=startNoiseMeter;
if($('noiseStop'))$('noiseStop').onclick=()=>{stopNoiseMeter();$('noiseStatus').textContent='Measurement stopped. The microphone is off.'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&noiseStream){stopNoiseMeter();$('noiseStatus').textContent='Measurement paused because NJMusic is in the background.'}});
