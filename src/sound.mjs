// Quiet cues only, reusing recordings that are already part of the portal's games.
const FILES={tap:['retry_tick',.18],offer:['naga_glint',.22],trade:['bloom',.32],lamp:['orb',.3]};
let muted=false;try{muted=localStorage.getItem('confluence-muted')==='1';}catch{}
const pool={};
export const isMuted=()=>muted;
export function setMuted(m){muted=m;try{localStorage.setItem('confluence-muted',m?'1':'0');}catch{}}
export function play(name){
 if(muted||document.hidden)return;const [file,volume]=FILES[name];const list=pool[name]??=[];
 let a=list.find(x=>x.paused||x.ended);if(!a){if(list.length>=3)return;a=new Audio(new URL('../assets/'+file+'.wav',import.meta.url).href);list.push(a);}
 a.volume=volume;a.currentTime=0;a.play().catch(()=>{});
}
