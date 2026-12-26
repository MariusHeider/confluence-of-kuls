// The introduction: the hat explains the game on the real table, one thing at a time, and lets you do the three moves
// that matter yourself. The others wait meanwhile. Everything around the thing that is explained goes dark.
export function makeTour({S,G,at,me,others,NAME,WORD,KULS,good,lamp,icon,play,draw,remember,zoom,has,leave}){
 const box=document.createElement('div');box.id='tour';document.body.append(box);
 const cap=s=>s[0].toUpperCase()+s.slice(1),first=()=>me().hand[0],lamps=n=>`<b class="nb">${n?n+' ':''}contribution points ${lamp()}</b>`,all='.hand .card';
 const arrow=(cls,dir)=>`<span class="${cls}">${icon('arrow',dir)}</span>`;
 // What the hat says. at: what stays bright, do: the click it waits for, tags: little signs on the cards.
 const STEPS=[
  {hat:'amused',pic:'valley',title:'The Gurukul is being built',text:()=>`Four Kuls have come to this valley to build it together. Everyone wants to contribute as much as they can. Whoever has the most ${lamps()} after ${G().R.rounds} rounds wins.`},
  {on:[all],title:'You contribute through your cards',text:()=>'Every card works the same way: you put resources <b class="goes-in">in</b> on the left, and something good comes <b class="comes-out">out</b> on the right.',tags:[['.in','In','in'],['.out','Out','out']]},
  {on:['.hand .kind-workshop'],title:'Some cards give resources',text:()=>'With them you can fill more cards. You can use such a card again every round.',tags:[['.kind-workshop .out','Resources','out']]},
  {on:['.hand .kind-points'],title:'Some give contribution points',text:()=>`These ${lamps()} are your goal. You can use such a card again every round, too.`,tags:[['.kind-points .out','Points','out']]},
  {on:['.hand .kind-income'],title:'And some give income',text:()=>`You fill such a card only once, and it brings you resources every round until the end.<span class="hint"><b>My tip:</b> build income early. The sooner it stands, the more often it pays.</span>`,tags:[['.kind-income .out','Income','out']]},
  {own:true,title:'Every Kul has its own cards',text:()=>'In this way of playing, each Kul has a strength of its own:',rows:k=>KULS[k].way[1].replace('?',mark('any'))},
  {solo:true,on:['.goods','.panel.income'],enter:welcome,title:'These are your resources',text:()=>`Grain, wood, stone and herbs. At the start of every round you get new ones. That is your <b>income</b>.`},
  {lesson:true,do:'card',arg:()=>first().id,on:()=>[`[data-card="${first().id}"]`],region:'hand',title:'Fill a card',text:()=>`Click <b>${first().name}</b> to put your resources in.`},
  {lesson:true,do:'yes',on:()=>['.offers .note',`[data-card="${first().id}"]`],region:'offers',enter:lure,title:'Something is missing? Trade!',text:()=>{const o=S.offers[0],g=Object.keys(o.get)[0];return `You need <b class="nb">${WORD[g]} ${mark(g)}</b>, and ${NAME[o.from]} offers it. ${arrow('get','down')} is what you get, ${arrow('give','up')} is what you give. Click ${tick} to accept.`;}},
  {lesson:true,do:'card',arg:()=>first().id,on:()=>[`[data-card="${first().id}"]`],region:'hand',title:'Put it in',text:()=>`Now you have it. Click <b>${first().name}</b> again.`},
  {lesson:true,do:'want',quick:true,arg:()=>foreign(second()),on:()=>[`[data-card="${second().id}"]`],region:'hand',title:'Now ask for something yourself',text:()=>`<b>${second().name}</b> brings you income, so it is a good start. But <b class="nb">${foreign(second()).map(g=>`${WORD[g]} ${mark(g)}`).join('</b> and <b class="nb">')}</b> are missing, and nobody offers them. So make your own offer: click one of them on the card.`},
  {lesson:true,do:'more',quick:true,arg:()=>also(),aim:()=>`.trade [data-act=more][data-arg=${also()}]`,title:'Ask for both at once',text:()=>`1 ${mark(S.trade.want)} is set already. You need ${WORD[also()]} too: click the green ${arrow('get','down')} under ${mark(also())}.`},
  {lesson:true,do:'less',quick:true,arg:()=>spare(),aim:()=>`.trade [data-act=less][data-arg=${spare()}]`,title:'What do you give for it?',text:()=>`You can spare ${WORD[spare()]}: click the red ${arrow('give','up')} under ${mark(spare())} to give 1.`},
  {lesson:true,do:'send',aim:()=>'.trade [data-act=send]',title:'Send your offer',text:()=>'It goes to everyone, or to one Kul if you choose one above. If nobody wants to trade, the market swaps 3 for 1. Click <b>Offer to everyone</b>.'},
  {lesson:true,do:'agree',on:()=>['.sent .is-counter'],region:'sent',enter:haggle,title:'A counteroffer!',text:()=>`${NAME[S.sent[0].by]} agrees, but wants 2 ${mark(spare())} for the 2 resources. That is fair. You can accept, decline, or answer with <b>Counter</b>. This time, click ${tick}.`},
  {lesson:true,do:'card',arg:()=>second().id,on:()=>[`[data-card="${second().id}"]`],region:'hand',title:'Fill your second card',text:()=>`You have everything now. Click <b>${second().name}</b>.`},
  {help:true,on:['.offers'],title:'Trade for what is missing',text:()=>`Offers from the others appear here. ${arrow('get','down')} is what you get, ${arrow('give','up')} is what you give. You can accept, decline or make a counteroffer.`},
  {help:true,on:['.new'],title:'Make your own offers',text:()=>'When something is missing, say what you want and what you give, to everyone or to one Kul. They can accept, decline or ask for more. If nobody wants to trade, the market swaps 3 for 1.'},
  {on:['.gift'],title:'One special ability',text:()=>'Every Kul has one. You can use it once per match, from round 2 on:',rows:k=>`<b>${KULS[k].gift[0]}.</b> ${KULS[k].gift[1]}`},
  {on:['.done'],hat:'amused',title:'End the round',text:()=>`${lesson?'Two cards are full. They':'Full cards'} pay out when you end the round. Then you choose a new card, and it goes on.`,next:()=>'Let’s play!'}];
 const tick=`<span class="tick">${icon('check')}</span>`,mark=g=>`<i class="g">${good(g)}</i>`;
 let list=[],i=-1,timer,moving=0,lesson=false,before=[];
 const flow=()=>document.querySelector('#draft').dataset.fit==='flow',step=()=>list[i],busy=()=>i>=0;
 // The practice: the first card needs one trade that somebody offers, the second one an offer of your own.
 const second=()=>me().hand.find(k=>k.kind==='income');
 const K=()=>KULS[S.me],spare=()=>K().b,foreign=k=>k.needs.filter(g=>g!==K().a&&g!==K().b),also=()=>foreign(second()).find(g=>g!==S.trade?.want);
 // Nandi starts the tutorial with exactly enough for both cards and both trades
 function welcome(){if(!lesson)return;for(const g of [K().a,K().b]){const n=[...first().needs,...second().needs].filter(x=>x===g).length+(g===spare()?3:0)-me().goods[g];if(n>0)me().goods[g]+=n;}}
 function lure(){const g=foreign(first())[0];S.offers=[{id:++S.seq,from:others().find(x=>has(x,g)>0),to:'all',get:{[g]:1},give:{[spare()]:1},born:Date.now()}];play('offer');}
 function haggle(){const o=S.sent[0],by=others().find(x=>foreign(second()).every(g=>has(x,g)>0));Object.assign(o,{state:'counter',by,text:`${NAME[by]} asks for more`,give:{[spare()]:2}});play('offer');}
 // Going back also takes back what was done: every step remembers the table as it was before.
 const table=()=>structuredClone({seats:G().seats,offers:S.offers,sent:S.sent.filter(o=>o.state!=='yes'),trade:S.trade});
 function go(n,back){clearTimeout(moving);moving=0;if(n>=list.length)return end();i=n;if(lesson){if(back){const t=structuredClone(before[n]);G().seats=t.seats;Object.assign(S,{offers:t.offers,sent:t.sent,trade:t.trade,bubble:{},tip:''});}else before[n]=table();}step().enter?.();draw();show(true);}
 // Leaving the tutorial early leads back to the choice of a Kul; at its end the match with Nandi goes on.
 function end(early){clearTimeout(moving);moving=0;i=-1;list=[];before=[];document.querySelector('#draft').classList.remove('is-aside');S.sent=S.sent.filter(o=>!lesson||o.state!=='wait');box.innerHTML='';box.dataset.step='';S.hold=false;S.toured=true;S.tip='';clearTimeout(timer);remember();if(early&&lesson)return leave();draw();}
 function start(practice){lesson=!!practice;list=STEPS.filter(x=>(lesson?!x.help:!x.lesson)&&(!x.own||S.ways==='own'));S.hold=true;S.tip='';S.trade=null;S.picking=false;go(0);}
 // While you make your offer the whole window stays bright (on low screens only the part that matters).
 const targets=()=>{const o=step().aim?[...(!flow()?['.trade']:innerHeight<600?[]:['.trade .swap']),step().aim()]:step().on||[];return (typeof o==='function'?o():o).slice(0,flow()&&(step().solo||innerHeight<480&&step().do&&!step().aim)?1:9).flatMap(q=>[...document.querySelectorAll('#draft '+q)]).map(e=>e.getBoundingClientRect()).filter(r=>r.width);};
 function show(fresh){ // draws dark cover, signs and speech bubble
  const s=step();if(!s||!fresh&&box.dataset.step!==String(i))return;const z=zoom();
  if(fresh){const slim=!!s.aim&&!flow();document.querySelector('#draft').classList.toggle('is-aside',slim);box.dataset.step=i;box.innerHTML=`<svg class="cover" aria-hidden="true"></svg><div class="tags"></div><section class="says ${s.pic?'has-pic':slim?'is-slim':s.rows?'is-list':''}" role="dialog" aria-label="${s.title}" tabindex="-1">${s.pic?`<img class="wide-pic" src="./${s.pic}.webp" alt="" width="500" height="270">`:''}<span class="hat"><img src="./hat-${s.hat||'idle'}.webp" alt="" width="300" height="263"><img class="talk" src="./hat-speaking.webp" alt="" width="300" height="263"></span><div class="words" aria-live="polite"><h2>${s.title}</h2><p>${s.text()}</p></div>${s.rows?`<ul class="each">${Object.keys(KULS).map(k=>`<li data-kul="${k}"><img src="./${k}-glad.webp" alt="" width="300" height="300"><span><b class="who">${NAME[k]}</b> ${s.rows(k)}</span></li>`).join('')}</ul>`:''}<footer><span class="dots" role="img" aria-label="Step ${i+1} of ${list.length}"><i style="width:${100*(i+1)/list.length}%"></i></span>${i?'<button class="skip" data-tour="back">Back</button>':''}<button class="skip" data-tour="end">${i===list.length-1?'':'Skip'}</button>${s.do?'<b class="yourgo">Your turn</b>':`<button class="main" data-tour="next">${s.next?.()||'Next'}</button>`}</footer></section>`;
   const t=s.aim?s.aim():(typeof s.on==='function'?s.on():s.on||[])[0];const e=t&&document.querySelector('#draft '+t);if(e?.closest('.pop'))e.scrollIntoView({block:'nearest'});else if(at('main').scrollHeight>innerHeight&&flow()){scrollTo({top:e?e.getBoundingClientRect().top+scrollY-(s.tags?64:70):0});}
   box.querySelector(s.do?'.says':'.main').focus({preventScroll:true});}
  const w=document.documentElement.clientWidth,h=innerHeight,p=box.querySelector('.says');p.style.zoom=z;
  const holes=targets().map(r=>({x:r.x-7,y:r.y-7,r:r.right+7,b:r.bottom+7}));
  box.querySelector('.cover').innerHTML=`<defs><mask id="holes"><rect width="100%" height="100%" fill="#fff"/>${holes.map(o=>`<rect x="${o.x}" y="${o.y}" width="${o.r-o.x}" height="${o.b-o.y}" rx="18" fill="#000"/>`).join('')}</mask></defs><rect width="100%" height="100%" fill="#1d110ab8" mask="url(#holes)"/>${holes.map((o,n)=>`<rect class="ring ${s.do&&(!s.aim||n===holes.length-1)?'is-turn':''}" x="${o.x}" y="${o.y}" width="${o.r-o.x}" height="${o.b-o.y}" rx="18"/>`).join('')}`;
  box.querySelector('.tags').innerHTML=(s.tags||[]).flatMap(([q,text,cls])=>[...document.querySelectorAll(`#draft ${all} ${q},#draft .hand ${q}`)].map(e=>{const r=e.getBoundingClientRect(),c=e.closest('.card').getBoundingClientRect();return `<b class="tag ${cls}" style="left:${r.x+r.width/2}px;top:${c.top+3*z}px;font-size:${15*z}px">${text}</b>`;})).join('');
  // the bubble goes where it hides nothing: above, below or beside the bright spot
  const pr=p.getBoundingClientRect(),W=pr.width,H=pr.height,gap=16,x0=(w-W)/2,clampX=x=>Math.max(8,Math.min(w-W-8,x)),clampY=y=>Math.max(8,Math.min(h-H-8,y)),u=holes.length?{x:Math.min(...holes.map(o=>o.x)),y:Math.min(...holes.map(o=>o.y)),r:Math.max(...holes.map(o=>o.r)),b:Math.max(...holes.map(o=>o.b))}:null;
  const places=[[x0,(h-H)/2]];if(u)places.unshift([x0,clampY(u.y-H-gap)],[x0,clampY(u.b+gap)],[clampX(u.r+gap),clampY((u.y+u.b-H)/2)],[clampX(u.x-W-gap),clampY((u.y+u.b-H)/2)],[x0,clampY(60*z)],[clampX(u.r+gap),clampY(60*z)]);places.push([x0,h-H-8]);
  const over=([x,y])=>holes.reduce((n,o)=>n+Math.max(0,Math.min(x+W,o.r)-Math.max(x,o.x))*Math.max(0,Math.min(y+H,o.b)-Math.max(y,o.y)),0),best=places.map(q=>[over(q),q]).reduce((a,b)=>b[0]<a[0]-1?b:a)[1];
  p.style.left=best[0]/z+'px';p.style.top=best[1]/z+'px';
  if(fresh){clearTimeout(timer);timer=setTimeout(()=>show(),420);}}
 box.addEventListener('click',e=>{const b=e.target.closest('[data-tour]');if(!b)return;play('tap');const to=b.dataset.tour;to==='next'?go(i+1):to==='back'?go(i-1,true):end(true);});
 addEventListener('resize',()=>busy()&&show());addEventListener('scroll',()=>busy()&&show(),{passive:true});
 return {start,end,busy,refresh:()=>busy()&&show(),region:()=>step()?.do&&step().region,
  allows:b=>!busy()||!moving&&step().do===b.dataset.act&&(!step().arg||[step().arg()].flat().includes(b.dataset.arg)),
  did(act){if(!busy()||step().do!==act)return;show();moving=setTimeout(()=>go(i+1),step().quick?250:650);}};}
