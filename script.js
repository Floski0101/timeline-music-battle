'use strict';
(() => {
 const app=document.querySelector('#app'), dialog=document.querySelector('#leave'), dj=document.querySelector('#dj');
 const $=(selector,root=app)=>root.querySelector(selector);
 const colors=[['Limette','#b9ff61'],['Violett','#bfacff'],['Cyan','#65def3'],['Koralle','#ff9b9f'],['Gold','#ffd56e'],['Rosa','#fface9']];
 const goal=10, max=6, min=2;
 const songCount=TMB.hits.length.toLocaleString('de-DE');
 const state={view:'home',teams:[],mode:'dj',list:'hits',level:2,genre:'all',period:'all',own:[],dj:[],queue:[],current:null,active:0,turn:1,slot:null,result:null,heard:false,error:''};
 let uid=0, loadId=0, pending=false;
 const esc=(str)=>String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const teamName=t=>t.name.trim()||`Team ${state.teams.indexOf(t)+1}`;
 const makeTeam=(name,color)=>({id:++uid,name,color,cards:[],misses:0});
 const attr=t=>`style="--team:${colors[t.color][1]}"`;
 const modeName=()=>state.mode==='dj'?'DJ · SPOTIFY':'EIGENE MUSIK';
 const catalog=()=>state.mode==='dj'&&state.list==='hits'?TMB.filtered(state.level,state.genre,state.period):state[state.mode];
 const heading=()=>$('#view-title')?.focus({preventScroll:true});
 const player=TMB.makePlayer({
  onState({playing,busy}){const b=$('#play');if(b){$('#replay').disabled=busy;b.disabled=busy;b.textContent=busy?'Lädt …':playing?'Ⅱ  Pausieren':'▶  Abspielen';b.classList.toggle('is-playing',playing);$('.mystery')?.classList.toggle('playing',playing);}},
  onHeard(){state.heard=true;updateChoice();},
  onError(message){state.error=message;const el=$('#audio-error');if(el){el.textContent=state.error;el.hidden=false;}const redraw=$('#redraw');if(redraw)redraw.hidden=false;}
 });
 function route(view){state.view=view;render();window.scrollTo(0,0);heading();}
 const icon = path => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
 const qrIcon=icon('M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h2v2h-2z M20 14v4h-3v3h-3 M21 21h-.1 M6.5 6.5h.1 M17.5 6.5h.1 M6.5 17.5h.1');
 function home(){return `
  <section class="hero">
   <div class="hero-copy">
    <div class="eyebrow"><span class="dot"></span> ${songCount} SONGS &nbsp; / &nbsp; 2–6 TEAMS</div>
    <h1 id="view-title" tabindex="-1">TIMELINE<br><em>MUSIC BATTLE</em></h1>
    <p>Erkennt ihr die Hits der letzten Jahrzehnte? Bringt die Songs in die richtige Reihenfolge und sammelt als erstes Team zehn Karten.</p>
    <div class="actions">
     <button class="primary" data-act="spotify">${qrIcon} Mit Spotify spielen</button>
     <button class="ghost" data-act="own">${icon('M9 18V5l12-2v13M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0 M21 16a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0')}Eigene Musik</button>
    </div>
    <small>Der DJ scannt den QR-Code mit dem Handy und startet den Song in Spotify.</small>
   </div>
   <div class="hero-visual" aria-hidden="true">
    <div class="vinyl"><div class="label-disc"></div></div>
    <div class="sleeve purple"><span>SIDE B</span><strong>1994</strong><i></i></div>
    <div class="sleeve lime">
     <div class="edition"><span>TM ● B</span><span>VOL. 01</span></div>
     <strong>1985</strong>
     <svg class="art" viewBox="0 0 240 160" preserveAspectRatio="none">
      <circle cx="156" cy="68" r="64" fill="#171c18"/>
      ${Array.from({length:15},(_,i)=>`<path d="M-5 ${78+i*6} Q35 ${18+i*6} 86 ${74+i*6} T182 ${75+i*6} T275 ${90+i*6}" stroke="#baff48" stroke-width="8" fill="none"/>`).join('')}
      ${Array.from({length:15},(_,i)=>`<path d="M-5 ${78+i*6} Q35 ${18+i*6} 86 ${74+i*6} T182 ${75+i*6} T275 ${90+i*6}" stroke="#171c18" stroke-width="3.5" fill="none"/>`).join('')}
     </svg>
     <div class="edition"><span>THE MIXTAPE</span><i></i></div>
    </div>
    <span class="spark">✦</span><span class="spark mini">✦</span>
   </div>
  </section>
  <section class="rules">
   <article><span>${icon('M3 16v-4a9 9 0 1 1 18 0v4M3 13h4v8H5a2 2 0 0 1-2-2z M21 13h-4v8h2a2 2 0 0 0 2-2z')}HÖREN</span><h2>Song anhören</h2><p>Der DJ spielt den Song ab. Titel und Jahr bleiben verdeckt.</p></article>
   <article><span>${icon('M2 5h5v14H2zM17 5h5v14h-5zM10 12h4m-2-2v4')}EINORDNEN</span><h2>Lücke wählen</h2><p>Wo passt der Song auf euren Zeitstrahl? Tippt auf das passende Plus.</p></article>
   <article><span>${icon('M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2q0 5 5 5M17 5h4v2q0 5-5 5M12 14v6m-5 1h10')}GEWINNEN</span><h2>Zehn Karten sammeln</h2><p>Ihr startet mit zwei Karten. Für jeden richtigen Tipp bekommt ihr eine dazu.</p></article>
  </section>`;}
 const options = (values,current)=>values.map(([id,text])=>`<option value="${id}" ${String(id)===String(current)?'selected':''}>${text}</option>`).join('');
 const genres=[['all','Alle Genres'],['p','Pop'],['r','Rock'],['h','Hip-Hop & Rap'],['e','Dance & EDM'],['j','Jazz & Swing'],['d','Deutschsprachig'],['intl','International']];
 const eras=[['all','1900–2026'],['old','Klassiker bis 1959'],...[1960,1970,1980,1990,2000,2010,2020].map(y=>[y,y+'er'])];
 function sourcePanel(){
  const local=state.mode==='own';
  return `<section class="panel source">
   <h2>Musikquelle</h2>
   <label class="source-option"><input type="radio" name="mode" value="dj" ${local?'':'checked'}><span><strong>Spotify per QR-Code</strong><small>Der DJ scannt mit dem Handy und startet den Song in Spotify. Die Wiedergabe läuft außerhalb des Spiels.</small></span></label>
   <label class="source-option"><input type="radio" name="mode" value="own" ${local?'checked':''}><span><strong>Eigene Musik</strong><small>Lokale Audiodateien direkt im Spiel abspielen.</small></span></label>
   ${local?'':`<div class="filters">
    <label class="wide">Songliste<select id="list">${options([['hits',songCount+' Hits & Klassiker'],['custom','Eigene DJ-Liste']],state.list)}</select></label>
    ${state.list==='hits'?`<label class="wide">Schwierigkeit<select id="level">${options([[1,'Leicht · Welthits'],[2,'Mittel · Bunter Mix'],[3,'Schwer · Alle '+songCount+' Songs']],state.level)}</select></label>
    <label>Musik<select id="genre">${options(genres,state.genre)}</select></label>
    <label>Zeitraum<select id="period">${options(eras,state.period)}</select></label>`:''}
   </div>`}
   ${local||state.list==='custom'?`<div class="import">
    <label>${local?'JSON und Audiodateien gemeinsam auswählen':'DJ-Liste als CSV oder JSON auswählen'}
    <input type="file" id="${local?'files':'dj-file'}" ${local?'multiple accept=".json,.mp3,.ogg,.wav,.m4a,.aac,.flac,.opus,.webm,audio/*"':'accept=".json,.csv,text/csv,application/json"'}></label>
    <a href="${local?'tracks':'dj'}.beispiel.json" download>JSON-Vorlage herunterladen</a>
    <p>${local?'Die Dateien bleiben auf diesem Gerät.':'Bei einem Playlist-Export mit Track-URI öffnet der Code direkt den Titel. Prüft vorher die Jahreszahlen auf Neuauflagen.'}</p>
   </div>`:''}
   <p id="import-status" role="status">${esc(state.error)}</p>
  </section>`;
 }
 function lobby(){return `<div class="page-top"><div class="eyebrow">VORBEREITUNG</div><h1 id="view-title" tabindex="-1">Die Lobby</h1><p>Spielt zu zweit oder mit bis zu sechs Teams am selben Gerät.</p></div><div class="lobby"><section class="panel"><div class="panel-head"><h2>Teams</h2><span class="tag">${state.teams.length} / ${max}</span></div><div class="team-editor">${state.teams.map((t,i)=>`<div class="edit-team" ${attr(t)}><div class="team-index" aria-hidden="true">${String(i+1).padStart(2,'0')}</div><label>Teamname<input type="text" maxlength="28" data-name="${t.id}" value="${esc(t.name)}" placeholder="Team ${i+1}"></label><label>Farbe<select data-color="${t.id}">${colors.map(([name],j)=>`<option value="${j}" ${j===t.color?'selected':''} ${state.teams.some(other=>other!==t&&other.color===j)?'disabled':''}>${name}</option>`).join('')}</select></label><button type="button" class="remove" data-act="remove" data-id="${t.id}" aria-label="Team ${i+1} entfernen" ${state.teams.length<=min?'disabled':''}>×</button></div>`).join('')}</div><button class="ghost" data-act="add" ${state.teams.length>=max?'disabled':''}>+ Team hinzufügen</button></section>${sourcePanel()}</div><div class="lobby-bottom"><div><strong>2 Startkarten · Ziel: 10</strong><p id="start-note">${startNote()}</p></div><button id="start" class="primary" data-act="start" ${mayStart()?'':'disabled'}>Partie starten</button></div>`;}
 const minimum=()=>state.teams.length*(goal-1)+1;
 const mayStart=()=>!pending&&catalog().length>=minimum();
 function startNote(){
  if(pending)return 'Katalog wird gelesen …';
  const n=catalog().length;
  return `${n.toLocaleString("de-DE")} Songs · ${state.teams.length} Teams`+(mayStart()?' · Keine Wiederholungen':` · Mindestens ${minimum()} Songs nötig. `+(state.mode==='dj'&&state.list==='hits'?'Erweitert die Auswahl.':'Ergänzt eure Liste.'));
 }
 const activeTeam=()=>state.teams[state.active];
 function card(track,newCard=false){return `<article class="card${newCard?' fresh':''}"><span class="year">${track.year}</span><strong>${esc(track.title)}</strong><small>${esc(track.artist)}</small></article>`;}
 const slotLabel=(cards,i)=>i===0?`Vor ${cards[0].year}`:i===cards.length?`Nach ${cards[i-1].year}`:`Zwischen ${cards[i-1].year} und ${cards[i].year}`;
 function timeline(t,interactive=false,result=null){
  const cards=result?result.before:t.cards;
  return `<div class="timeline" tabindex="0" role="region" aria-label="Kartenreihe von ${esc(teamName(t))}"><div class="rail">${Array.from({length:cards.length+1},(_,i)=>{
   let slot='';const label=slotLabel(cards,i);
   if(interactive)slot=`<button type="button" class="slot" data-slot="${i}" aria-label="${label}, Position ${i+1}" aria-pressed="${state.slot===i}" title="${label}"><span aria-hidden="true">+</span><small>${i+1}</small></button>`;
   else if(result&&result.valid.includes(i))slot=`<span class="valid-slot" title="${label}" aria-label="Gültig: ${label}">✓</span>`;
   else if(result&&result.chosen===i)slot=`<span class="invalid-slot" title="Gewählt: ${label}" aria-label="Gewählte Position">×</span>`;
   return slot+(i<cards.length?card(cards[i]):'');
  }).join('')}</div></div>`;
 }
 function scoreboard(){return `<div class="scoreboard" aria-label="Punktestand">${state.teams.map((t,i)=>`<div class="score${i===state.active?' active':''}" ${attr(t)}><div><span class="team-dot"></span><strong>${esc(teamName(t))}</strong>${i===state.active&&state.view==='game'?'<small>AM ZUG</small>':''}</div><span class="count">${t.cards.length}<small>/10</small></span><progress max="10" value="${t.cards.length}" aria-label="${esc(teamName(t))}: ${t.cards.length} von 10 Karten"></progress><small class="stats">${t.cards.length-2} richtig · ${t.misses} falsch · noch ${goal-t.cards.length}</small></div>`).join('')}</div>`;}
 function board(result=null){const team=activeTeam();return `<section class="panel board" ${attr(team)}><div class="panel-head"><div><div class="eyebrow">ZEITSTRAHL</div><h2>${esc(teamName(team))}</h2></div><span class="tag">${result?`${result.before.length} KARTEN VOR DEM ZUG`:`${team.cards.length} / ${goal} KARTEN`}</span></div><div class="direction"><span>FRÜHER</span><span>SPÄTER</span></div>${timeline(team,!result,result)}${result?`<div class="board-note">${result.valid.length===1?'Gültige Position:':'Gültige Positionen:'} <strong>${result.valid.map(i=>slotLabel(result.before,i)).join(' · ')}</strong> <span class="light">(grün markiert)</span></div>`:'<div id="choice" class="board-note" aria-live="polite"></div>'}</section>`;}
 function otherTeams(){return `<section class="other-teams"><h2>Weitere Zeitstrahlen</h2>${state.teams.filter(t=>t!==activeTeam()).map(t=>`<details ${attr(t)}><summary><span><i class="team-dot"></i>${esc(teamName(t))}</span><span>${t.cards.length} / 10</span></summary>${timeline(t)}</details>`).join('')}</section>`;}
 function game(){return `<div class="page-top game-top"><div class="eyebrow">ZUG ${String(state.turn).padStart(2,'0')} / ${modeName()}</div><h1 id="view-title" tabindex="-1">${esc(teamName(activeTeam()))} ist dran</h1></div>${scoreboard()}<section class="panel listen"><div class="mystery" draggable="true" aria-label="Verdeckte Karte"><div class="mystery-disc" aria-hidden="true">?</div><span>VERDECKT</span></div><div class="listen-copy"><div class="eyebrow">VERDECKTER SONG</div><h2>Wo gehört der Track hin?</h2><p>Hört den Song. Tippt auf ein Plus oder zieht die Karte in eine Lücke.</p><div class="actions">${state.mode==='dj'?`<button data-act="dj-show" class="primary">${qrIcon} DJ-Code anzeigen</button><span id="dj-status" role="status"></span>`:`<button id="play" data-act="play" class="primary">▶  Abspielen</button><button class="ghost" id="replay" data-act="replay">↺ Von vorn</button><label class="volume">Lautstärke<input id="volume" type="range" min="0" max="100" value="${Math.round(player.volume*100)}"></label><button id="redraw" class="ghost" data-act="redraw" hidden>Defekten Track ersetzen</button>`}</div><p id="audio-error" role="alert" hidden></p></div></section>${board()}<div class="round-action"><button id="confirm" class="primary" data-act="confirm" disabled>Position bestätigen</button></div>${otherTeams()}`;}
 function reveal(){const r=state.result;const won=activeTeam().cards.length===goal;return `<div class="page-top game-top"><div class="eyebrow">ZUG ${String(state.turn).padStart(2,'0')} / AUFLÖSUNG</div><h1 id="view-title" tabindex="-1" class="${r.correct?'good':'bad'}">${r.correct?'RICHTIG!':'FALSCH!'}</h1><p>${r.correct?'Dieser Track gehört jetzt euch.':'Die Karte verfällt. Eure Reihe bleibt unverändert.'}</p></div>${scoreboard()}<section class="panel reveal ${r.correct?'right':'wrong'}">${card(state.current,true)}<div><div class="eyebrow">AUFGEDECKT</div><h2>${esc(state.current.title)}</h2><p>${esc(state.current.artist)} · ${state.current.year}</p><p>${r.correct?`${activeTeam().cards.length} von ${goal} Karten gesammelt.`:`Eure Wahl: ${slotLabel(r.before,r.chosen)}.`}</p></div></section>${board(r)}<div class="round-action">${won?'':`<button class="primary" data-act="next">Weiter zu ${esc(teamName(state.teams[(state.active+1)%state.teams.length]))}</button>`}</div>${otherTeams()}`;}
 function winner(){const t=activeTeam();return `<section class="victory panel" ${attr(t)}><div class="confetti" aria-hidden="true">${Array.from({length:42},(_,i)=>`<i style="--x:${i*37%100}%;--delay:${(i%13)*.11}s;--drift:${i%2===0?78:-56}px;--conf:${colors[i%6][1]}"></i>`).join('')}</div><div class="eyebrow">10 VON 10 KARTEN / PARTIE BEENDET</div><div class="trophy" aria-hidden="true">✦</div><h1 id="view-title" tabindex="-1">${esc(teamName(t).toLocaleUpperCase('de'))} HAT GEWONNEN!</h1><p>Von der ersten bis zur letzten Karte: alles in der richtigen Reihenfolge.</p><div class="actions"><button class="primary" data-act="start">Neue Runde</button><button class="ghost" data-act="lobby">Zur Lobby</button></div>${card(state.current,true)}<h2>Sieger-Zeitstrahl</h2>${timeline(t)}</section>${scoreboard()}`;}
 function exhausted(){return `<section class="page-top"><div class="eyebrow">PARTIE BEENDET</div><h1 id="view-title" tabindex="-1">Stapel aufgebraucht</h1><p>Alle ausgewählten Songs wurden gezogen. Kein Team hat zehn Karten erreicht. Startet eine neue Partie mit mehr Songs.</p><button class="primary" data-act="lobby">Zur Lobby</button></section>${scoreboard()}`;}
 function render(){app.innerHTML=({home,lobby,game,reveal,winner,exhausted}[state.view])();if(state.view==='game')updateChoice();}
 function updateChoice(){const confirm=$('#confirm'), text=$('#choice');if(!confirm||!text)return;
  confirm.disabled=!state.heard||state.slot===null;
  text.textContent=state.slot===null?(state.heard?'Jetzt eine Lücke auswählen.':state.mode==='dj'?'Der DJ bestätigt mit „Song läuft“.':'Erst den Track anhören, dann die Position bestätigen.'):`Gewählt: ${slotLabel(activeTeam().cards,state.slot)}.${state.heard?'':' Spielt den Track ab, um zu bestätigen.'}`;
 }
 function choose(i){if(state.view!=='game'||i<0||i>activeTeam().cards.length)return;state.slot=i;app.querySelectorAll('[data-slot]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.slot)===i)));updateChoice();}
 // A turn consumes a card permanently, including misses and skipped tracks.
 function newTurn(){
  state.current=state.queue.shift()||null;
  state.slot=null;state.heard=false;state.result=null;state.error='';
  player.reset(state.mode==='dj'?null:state.current);
  route(state.current?'game':'exhausted');
 }
 function start(){
  if(!mayStart())return;
  state.queue=TMB.mix(catalog());
  for(const t of state.teams){
   t.cards=state.queue.splice(0,2).sort((a,b)=>a.year-b.year);
   t.misses=0;
  }
  state.active=0;state.turn=1;newTurn();
 }
 function confirm(){if(state.view!=='game'||state.slot===null||!(state.mode==='dj'?state.heard:player.canFinish()))return;const team=activeTeam(),before=[...team.cards],valid=TMB.validSlots(before,state.current.year),correct=valid.includes(state.slot);state.result={before,valid,correct,chosen:state.slot};player.reset();if(correct)team.cards.splice(state.slot,0,state.current);else team.misses++;route(team.cards.length>=goal?'winner':'reveal');}
 function setImportStatus(msg){const el=$('#import-status');if(el)el.textContent=msg;const button=$('#start');if(button)button.disabled=!mayStart();const note=$('#start-note');if(note)note.textContent=startNote();}
 async function importFiles(files,mode){
  if(!files.length)return;
  const manual=mode==='dj';
  const ticket=++loadId;pending=true;state.error='';setImportStatus('Trackliste wird gelesen …');
  try{
   const lists=files.filter(f=>/\.json$/i.test(f.name)||(manual&&/\.csv$/i.test(f.name)));if(lists.length!==1)throw Error(manual?'Bitte genau eine CSV- oder JSON-Datei wählen.':'Bitte genau eine JSON-Datei und die zugehörigen Audiodateien gemeinsam wählen.');
   if(lists[0].size>6e6)throw Error('Die Liste darf maximal 6 MB groß sein.');
   const text=await lists[0].text();
   let manifest;
   if(/\.csv$/i.test(lists[0].name))manifest=TMB.readPlaylist(text);
   else try{manifest=JSON.parse(text);}catch{throw Error('Die JSON-Datei ist ungültig. Prüft die Vorlage.');}
   if(!Array.isArray(manifest)||!manifest.length||manifest.length>20000)throw Error('Die Liste muss 1 bis 20.000 Einträge enthalten.');
   const map=new Map();for(const f of files){if(f===lists[0])continue;if(map.has(f.name))throw Error(`Dateiname doppelt: ${f.name}`);map.set(f.name,f);}
   const used=new Set(), songs=new Set();const normalized=manifest.map((r,i)=>{
    const validText=v=>typeof v==='string'&&!!v.trim()&&v.length<=150;
    if(!r||!validText(r.artist)||!validText(r.title)||(!manual&&!validText(r.file))||!Number.isInteger(r.year)||r.year<1900||r.year>2026)throw Error(`Eintrag ${i+1}: artist, title${manual?'':', file'} und ein Jahr von 1900 bis 2026 als Zahl sind erforderlich.`);
    const key=JSON.stringify([r.artist,r.title].map(s=>s.trim().normalize('NFC').toLowerCase()));if(songs.has(key))throw Error(`Song doppelt: ${r.artist} / ${r.title}`);songs.add(key);
    if(manual){
     const spotifyId=TMB.trackId(r.spotify??r.spotifyId);
     if(spotifyId&&used.has(spotifyId))throw Error(`Doppelter Spotify-Titel in Zeile ${i+1}.`);
     if(spotifyId)used.add(spotifyId);
     return {id:`dj-${i}`,artist:r.artist.trim(),title:r.title.trim(),year:r.year,spotifyId};
    }
    if(!map.has(r.file)||map.get(r.file).size===0)throw Error(`Datei fehlt oder ist leer: ${r.file}`);
    if(!/\.(mp3|ogg|wav|m4a|aac|flac|opus|webm)$/i.test(r.file))throw Error(`Audioformat nicht vorgesehen: ${r.file}`);
    if(used.has(r.file))throw Error(`Audiodatei mehrfach zugeordnet: ${r.file}`);used.add(r.file);
    return {id:`local-${i}`,artist:r.artist.trim(),title:r.title.trim(),year:r.year,file:map.get(r.file)};
   });
   if(ticket!==loadId)return;
   if(manual){state.dj=normalized;return;}
   const next=normalized.map(({file,...r})=>({...r,url:URL.createObjectURL(file)}));state.own.forEach(t=>URL.revokeObjectURL(t.url));state.own=next;
  }catch(e){if(ticket===loadId&&state.mode===mode)state.error=`${e.message}${state[mode].length?' Der vorherige Katalog bleibt geladen.':''}`;}
  finally{if(ticket===loadId){pending=false;setImportStatus(state.error||(catalog().length?`${catalog().length} Tracks geladen.`:''));}}
 }
 function lobbyRoute(){player.reset();state.error='';if(!state.teams.length)state.teams=[makeTeam('Team 1',0),makeTeam('Team 2',1)];route('lobby');}
 $('#home',document).addEventListener('click',()=>{if(state.view==='game'||state.view==='reveal'){dialog.returnValue='cancel';dialog.showModal();}else{player.reset();route('home');}});
 $('#help',document).addEventListener('click',()=>$('#instructions',document).showModal());
 function showCode(){
  if(state.view!=='game'||state.mode!=='dj')return;
  const url=TMB.spotifyLink(state.current);
  const target=$('#qr',dj);
  try{
   const code=qrcode(0,'M');
   code.addData(url,'Byte');
   code.make();
   target.innerHTML=code.createSvgTag({scalable:true,alt:'QR-Code für den DJ'});
  }catch{target.textContent='Kein QR-Code verfügbar. Öffne den Link unten auf dem DJ-Gerät.';}
  $('#private',dj).open=false;
  $('#dj-track',dj).textContent=state.current.artist+' – '+state.current.title;
  $('#open-song',dj).href=url;
  $('#open-song',dj).textContent=state.current.spotifyId?'Titel in Spotify öffnen':'In Spotify suchen';
  dj.returnValue='cancel';
  dj.showModal();
 }
 dj.addEventListener('close',()=>{
  $('#qr',dj).replaceChildren();
  $('#open-song',dj).removeAttribute('href');
  $('#private',dj).open=false;
  if(dj.returnValue==='skip'&&state.view==='game')newTurn();
  $('#dj-track',dj).textContent='';
  if(state.view!=='game'||state.mode!=='dj')return;
  if(dj.returnValue==='played'){state.heard=true;$('#dj-status').textContent='Wiedergabe bestätigt';updateChoice();}
 });
 dialog.addEventListener('close',()=>{if(dialog.returnValue==='leave'){player.reset();route('home');}});
 app.addEventListener('input',e=>{if(e.target.id==='volume')player.volume=Number(e.target.value)/100;if(!e.target.matches('[data-name]'))return;const t=state.teams.find(t=>t.id===Number(e.target.dataset.name));if(t)t.name=e.target.value;});
 app.addEventListener('change',e=>{const el=e.target;
  if(['list','genre','period','level'].includes(el.id)){
   ++loadId;pending=false;state.error='';
   state[el.id]=el.value;render();$('#'+el.id)?.focus();
  }
  if(el.name==='mode'){++loadId;pending=false;state.mode=el.value;state.error='';render();$(`input[name="mode"][value="${state.mode}"]`)?.focus();}
  if(el.dataset.color){const t=state.teams.find(t=>t.id===Number(el.dataset.color)),color=Number(el.value);if(t&&!state.teams.some(other=>other!==t&&other.color===color)){t.color=color;render();$(`[data-color="${t.id}"]`)?.focus();}}
  if(el.id==='files'||el.id==='dj-file'){importFiles([...el.files],el.id==='files'?'own':'dj');el.value='';}
 });
 app.addEventListener('click',e=>{const el=e.target.closest('button');if(!el)return;if(el.dataset.slot!==undefined){choose(Number(el.dataset.slot));return;}switch(el.dataset.act){
  case 'spotify':state.mode='dj';state.list='hits';lobbyRoute();break;
  case 'own':state.mode='own';lobbyRoute();break;
  case 'lobby':lobbyRoute();break;
  case 'add':if(state.teams.length<max){const t=makeTeam('',colors.findIndex((_,i)=>!state.teams.some(t=>t.color===i)));state.teams.push(t);render();$(`[data-name="${t.id}"]`)?.focus();}break;
  case 'remove':if(state.teams.length>min){state.teams=state.teams.filter(t=>t.id!==Number(el.dataset.id));render();$('[data-act="add"]')?.focus();}break;
  case 'start':start();break;
  case 'dj-show':showCode();break;
  case 'replay':
  case 'play':state.error='';$('#audio-error').hidden=true;player.toggle(el.dataset.act==='replay');break;
  case 'confirm':confirm();break;
  case 'next':if(state.view==='reveal'){state.active=(state.active+1)%state.teams.length;state.turn++;newTurn();}break;
  case 'redraw':if(state.view==='game'&&state.current){newTurn();}break;
 }});
 app.addEventListener('dragstart',e=>{if(!e.target.closest('.mystery')||state.view!=='game'||!e.dataTransfer)return;e.dataTransfer.setData('text/plain','timeline-mystery');e.dataTransfer.effectAllowed='move';});
 app.addEventListener('dragover',e=>{if(e.target.closest('[data-slot]')&&state.view==='game'){e.preventDefault();e.dataTransfer.dropEffect='move';}});
 app.addEventListener('drop',e=>{const el=e.target.closest('[data-slot]');if(!el||state.view!=='game')return;e.preventDefault();if(e.dataTransfer.getData('text/plain')==='timeline-mystery'){choose(Number(el.dataset.slot));el.focus();}});
 render();
})();

