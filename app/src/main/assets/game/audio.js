(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const tracks = {world:'exploration', battle:'battle'};
 const effects = ['click','hit'];
 const music = new Audio();
 music.loop=true; music.preload='none';
 const samples = Object.fromEntries(effects.map(name=>[name, new Audio('assets/audio/'+name+'.mp3')]));
 let scene='world', loaded='', unlocked=false, musicVolume=.35, effectsVolume=.65, lastStep=0;
 try {const prefs=JSON.parse(localStorage.getItem('neon-audio')||'null');if(prefs){if(Number.isFinite(prefs.music))musicVolume=Math.max(0,Math.min(1,prefs.music));if(Number.isFinite(prefs.effects))effectsVolume=Math.max(0,Math.min(1,prefs.effects));}} catch {}
 function updateMusic(){
  const next=tracks[scene];
  if(!next||!unlocked||document.hidden||musicVolume===0){music.pause();return;}
  if(loaded!==next){music.src='assets/audio/'+next+'.mp3';loaded=next;}
  music.volume=musicVolume;
  if(music.paused) music.play().catch(()=>{});
 }
 function play(name){
  if(!unlocked||document.hidden||!effectsVolume)return;
  const cue=({critical:'hit',block:'hit',dodge:'click',join:'click',victory:'click',step:'click'})[name]||name;if(!samples[cue])return;
  if(name==='step'){const now=performance.now();if(now-lastStep<360)return;lastStep=now;}
  const a=samples[cue];a.volume=effectsVolume*(name==='step'?.32:name==='click'?.48:1);
  try{a.currentTime=0;a.play().catch(()=>{});}catch{}
 }
 function setScene(name){scene=name;updateMusic();}
 globalThis.NeonAudio={play,scene:setScene};
 function unlock(){unlocked=true;updateMusic();}
 document.addEventListener('pointerdown',unlock,true);
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{updateMusic();if(document.hidden)Object.values(samples).forEach(a=>a.pause())});
 document.addEventListener('click',e=>{if(e.target.closest('button:not(:disabled)')&&!e.target.closest('#battleAttack,#battleBlock'))play('click')},true);
 const toolbar=$('gameTools'), full=$('fullscreenToggle'), audio=$('audioToggle'), panel=$('audioPanel'), status=$('toolsStatus');
 const musicInput=$('musicVolume'), sfxInput=$('effectsVolume');
 function syncVolumes(){musicInput.value=Math.round(musicVolume*100);sfxInput.value=Math.round(effectsVolume*100);$('musicPercent').textContent=musicInput.value+'%';$('effectsPercent').textContent=sfxInput.value+'%';music.volume=musicVolume;audio.setAttribute('aria-label',musicVolume||effectsVolume?'Ajustes de sonido':'Ajustes de sonido (silenciado)');audio.classList.toggle('is-muted',!musicVolume&&!effectsVolume);}
 function save(){try{localStorage.setItem('neon-audio',JSON.stringify({music:musicVolume,effects:effectsVolume}));}catch{}syncVolumes();updateMusic()}
 musicInput.addEventListener('input',()=>{musicVolume=Number(musicInput.value)/100;save()});
 sfxInput.addEventListener('input',()=>{effectsVolume=Number(sfxInput.value)/100;save()});
 sfxInput.addEventListener('change',()=>play('click'));
 function togglePanel(open){panel.hidden=!open;audio.setAttribute('aria-expanded',String(open))}
 audio.addEventListener('click',()=>togglePanel(panel.hidden));
 $('audioClose').addEventListener('click',()=>togglePanel(false));
 document.addEventListener('pointerdown',e=>{if(!toolbar.contains(e.target))togglePanel(false)});
 toolbar.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')togglePanel(false)});
 function fullscreenElement(){return document.fullscreenElement||document.webkitFullscreenElement;}
 function syncFullscreen(){const on=Boolean(fullscreenElement());full.setAttribute('aria-pressed',String(on));full.setAttribute('aria-label',on?'Salir de pantalla completa':'Pantalla completa');full.title=on?'Salir de pantalla completa':'Pantalla completa';full.classList.toggle('is-full',on);}
 let messageTimer;
 function notice(message){status.textContent=message;status.hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>status.hidden=true,5500)}
 full.addEventListener('click',async()=>{
  togglePanel(false);
  try {
   if(fullscreenElement()){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);}
   else {const root=document.documentElement, request=root.requestFullscreen||root.webkitRequestFullscreen;if(!request){notice('Este navegador no permite pantalla completa. Abre el juego en Chrome o instálalo desde el navegador.');return;}await request.call(root);}
   syncFullscreen();
  }catch{notice('El navegador bloqueó la pantalla completa. Prueba abrir el enlace en una pestaña externa.');}
 });
 document.addEventListener('fullscreenchange',syncFullscreen);
 document.addEventListener('webkitfullscreenchange',syncFullscreen);
 syncVolumes();syncFullscreen();
})();
