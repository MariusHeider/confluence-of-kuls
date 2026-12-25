// The introduction: the hat explains the game on the real table, one thing at a time, and lets you do the three moves
// that matter yourself. The others wait meanwhile. Everything around the thing that is explained goes dark.
export function makeTour({S,G,at,me,seat,others,slots,NAME,WORD,KULS,good,lamp,icon,play,draw,remember,zoom,rich,poor}){
 const box=document.createElement('div');box.id='tour';document.body.append(box);
 const cap=s=>s[0].toUpperCase()+s.slice(1),first=()=>me().hand[0],lamps=n=>`<b class="nb">${n?n+' ':''}contribution points ${lamp()}</b>`,all='.hand .card';
 const arrow=(cls,dir)=>`<span class="${cls}">${icon('arrow',dir)}</span>`;
 // What the hat says. at: what stays bright, do: the click it waits for, tags: little signs on the cards.
 const STEPS=[
  {hat:'amused',pic:'valley',title:'The Gurukul is being built',text:()=>`Four Kuls have come to this valley to build it together. Everyone wants to contribute as much as they can. Whoever has the most ${lamps()} after ${G().R.rounds} rounds wins.`},
  {on:[all],title:'You contribute through your cards',text:()=>'Every card works the same way: you put resources <b class="goes-in">in</b> on the left, and something good comes <b class="comes-out">out</b> on the right.',tags:[['.in','In','in'],['.out','Out','out']]},
  {on:[all],title:'Three things can come out',text:()=>`<b>Resources</b> help you fill more cards. <b>Income</b> brings you resources again every round. And ${lamps()} are your goal.${S.ways==='own'?` <span class="own-way">${NAME[S.me]}: ${KULS[S.me].way[1].replace('?',mark('any'))}</span>`:''}`,tags:[['.kind-workshop .out','Resources','out'],['.kind-points .out','Points','out'],['.kind-income .out','Income','out']]},
  {solo:true,on:['.goods','.panel.income'],title:'These are your resources',text:()=>'Grain, wood, stone and herbs. At the start of every round you get new ones. “Every round” shows how many.'},
  {lesson:true,do:'card',arg:()=>first().id,on:()=>[`[data-card="${first().id}"]`],region:'hand',title:'Fill a card',text:()=>`Click <b>${first().name}</b> to put your resources in.`},
  {lesson:true,do:'yes',on:()=>['.offers .note',`[data-card="${first().id}"]`],region:'offers',enter:lure,title:'Something is missing? Trade!',text:()=>{const o=S.offers[0];if(!o)return '';const g=Object.keys(o.get)[0],x=Object.keys(o.give)[0];return `You need <b class="nb">${WORD[g]} ${mark(g)}</b>, and ${NAME[o.from]} has some. ${arrow('get','down')} is what you get, ${arrow('give','up')} is what you give. Click ${'<span class="tick">'+icon('check')+'</span>'} to accept.`;}},
  {lesson:true,do:'card',arg:()=>first().id,on:()=>[`[data-card="${first().id}"]`],region:'hand',title:'Put it in',text:()=>`Now you have it. Click <b>${first().name}</b> again.`},
  {help:true,on:['.offers'],title:'Trade for what is missing',text:()=>`Offers from the others appear here. ${arrow('get','down')} is what you get, ${arrow('give','up')} is what you give. You can accept, decline or make a counteroffer.`},
  {on:['.new'],title:'Make your own offers',text:()=>'Say what you want and what you give, to everyone or to one Kul. They can accept, decline or ask for more. If nobody wants to trade, the market swaps 3 for 1.'},
  {solo:true,on:['.done','.gift'],hat:'amused',title:'End the round',text:()=>`Full cards pay out when you end the round. Then you choose a new card, and it goes on. Once per match you can also use your ability <b class="nb">${KULS[S.me].gift[0]}</b>.`,next:'Let’s play!'}];
 const mark=g=>`<i class="g">${good(g)}</i>`;
 let list=[],i=-1,timer;
 const flow=()=>document.querySelector('#draft').dataset.fit==='flow',step=()=>list[i],busy=()=>i>=0;
 // The first trade is arranged: somebody who has the missing resource offers it for one that you have left over.
 function lure(){const k=first(),s=slots(k),g=k.needs[s.indexOf('miss')];if(!g)return false;const from=others().find(x=>rich(x,g)),give=poor();if(!from||!give)return false;S.offers=[{id:++S.seq,from,to:'all',get:{[g]:1},give:{[give]:1},born:Date.now()}];play('offer');}
 function go(n){i=n;if(!busy()||n>=list.length)return end();if(step().enter&&step().enter()===false){list.splice(i,2);return go(i);}draw();show(true);}
 function end(){i=-1;list=[];box.innerHTML='';box.dataset.step='';S.hold=false;S.toured=true;S.tip='';remember();clearTimeout(timer);draw();}
 function start(lesson){list=STEPS.filter(x=>lesson?!x.help:!x.lesson);S.hold=true;S.tip='';S.trade=null;S.picking=false;go(0);}
 const targets=()=>{const o=step().on||[];return (typeof o==='function'?o():o).slice(0,flow()&&(step().solo||innerHeight<480&&step().do)?1:9).flatMap(q=>[...document.querySelectorAll('#draft '+q)]).map(e=>e.getBoundingClientRect()).filter(r=>r.width);};
 function show(fresh){ // draws dark cover, signs and speech bubble
  const s=step();if(!s||!fresh&&box.dataset.step!==String(i))return;const z=zoom();
  if(fresh){box.dataset.step=i;box.innerHTML=`<svg class="cover" aria-hidden="true"></svg><div class="tags"></div><section class="says ${s.pic?'has-pic':''}" role="dialog" aria-label="${s.title}" tabindex="-1">${s.pic?`<img class="wide-pic" src="./${s.pic}.webp" alt="" width="500" height="270">`:''}<span class="hat"><img src="./hat-${s.hat||'idle'}.webp" alt="" width="300" height="263"><img class="talk" src="./hat-speaking.webp" alt="" width="300" height="263"></span><div class="words" aria-live="polite"><h2>${s.title}</h2><p>${s.text()}</p></div><footer><span class="dots" role="img" aria-label="Step ${i+1} of ${list.length}">${list.map((_,n)=>`<i class="${n===i?'now':n<i?'was':''}"></i>`).join('')}</span><button class="skip" data-tour="end">${i===list.length-1?'':'Skip'}</button>${s.do?'<b class="yourgo">Your turn</b>':`<button class="main" data-tour="next">${s.next||'Next'}</button>`}</footer></section>`;
   const t=(typeof s.on==='function'?s.on():s.on||[])[0];if(at('main').scrollHeight>innerHeight&&flow()){const e=t&&document.querySelector('#draft '+t);scrollTo({top:e?e.getBoundingClientRect().top+scrollY-(s.tags?64:70):0});}
   box.querySelector(s.do?'.says':'.main').focus({preventScroll:true});}
  const w=document.documentElement.clientWidth,h=innerHeight,p=box.querySelector('.says');p.style.zoom=z;
  const holes=targets().map(r=>({x:r.x-7,y:r.y-7,r:r.right+7,b:r.bottom+7}));
  box.querySelector('.cover').innerHTML=`<defs><mask id="holes"><rect width="100%" height="100%" fill="#fff"/>${holes.map(o=>`<rect x="${o.x}" y="${o.y}" width="${o.r-o.x}" height="${o.b-o.y}" rx="18" fill="#000"/>`).join('')}</mask></defs><rect width="100%" height="100%" fill="#1d110ab8" mask="url(#holes)"/>${holes.map(o=>`<rect class="ring ${s.do?'is-turn':''}" x="${o.x}" y="${o.y}" width="${o.r-o.x}" height="${o.b-o.y}" rx="18"/>`).join('')}`;
  box.querySelector('.tags').innerHTML=(s.tags||[]).flatMap(([q,text,cls])=>[...document.querySelectorAll(`#draft ${all} ${q},#draft .hand ${q}`)].map(e=>{const r=e.getBoundingClientRect(),c=e.closest('.card').getBoundingClientRect();return `<b class="tag ${cls}" style="left:${r.x+r.width/2}px;top:${c.top+3*z}px;font-size:${15*z}px">${text}</b>`;})).join('');
  // the bubble goes where it hides nothing: above, below or beside the bright spot
  const pr=p.getBoundingClientRect(),W=pr.width,H=pr.height,gap=16,x0=(w-W)/2,clampX=x=>Math.max(8,Math.min(w-W-8,x)),clampY=y=>Math.max(8,Math.min(h-H-8,y)),u=holes.length?{x:Math.min(...holes.map(o=>o.x)),y:Math.min(...holes.map(o=>o.y)),r:Math.max(...holes.map(o=>o.r)),b:Math.max(...holes.map(o=>o.b))}:null;
  const places=[[x0,(h-H)/2]];if(u)places.unshift([x0,clampY(u.y-H-gap)],[x0,clampY(u.b+gap)],[clampX(u.r+gap),clampY((u.y+u.b-H)/2)],[clampX(u.x-W-gap),clampY((u.y+u.b-H)/2)],[x0,clampY(60*z)],[clampX(u.r+gap),clampY(60*z)]);places.push([x0,h-H-8]);
  const over=([x,y])=>holes.reduce((n,o)=>n+Math.max(0,Math.min(x+W,o.r)-Math.max(x,o.x))*Math.max(0,Math.min(y+H,o.b)-Math.max(y,o.y)),0),best=places.map(q=>[over(q),q]).reduce((a,b)=>b[0]<a[0]-1?b:a)[1];
  p.style.left=best[0]/z+'px';p.style.top=best[1]/z+'px';
  if(fresh){clearTimeout(timer);timer=setTimeout(()=>show(),420);}}
 box.addEventListener('click',e=>{const b=e.target.closest('[data-tour]');if(!b)return;play('tap');b.dataset.tour==='next'?go(i+1):end();});
 addEventListener('resize',()=>busy()&&show());addEventListener('scroll',()=>busy()&&show(),{passive:true});
 return {start,end,busy,refresh:()=>busy()&&show(),region:()=>step()?.do&&step().region,
  allows:b=>!busy()||step().do===b.dataset.act&&(!step().arg||step().arg()===b.dataset.arg),
  did(act){if(!busy()||step().do!==act)return;const n=i;show();setTimeout(()=>{if(i===n)go(n+1);},650);}};}
