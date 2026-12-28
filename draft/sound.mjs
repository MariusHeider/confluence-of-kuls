// The sounds of the draft (made by tools/prepare-draft-sounds.py). Fetched while nobody waits for them and
// unpacked at the first click, then played without delay; goods have a sound of their own each. Sound on or off is remembered together with the main game.
import {isMuted,setMuted} from '../src/sound.mjs';
export {isMuted,setMuted};
const NAMES=['good-grain','good-timber','good-ore','good-herbs','yes','offer','no','tap','full','points','build','win'];
let ctx=null,out=null,files=null;const data={},busy={};
const load=()=>files||=NAMES.map(n=>[n,fetch(new URL(`./${n}.wav`,import.meta.url)).then(r=>r.arrayBuffer()).catch(()=>null)]);
(window.requestIdleCallback||setTimeout)(load);
export function wake(){ // browsers only allow sound after a click or key
 if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();out=ctx.createGain();out.gain.value=.85;out.connect(ctx.destination);
  for(const [n,file] of load())file.then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).then(b=>{data[n]=b;if(window.draftSounds)window.draftSounds.ready=Object.keys(data).length===NAMES.length;}).catch(()=>{});}
 if(ctx.state!=='running')ctx.resume().catch(()=>{});if(wanted&&!tune)music();}
export function play(name,wait=0){
 if(isMuted()||document.hidden||!ctx||!data[name])return;const at=ctx.currentTime+wait;if(at-(busy[name]??-1)<.07)return;busy[name]=at;
 const s=ctx.createBufferSource();s.buffer=data[name];if(name.startsWith('good')||name==='tap')s.playbackRate.value=.96+Math.random()*.08;s.connect(out);s.start(at);window.draftSounds?.push(name);}
// One after the other, so that every good can be heard.
export const goods=(list,wait=0)=>[...new Set(list)].forEach((g,i)=>play('good-'+g,wait+i*.2));

// Background music: fetched when the first match starts, then the same two minutes go round without a seam
// (tools/prepare-draft-music.py lays the end over the beginning). It has a button of its own and rests while the page is hidden.
const BEFORE=1,LOOP=117.6,LEVEL=.28,OWN='confluence-music';
let level=null,tune=null,wanted=false,on=true;try{on=localStorage.getItem(OWN)!=='0';}catch{}
export const musicOn=()=>on;
const glide=(to,s)=>{const t=ctx.currentTime;level.gain.cancelScheduledValues(t);level.gain.setValueAtTime(level.gain.value,t);level.gain.linearRampToValueAtTime(to,t+s);};
export async function music(){ // to be called after a click; calling it again does no harm
 wanted=true;if(!on||!ctx||tune)return;tune='loading';
 try{const file=await fetch(new URL('./music.mp3',import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();});
  // unpacked at 32 kHz, which is plenty for flute and strings and spares a phone a third of the memory
  const small=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,32000),sound=await new Promise((ok,no)=>small.decodeAudioData(file,ok,no));
  level=ctx.createGain();level.gain.value=0;level.connect(ctx.destination);tune=ctx.createBufferSource();tune.buffer=sound;tune.loop=true;tune.loopStart=BEFORE;tune.loopEnd=BEFORE+LOOP;tune.connect(level);tune.start(0,BEFORE);if(on)glide(LEVEL,2.5);
 }catch{tune=null;}}
export function setMusic(x){on=x;try{localStorage.setItem(OWN,x?'1':'0');}catch{}if(level)glide(x?LEVEL:0,x?1.2:.5);else if(x&&wanted)music();}
document.addEventListener('visibilitychange',()=>{if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{});});
export const musicState=()=>({on,playing:!!level,level:level?.gain.value??0,time:ctx?.currentTime??0,state:ctx?.state,length:tune?.buffer?.duration});
