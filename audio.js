'use strict';
// Only object URLs created from user-selected audio files reach this player.
TMB.makePlayer = function({onState,onHeard,onError}){
 let audio=null, track=null, busy=false, heard=false, volume=.8;
 const notify=()=>onState({playing:!!audio && !audio.paused && !audio.ended, busy});
 function progress(el){
  if(el===audio && !heard && !el.error && el.currentTime>=.55){
   heard=true;
   onHeard();
  }
 }
 function reset(next=null){
  const old=audio;
  audio=null;
  if(old){ old.pause(); old.removeAttribute('src'); old.load(); }
  track=next;
  busy=heard=false;
  notify();
 }
 function create(){
  const el=audio=new Audio();
  el.volume=volume;
  el.preload='none';
  el.addEventListener('timeupdate',()=>progress(el));
  el.addEventListener('ended',()=>{
   if(el!==audio)return;
   progress(el);
   if(!heard)onError('Diese Datei ist zu kurz. Wählt einen anderen Song.');
   notify();
  });
  el.addEventListener('error',()=>{
   if(el===audio)onError('Die Datei kann nicht abgespielt werden. Prüft das Audioformat.');
  });
  for(const event of ['play','pause']) el.addEventListener(event,notify);
  el.src=track.url;
  return el;
 }
 async function toggle(replay=false){
  if(!track?.url||busy)return;
  const el=audio||create();
  if(!replay&&!el.paused&&!el.ended){ progress(el);el.pause();notify();return; }
  busy=true;notify();
  try{
   if(replay||el.ended)el.currentTime=0;
   await el.play();
  }catch{
   if(audio===el)onError('Wiedergabe fehlgeschlagen. Prüft die Datei oder ersetzt den Song.');
  }finally{
   if(audio===el){busy=false;notify();}
  }
 }
 return {
  reset,toggle,canFinish:()=>heard,
  get volume(){return volume;},
  set volume(v){volume=v;if(audio)audio.volume=v;}
 };
};
