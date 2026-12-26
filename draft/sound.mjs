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
 if(ctx.state!=='running')ctx.resume().catch(()=>{});}
export function play(name,wait=0){
 if(isMuted()||document.hidden||!ctx||!data[name])return;const at=ctx.currentTime+wait;if(at-(busy[name]??-1)<.07)return;busy[name]=at;
 const s=ctx.createBufferSource();s.buffer=data[name];if(name.startsWith('good')||name==='tap')s.playbackRate.value=.96+Math.random()*.08;s.connect(out);s.start(at);window.draftSounds?.push(name);}
// One after the other, so that every good can be heard.
export const goods=(list,wait=0)=>[...new Set(list)].forEach((g,i)=>play('good-'+g,wait+i*.2));
