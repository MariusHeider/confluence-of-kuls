// Screen draft: one playable solo match on the new, simpler table. The rules and the computer players live in
// game.mjs and are the same ones the balance run measures. Add ?income=stay to keep income cards on the table.
import {good,icon,lamp} from '../src/icons.mjs';
import {play,isMuted,setMuted} from '../src/sound.mjs';
import {GOODS,KULS,DECK,SEATS,KIND,RULES,tally,zero,full,free,onCards,canPay,newGame,isLast,pay,reward,clear,startRound,reveal,finalPoints,gain,wish,useMarket,useGift,fill,choose,take,tradeOut,swap,sight,card} from './game.mjs';
const Q=new URLSearchParams(location.search),FAST=Q.has('fast'),STILL=matchMedia('(prefers-reduced-motion:reduce)').matches;
const WORD={grain:'grain',timber:'wood',ore:'ore',herbs:'herbs'},cap=s=>s[0].toUpperCase()+s.slice(1),NAME=Object.fromEntries(SEATS.map(k=>[k,KULS[k].name]));
const S={me:'nandi'},root=document.querySelector('#draft'),pick=a=>a[Math.floor(Math.random()*a.length)],total=o=>GOODS.reduce((n,g)=>n+(o[g]||0),0);
let G,flash=[],timers=[];
const me=()=>G.seats[S.me],seat=k=>G.seats[k],others=()=>SEATS.filter(k=>k!==S.me),mine=g=>free(me(),g);
const sleep=ms=>new Promise(r=>setTimeout(r,FAST?ms/12:ms)),later=(ms,f)=>timers.push(setTimeout(f,FAST?ms/12:ms)),quiet=()=>{timers.forEach(clearTimeout);timers=[];};

function fresh(){quiet();G=newGame(Math.random,{incomeStays:Q.get('income')==='stay'});
 Object.assign(S,{phase:'start',offers:[],sent:[],refused:new Set(),trade:null,cards:Q.get('view')==='cards',picking:false,giftOpen:false,giftPlus:null,giftBack:null,tip:'',bubble:{},ask:null,seq:0,log:[],swapFor:null});}
function slots(k){const left=Object.fromEntries(GOODS.map(g=>[g,mine(g)]));return k.needs.map((g,i)=>k.placed[i]?'in':left[g]-->0?'can':'miss');}
const missing=k=>{const s=slots(k);return k.needs.filter((g,i)=>s[i]==='miss');};

/* the other three really play: they offer, take each other's offers and answer yours */
function say(k,text,no=false){const id=++S.seq;S.bubble[k]={text,no,id};draw();setTimeout(()=>{if(S.bubble[k]?.id===id){delete S.bubble[k];draw();}},4200);}
function chime(){if(isMuted()||document.hidden)return;const a=new Audio('./offer-kalimba.wav');a.volume=.4;a.play().catch(()=>{});}
const key=(k,o)=>k+JSON.stringify([o.get,o.give]);
function live(){quiet();S.refused.clear();later(1500,tick);}
function tick(){
 if(S.phase!=='play')return;later(1300+Math.random()*1200,tick);
 const k=pick(others()),s=seat(k),now=Date.now(),old=FAST?600:7000;
 // offers stay honest: what somebody no longer has or wants is withdrawn
 S.offers=S.offers.filter(o=>o.by||o.from!==k||canPay(s,o.get)&&gain(G,s,o.give,o.get)>-.05);
 // an open offer can be snatched by another Kul
 const hit=S.offers.find(o=>!o.by&&o.to==='all'&&o.from!==k&&now-o.born>old&&canPay(s,o.give)&&canPay(seat(o.from),o.get)&&gain(G,s,o.get,o.give)>.1);
 if(hit){swap(s,seat(hit.from),{get:hit.get,give:hit.give});hit.by=k;later(3000,()=>{S.offers=S.offers.filter(o=>o!==hit);draw();});return draw();}
 if(!S.offers.some(o=>o.from===k)&&!S.sent.some(o=>o.state==='wait'||o.state==='counter'&&o.by===k)){
  const w=wish(G,s,[...others().filter(x=>x!==k).map(seat),me()]);
  if(w){const o={id:++S.seq,from:k,to:'all',get:w.give,give:w.get,born:now};if(!S.refused.has(key(k,o))){S.offers.push(o);if(GOODS.every(g=>me().goods[g]>=(o.give[g]||0)))chime();}}}
 draw();
}
function deal(k,iGet,iGive){swap(me(),seat(k),{get:iGet,give:iGive});play('trade');flash=GOODS.filter(g=>iGet[g]||iGive[g]);}
function settle(o,state,by,text){o.state=state;o.by=by;o.text=text;draw();if(state!=='counter')setTimeout(()=>{S.sent=S.sent.filter(x=>x!==o);draw();},state==='yes'?4000:9000);}
function answer(id){
 const o=S.sent.find(x=>x.id===id);if(!o||o.state!=='wait'||S.phase!=='play')return;
 if(!canPay(me(),o.give))return settle(o,'no',null,'You no longer have the goods');
 const asked=o.to==='all'?others().sort(()=>Math.random()-.5):[o.to],able=asked.filter(k=>canPay(seat(k),o.get)),likes=(k,give)=>gain(G,seat(k),give,o.get),yes=able.find(k=>likes(k,o.give)>=(o.again?-.4:-.05));
 if(yes){deal(yes,o.get,o.give);S.offers=S.offers.filter(x=>x.from!==yes);say(yes,'Gladly!');return settle(o,'yes',yes,`${NAME[yes]} accepted`);}
 if(!o.again)for(const k of able){const g=GOODS.filter(x=>o.give[x]).sort((a,b)=>mine(b)-mine(a))[0],give={...o.give,[g]:o.give[g]+1};
  if(likes(k,give)>=0){o.give=give;chime();say(k,'One more, please.');return settle(o,'counter',k,`${NAME[k]} asks for more`);}}
 play('tap');if(o.to==='all'){asked.forEach(k=>say(k,'No, thank you.',true));return settle(o,'no',null,'Nobody wants this');}
 say(o.to,able.length?'I need that myself.':'I don’t have that.',true);settle(o,'no',o.to,`${NAME[o.to]} said no`);
}

/* trade window */
const market=()=>S.trade.to==='market';
const has=(k,g)=>k==='market'?me().market:k==='all'?others().reduce((n,x)=>n+free(seat(x),g),0):free(seat(k),g);
// One partner has to be able to give everything that is asked for.
const can=(net)=>{const get=Object.fromEntries(GOODS.map(g=>[g,Math.max(0,net[g])]));return market()?total(get)<=me().market:(S.trade.to==='all'?others():[S.trade.to]).some(k=>canPay(seat(k),get));};
function openTrade(to,want){if(S.phase!=='play')return;S.picking=false;S.trade={to,net:zero()};if(want){S.trade.net[want]=1;if(!can(S.trade.net))S.trade.net[want]=0;S.trade.want=want;}draw();}
function dealOk(){const v=Object.values(S.trade.net),get=v.filter(x=>x>0).reduce((a,b)=>a+b,0),give=-v.filter(x=>x<0).reduce((a,b)=>a+b,0);return get>0&&give>0&&GOODS.every(g=>mine(g)+S.trade.net[g]>=0)&&can(S.trade.net)&&(!market()||give===3*get);}
const fits=()=>{const t=S.trade,w=GOODS.filter(g=>t.net[g]>0||t.want===g);return t.counter||market()?[]:S.offers.filter(o=>!o.by&&!blocked(o)&&(t.to==='all'||t.to===o.from)&&w.some(g=>o.get[g])).slice(0,2);};
function blocked(o){const g=GOODS.find(g=>mine(g)<(o.give[g]||0));return g?(me().goods[g]>=o.give[g]?`Your ${WORD[g]} is on a card.`:`You have too little ${WORD[g]}.`):'';}

/* actions */
const GIFT={
 back(){const s=me(),b=S.giftBack;if(s.gift!=='set')return false;return b?GOODS.every(g=>mine(g)+b[g]>=0):true;},
 ok:k=>S.me==='garuda'?full(k)&&!k.placed.includes('gift'):!full(k)};
const ACT={
 begin(){S.phase='play';S.tip='Click a card to put goods on it. Click a missing good to trade for it.';draw();live();},
 mute(){setMuted(!isMuted());draw();},
 kul(k){S.me=k;draw();},
 cards(){S.cards=true;draw();},
 card(id){const k=me().hand.find(x=>x.id===id);if(!k||S.phase!=='play')return;const s=slots(k);S.tip='';
  if(s.includes('can'))s.forEach((x,i)=>{if(x==='can')k.placed[i]=true;});
  else if(k.placed.some(Boolean)){if(k.placed.includes('gift')||k.twice){me().gift='ready';k.twice=false;}k.placed=k.placed.map(()=>false);}else S.tip='Click a missing good to trade for it.';
  play(full(k)?'lamp':'tap');draw();},
 want(g){openTrade('all',g);},
 trade(k){openTrade(k||'all');},
 to(k){const t=S.trade,m=k==='market'||t.to==='market';t.to=k;if(m)t.net=zero();for(const g of GOODS)while(t.net[g]>0&&!can(t.net))t.net[g]--;draw();},
 // The market only deals in threes, so one click gives three.
 more(g){const n=S.trade.net,u=market()&&n[g]<0?3:1,next={...n,[g]:n[g]+u};if(next[g]<=0||can(next)){S.trade.net=next;play('tap');draw();}},
 less(g){const n=S.trade.net,u=market()&&n[g]<=0?3:1;if(u-n[g]<=mine(g)){n[g]-=u;play('tap');draw();}},
 close(){S.trade=null;S.ask=null;S.giftOpen=false;S.giftPlus=null;S.cards=false;draw();},
 send(){const t=S.trade,give={},get={};for(const g of GOODS)t.net[g]>0?get[g]=t.net[g]:t.net[g]<0&&(give[g]=-t.net[g]);if(!dealOk())return;
  if(market()){for(const g of GOODS)me().goods[g]+=(get[g]||0)-(give[g]||0);me().market-=total(get);flash=[...Object.keys(get),...Object.keys(give)];S.trade=null;play('trade');return draw();}
  S.trade=null;S.offers=S.offers.filter(o=>o.id!==t.counter);S.sent=S.sent.filter(o=>o.id!==t.counter&&o.state!=='no'&&o.state!=='yes');
  const o={id:++S.seq,to:t.to,give,get,state:'wait',again:t.again};S.sent.push(o);play('tap');draw();later(1700+Math.random()*900,()=>answer(o.id));},
 recall(id){S.sent=S.sent.filter(o=>o.id!=id);draw();},
 agree(id){const o=S.sent.find(x=>x.id==id);if(!o||blocked(o))return;if(!canPay(seat(o.by),o.get))return settle(o,'no',o.by,'Sorry, it is gone');deal(o.by,o.get,o.give);say(o.by,'Thank you!');settle(o,'yes',o.by,`You traded with ${NAME[o.by]}`);},
 yes(id){const o=S.offers.find(x=>x.id==id);if(!o||o.by||blocked(o))return;S.offers=S.offers.filter(x=>x!==o);S.trade=null;if(!canPay(seat(o.from),o.get))return say(o.from,'Sorry, it is gone.',true);deal(o.from,o.get,o.give);say(o.from,'Thank you!');},
 no(id){const o=S.offers.find(x=>x.id==id);if(o)S.refused.add(key(o.from,o));S.offers=S.offers.filter(x=>x!==o);play('tap');draw();},
 counter(id){const o=S.offers.find(x=>x.id==id)||S.sent.find(x=>x.id==id),net=zero();for(const g of GOODS)net[g]=(o.get[g]||0)-Math.min(o.give[g]||0,mine(g));S.trade={to:o.from||o.by,net,counter:o.id,again:true};draw();},
 // abilities can be taken back until the round ends
 gift(){const s=me();S.tip='';
  if(s.gift==='set'){if(!GIFT.back())return;if(S.giftBack)for(const g of GOODS)s.goods[g]+=S.giftBack[g];for(const k of s.hand){if(k.placed.includes('gift'))k.placed=k.placed.map(()=>false);k.twice=false;}S.giftBack=null;s.gift='ready';play('tap');return draw();}
  if(s.gift!=='ready')return;if(S.me==='nandi'||S.me==='naga'){S.giftOpen=true;S.giftPlus=zero();}else if(S.picking)S.picking=false;else if(s.hand.some(GIFT.ok))S.picking=true;else S.tip=S.me==='garuda'?'Fill a card first. Then it can pay twice.':'All your cards are full already.';draw();},
 bless(id){const k=me().hand.find(x=>x.id===id);if(!GIFT.ok(k))return;if(S.me==='garuda')k.twice=true;else k.placed=k.needs.map(()=>'gift');me().gift='set';S.picking=false;play('lamp');draw();},
 plus(g){if(total(S.giftPlus)<G.R.take){S.giftPlus[g]++;play('tap');draw();}},
 minus(g){if(S.giftPlus[g]){S.giftPlus[g]--;play('tap');draw();}},
 takeAll(){if(total(S.giftPlus)!==G.R.take)return;change(Object.fromEntries(GOODS.map(g=>[g,me().goods[g]+S.giftPlus[g]])));},
 see(g){if(mine(g)>=G.R.give)change(sight(G,me().goods,g));},
 end(){const k=me().hand.find(x=>!full(x)&&!missing(x).length);if(k&&!S.ask){S.ask=k.id;return draw();}S.ask=null;finish();},
 anyway(){S.ask=null;finish();},
 keep(id){const d=G.draw.find(x=>x.id===id);if(me().hand.length>=G.R.table){S.swapFor=d;return draw();}me().hand.push(card(d));begin();},
 drop(id){me().hand=me().hand.filter(k=>k.id!==id);me().hand.push(card(S.swapFor));S.swapFor=null;begin();},
 leave(){S.swapFor=null;begin();},
 again(){const k=S.me;fresh();S.me=k;draw();}
};
function change(next){const s=me();S.giftBack=Object.fromEntries(GOODS.map(g=>[g,s.goods[g]-next[g]]));flash=GOODS.filter(g=>S.giftBack[g]);s.goods=next;s.gift='set';S.giftOpen=false;S.giftPlus=null;play('trade');draw();}
function begin(){S.phase='play';play('lamp');draw();live();}

/* end of a round: everything happens on the table itself */
function fly(from,to,html,cls=''){if(STILL||!from||!to)return;const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),n=document.createElement('div');n.className='fly '+cls;n.innerHTML=html;n.style.cssText=`left:${a.x+a.width/2-(cls?80:20)}px;top:${a.y+a.height/2-(cls?45:20)}px`;document.body.append(n);
 n.animate([{transform:'none',opacity:1},{transform:`translate(${b.x+b.width/2-a.x-a.width/2}px,${b.y+b.height/2-a.y-a.height/2}px) scale(${cls?.35:.8})`,opacity:.9}],{duration:FAST?80:650,easing:'ease-in-out'}).finished.then(()=>n.remove());}
const at=s=>root.querySelector(s);
async function finish(){
 quiet();Object.assign(S,{tip:'',phase:'resolve',offers:[],sent:[],trade:null,picking:false});draw();await sleep(350);
 const s=me(),bots=others().map(seat);tradeOut(G,bots,30);
 for(const b of bots){useMarket(G,b);useGift(G,b);fill(G,b);}
 const ready=pay(s);S.log.push(total(s.goods));
 for(const k of ready){k.glow=true;draw();play('lamp');await sleep(350);const out=at(`[data-card=${k.id}] .out`);
  if(k.kind==='points')fly(out,at(`[data-score=${S.me}]`),lamp());else if(k.kind==='income')fly(at(`[data-card=${k.id}]`),at('.panel.income'),`<img src="./${k.id}.webp" alt="">`,'is-card');else for(const g of new Set(k.makes))fly(out,at(`[data-good=${g}]`),good(g));
  await sleep(650);reward(s,k);if(k.kind==='workshop')flash=[...new Set(k.makes)];k.glow=false;if(k.kind==='income'&&!G.R.incomeStays)s.hand=s.hand.filter(x=>x!==k);draw();await sleep(250);}
 for(const b of bots){const was=b.points,cards=pay(b);cards.forEach(k=>reward(b,k));const built=cards.find(k=>k.kind==='income');clear(G,b);
  if(b.points>was)say(b.kul,`+${b.points-was}${lamp()}`);else if(built)say(b.kul,'More income!');else if(cards.length)say(b.kul,'More goods!');}
 clear(G,s);S.giftBack=null;draw();await sleep(1100);
 if(isLast(G)){finalPoints(G);S.phase='over';play('lamp');return draw();}
 startRound(G);for(const g of GOODS)if(s.income[g])fly(at(`[data-grow=${g}]`),at(`[data-good=${g}]`),good(g));flash=GOODS.filter(g=>s.income[g]);draw();await sleep(900);
 reveal(G);for(const b of bots)take(G,b,choose(G,b));S.phase='draw';draw();
}

/* drawing */
const icons=o=>GOODS.flatMap(g=>Array(o[g]||0).fill(`<i class="g">${good(g)}</i>`)).join(''),words=o=>GOODS.filter(g=>o[g]).map(g=>`${o[g]} ${WORD[g]}`).join(' and ');
const face=(k,no)=>`<img class="face" src="./${k}-${no?'no':'glad'}.webp" alt="" width="300" height="300">`;
const btn=(act,arg,cls,body,label,off)=>`<button class="${cls}" data-act="${act}" data-arg="${arg}" ${label?`aria-label="${label}"`:''} ${off?'disabled':''}>${body}</button>`;
const lampN=n=>`<b class="pts">${lamp()}<span>${n}</span></b>`,sr=t=>`<span class="sr">${t}</span>`;
const plusN=o=>GOODS.filter(g=>o[g]).map(g=>`<span><i class="g">${good(g)}</i><b>+${o[g]}</b></span>`).join('');
function output(k){const x=k.twice?'<em class="twice">×2</em>':'';
 if(k.kind==='points')return `<div class="out is-points">${lamp()}<b>+${k.points}</b>${x}</div>`;
 if(k.kind==='income')return `<div class="out is-income">${plusN(tally(k.income))}<small>every round</small>${x}</div>`;
 return `<div class="out is-goods">${k.makes.map(g=>`<i class="g">${good(g)}</i>`).join('')}${x}</div>`;}
const says=k=>`${k.name}. ${KIND[k.kind]}. Needs ${words(k.cost)}. Gives ${k.points?k.points+' points':k.income?words(tally(k.income))+' every round':words(tally(k.makes))}.`;
function cardView(k,mode='hand'){
 const inHand=mode==='hand',on=inHand&&S.phase==='play'&&!S.picking,s=inHand?slots(k):k.needs.map(()=>'plain'),done=inHand&&full(k),aim=inHand&&S.picking;
 const slot=(g,i)=>s[i]==='miss'&&on?btn('want',g,'slot is-miss',good(g),`${cap(WORD[g])} is missing. Trade for it`):`<span class="slot is-${s[i]}">${good(g)}${s[i]==='in'?`<em>${icon('check')}</em>`:''}</span>`;
 const act=mode==='show'?sr(says(k)):mode!=='hand'?btn(mode,k.id,'whole','',`${mode==='keep'?'Keep':'Put away'} ${says(k)}`):aim?btn('bless',k.id,'whole','',`Choose ${says(k)}`,!GIFT.ok(k)):btn('card',k.id,'whole','',`${says(k)} ${done?'Full. Take goods back':s.includes('can')?'Place goods':k.placed.some(Boolean)?'Take goods back':'Trade for goods'}`,!on);
 return `<article class="card kind-${k.kind} ${k.needs.length>4?'is-wide':''} ${done?'is-done':''} ${k.glow?'is-glow':''} ${aim?GIFT.ok(k)?'is-aim':'is-dim':''}" data-card="${k.id}">${act}<div class="pic"><img src="./${k.id}.webp" alt="" width="500" height="270"><h3>${k.name}</h3></div><div class="flow"><div class="in">${k.needs.map(slot).join('')}</div>${icon('arrow','to')}${output(k)}</div></article>`;}
// Goods cards left, points in the middle, income right: at most three columns of two.
export function columns(hand){
 const by=['workshop','points','income'].map(t=>hand.filter(k=>k.kind===t)),cut=l=>l.length>2?[l.slice(0,Math.ceil(l.length/2)),l.slice(Math.ceil(l.length/2))]:l.length?[l]:[];
 const own=by.flatMap(l=>l.length>2?cut(l):cut(l));if(own.length<=3&&own.every(c=>c.length<=2))return own;
 const all=by.flat(),n=all.length,sizes=n>=6?[[2,2,2]]:[[1,2,2],[2,1,2],[2,2,1]],split=z=>{let i=0;return z.map(x=>all.slice(i,i+=x));},mixed=c=>c.filter(x=>new Set(x.map(k=>k.kind)).size>1).length;
 return sizes.map(split).sort((a,b)=>mixed(a)-mixed(b))[0];}
// Green arrow down: this comes to you. Red arrow up: this goes away from you.
const both=o=>`<div class="deal"><span class="gets">${sr('You get '+words(o.get))}${icon('arrow','down')}<span>${icons(o.get)}</span></span><span class="gives">${sr('You give '+words(o.give))}${icon('arrow','up')}<span>${icons(o.give)}</span></span></div>`;
function sentView(o){
 const who=o.by||(o.to==='all'?null:o.to),why=o.state==='counter'?blocked(o):'';
 const foot={wait:()=>`<p class="status">Waiting…</p>${btn('recall',o.id,'plain','Take back')}`,yes:()=>`<p class="status">${icon('check')}${o.text}</p>`,no:()=>`<p class="status">${icon('close')}${o.text}</p>`,
  counter:()=>`<p class="status">${o.text}</p>${why?`<p class="why">${why}</p>`:''}<div class="btns">${btn('agree',o.id,'yes',icon('check'),'Accept',!!why)}${btn('recall',o.id,'no',icon('close'),'Decline')}${btn('counter',o.id,'plain','Counter')}</div>`}[o.state]();
 return `<article class="note mine is-${o.state}" ${who?`data-kul="${who}"`:''}><header>${who?face(who,o.state==='no'):`<span class="group">${icon('people')}</span>`}<h3>${who?NAME[who]:'Everyone'}</h3></header>${both(o)}<div class="foot">${foot}</div></article>`;}
function offerView(o){const why=blocked(o);return `<article class="note ${o.by?'is-gone':''}" data-kul="${o.from}"><header>${face(o.from)}<h3>${NAME[o.from]}</h3><small>${o.to==='all'?'to all':'only to you'}</small></header>${both(o)}${o.by?`<p class="status">${NAME[o.by]} took it</p>`:`${why?`<p class="why">${why}</p>`:''}<div class="btns">${btn('yes',o.id,'yes',icon('check'),'Accept',!!why)}${btn('no',o.id,'no',icon('close'),'Decline')}${btn('counter',o.id,'plain','Counter')}</div>`}</article>`;}
function tradeView(){
 const t=S.trade,m=market(),chip=(k,b)=>`<button class="chip" data-act="to" data-arg="${k}" aria-pressed="${t.to===k}">${b}</button>`,title=t.counter?`Counteroffer to ${NAME[t.to]}`:'New offer';
 const list=fits(),need=GOODS.filter(g=>t.net[g]>0||t.want===g),taken=GOODS.reduce((n,g)=>n+Math.max(0,t.net[g]),0);
 const strip=t.counter?'':m?`<p>3 of one good for 1 other.</p>`:list.length?`${list.map(o=>`<div class="ready" data-kul="${o.from}">${face(o.from)}<b>${NAME[o.from]} offers</b>${both(o)}${btn('yes',o.id,'yes',icon('check'),`Accept: get ${words(o.get)} for ${words(o.give)}`)}</div>`).join('')}`:need.length?`<p>${GOODS.some(g=>t.want===g&&!has(t.to,g))?`Nobody has ${WORD[t.want]} right now.`:`Nobody offers ${need.map(g=>WORD[g]).join(' or ')} yet. Make your own offer.`}</p>`:'<p>Choose what you want and what you give.</p>';
 return `<div class="veil"><section class="pop trade" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1"><header><h2>${title}</h2>${btn('close','','round',icon('close'),'Close')}</header>
 ${t.counter?'':`<div class="chips">${chip('all','Everyone')}${others().map(k=>chip(k,face(k)+NAME[k])).join('')}${me().market?chip('market','Market'):''}</div><div class="strip">${strip}</div>`}
 <div class="swap"><b class="lab">${t.to==='all'?'All others have':m?'Market has':NAME[t.to]+' has'}</b>${GOODS.map(g=>{const n=has(t.to,g)-(m?taken:Math.max(0,t.net[g]));return `<div class="theirs ${n?'':'is-none'}"><i class="g">${good(g)}</i><b>${n}</b></div>`;}).join('')}
 <b class="lab is-get">You get</b>${GOODS.map(g=>{const n=Math.max(0,t.net[g]),u=m&&t.net[g]<0?3:1;return btn('more',g,'pull get '+(n?'on':''),icon('arrow','down')+(n?`<i class="g">${good(g)}</i><b>${n}</b>`:'<b>0</b>'),`Get one ${WORD[g]}`,t.net[g]+u>0&&!can({...t.net,[g]:t.net[g]+u}));}).join('')}
 <b class="lab is-give">You give</b>${GOODS.map(g=>{const n=Math.max(0,-t.net[g]);return btn('less',g,'pull give '+(n?'on':''),icon('arrow','up')+(n?`<i class="g">${good(g)}</i><b>${n}</b>`:'<b>0</b>'),`Give ${m?3:1} ${WORD[g]}`,(m&&t.net[g]<=0?3:1)-t.net[g]>mine(g));}).join('')}
 <b class="lab">You have then</b>${GOODS.map(g=>`<div class="have ${t.net[g]>0?'plus':t.net[g]<0?'minus':''}"><i class="g">${good(g)}</i><b>${mine(g)+t.net[g]}</b></div>`).join('')}</div>
 ${btn('send','','main big',m?'Trade':t.to==='all'?'Offer to everyone':'Offer to '+NAME[t.to],'',!dealOk())}</section></div>`;}
const tile=o=>GOODS.filter(g=>o[g]).map(g=>`<span class="have"><i class="g">${good(g)}</i><b>${o[g]}</b></span>`).join('');
const starts=v=>tile({[v.a]:3,[v.b]:2}),yields=v=>`<span class="yield">${plusN({[v.a]:2,[v.b]:1})}</span>`;
function cardsView(){ // every card side by side: one column for each Kul, one row for each kind
 const row=(name,f)=>`<tr><th scope="row">${name}</th>${SEATS.map(k=>`<td data-kul="${k}">${f(KULS[k],k)}</td>`).join('')}</tr>`,start=t=>v=>cardView(card(v.start.find(k=>k.kind===t)),'show'),pile=late=>['workshop','income','points'].flatMap(t=>DECK.filter(k=>!!k.late===late&&k.kind===t)).map(k=>cardView(card(k),'show')).join('');
 return `<div class="veil"><section class="pop allcards" role="dialog" aria-modal="true" tabindex="-1" aria-label="All cards"><header><h2>All cards</h2>${btn('close','','round',icon('close'),'Close')}</header>
 <div class="wide"><table><thead><tr><td></td>${SEATS.map(k=>`<th scope="col" data-kul="${k}">${face(k)}<b>${NAME[k]}</b></th>`).join('')}</tr></thead><tbody>${row('Starts with',v=>`<div class="tiles">${starts(v)}</div>`)}${row('Every round',yields)}${row('Makes goods',start('workshop'))}${row('Gives points',start('points'))}${row('Raises income',start('income'))}${row('Once per match',v=>`<p class="power"><b>${v.gift[0]}</b>${v.gift[1]}</p>`)}</tbody></table></div>
 <h3>New cards in rounds 2 and 3, the same for everyone</h3><div class="pile">${pile(false)}</div><h3>New cards in rounds 4 and 5</h3><div class="pile">${pile(true)}</div></section></div>`;}
function overlay(){
 if(S.cards)return cardsView();
 if(S.phase==='start')return `<div class="veil choose"><section class="pop" role="dialog" aria-modal="true" tabindex="-1" aria-label="Choose your Kul"><h1>Choose your Kul</h1><p class="goal">Trade goods, fill your cards. Most points after ${G.R.rounds} rounds wins.</p>
  <div class="kuls">${Object.entries(KULS).map(([k,v])=>`<button class="kul" data-kul="${k}" data-act="kul" data-arg="${k}" aria-pressed="${S.me===k}"><span class="arch">${face(k)}</span><span class="who"><b>${v.name}</b><i>${v.quality}</i></span><span class="facts"><span><small>You start with</small><span class="tiles">${starts(v)}</span></span><span><small>At the start of every round</small>${yields(v)}</span><span class="power"><small>Once per match</small><b>${v.gift[0]}</b>${v.gift[1]}</span></span></button>`).join('')}</div>${btn('begin','','main big','Play as '+NAME[S.me])}</section></div>`;
 if(S.phase==='over'){const l=SEATS.map(k=>[k,seat(k).points]).sort((a,b)=>b[1]-a[1]),top=l[0][1],p=Math.floor(me().leftover/G.R.left);return `<div class="veil"><section class="pop end" role="dialog" aria-modal="true" tabindex="-1" aria-label="Result"><h1>${me().points===top?'You win!':NAME[l[0][0]]+' wins'}</h1><ol>${l.map(([k,n])=>`<li data-kul="${k}" class="${n===top?'is-top':''}">${face(k,n!==top)}<b>${NAME[k]}</b>${lampN(n)}</li>`).join('')}</ol>${p?`<p>Your ${me().leftover} goods left over gave ${p} point${p>1?'s':''}.</p>`:''}${btn('again','','main big','Play again')}</section></div>`;}
 if(S.phase==='draw')return S.swapFor?`<div class="veil"><section class="pop pickcard" role="dialog" aria-modal="true" tabindex="-1" aria-label="Which card goes?"><h2>Your table is full. Which card goes?</h2><div class="pile">${columns(me().hand).flat().map(k=>cardView(k,'drop')).join('')}</div>${btn('leave','','plain big','Keep my cards')}</section></div>`
  :`<div class="veil"><section class="pop pickcard" role="dialog" aria-modal="true" tabindex="-1" aria-label="Choose one new card"><h2>Choose one new card</h2><div class="two">${G.draw.map(k=>cardView(card(k),'keep')).join('')}</div></section></div>`;
 if(S.giftOpen){
  const [n,text]=KULS[S.me].gift,left=G.R.take-total(S.giftPlus),body=S.me==='nandi'?`<div class="four">${GOODS.map(g=>`<div class="takeit">${btn('plus',g,'grab',`<i class="g">${good(g)}</i><b>+${S.giftPlus[g]}</b>`,`Take one ${WORD[g]}`,!left)}${btn('minus',g,'round','−',`One ${WORD[g]} less`,!S.giftPlus[g])}</div>`).join('')}</div>${btn('takeAll','','main big',left?`Choose ${left} more`:'Take them','',!!left)}`
   :`<div class="list">${GOODS.map(g=>btn('see',g,'turn',`<span class="gives">${icon('arrow','up')}<span>${icons({[g]:G.R.give})}</span></span><span class="gets">${icon('arrow','down')}<span>${icons(Object.fromEntries(GOODS.filter(x=>x!==g).map(x=>[x,G.R.each])))}</span></span>`,`Give ${G.R.give} ${WORD[g]}, take ${G.R.each} of each other good`,mine(g)<G.R.give)).join('')}</div>`;
  return `<div class="veil"><section class="pop power-pop" data-kul="${S.me}" role="dialog" aria-modal="true" tabindex="-1" aria-label="${n}">${btn('close','','round',icon('close'),'Close')}<span class="arch">${face(S.me)}</span><h2>${n}</h2><p>${text}</p>${body}</section></div>`;}
 if(S.ask)return `<div class="veil"><section class="pop" role="dialog" aria-modal="true" tabindex="-1" aria-label="End the round?"><h2>You can still fill ${me().hand.find(k=>k.id===S.ask).name}.</h2><div class="btns">${btn('close','','main big','Go back')}${btn('anyway','','plain big','End round')}</div></section></div>`;
 return S.trade?tradeView():'';}
function giftView(on){
 const s=me(),[n,text]=KULS[S.me].gift;if(s.gift==='used')return '';
 const back=s.gift==='set'&&GIFT.back(),line=s.gift==='later'?`From round ${G.R.giftFrom}`:s.gift==='set'?back?'Take back':'Used':S.picking?'Choose a card. Click here to stop.':text;
 return `<button class="gift is-${S.picking?'picking':s.gift}" data-kul="${S.me}" data-act="gift" data-arg="" aria-label="${n}. ${text} ${line===text?'':line}" ${on&&(s.gift==='ready'||back)?'':'disabled'}>${face(S.me)}<span><b>${n}</b><small>${line}</small></span></button>`;}
function view(){
 const on=S.phase==='play',s=me(),busy=S.sent.filter(o=>o.state==='wait'||o.state==='counter').length,R=G.R.rounds;
 return {
 bar:`<h1>Confluence of Kuls</h1><div class="rounds" role="img" aria-label="Round ${G.round} of ${R}"><b>Round ${G.round} of ${R}</b><span>${Array.from({length:R},(_,i)=>`<i class="${i+1<G.round?'was':i+1===G.round?'now':''}">${i+1}</i>`).join('')}</span></div><div class="tools">${btn('cards','','plain','All cards')}${btn('mute','','round',icon(isMuted()?'mute':'sound'),isMuted()?'Turn sound on':'Turn sound off')}</div>`,
 offers:`<h2>Offers for you</h2>${S.offers.filter(o=>GOODS.every(g=>s.goods[g]>=(o.give[g]||0))).map(offerView).join('')||'<p class="none">None yet</p>'}`,
 scores:`<h2>Points</h2><ul>${[S.me,...others()].map(k=>`<li data-kul="${k}" data-score="${k}" class="${k===S.me?'me':''}"><img src="../assets/${k}.webp" alt="" width="160" height="160"><span>${k===S.me?'You':NAME[k]}</span>${lampN(seat(k).points)}</li>`).join('')}</ul>`,
 people:others().map(k=>{const b=S.bubble[k];return `<button class="person ${b?'talks':''}" data-kul="${k}" data-act="trade" data-arg="${k}" aria-label="Trade with ${NAME[k]}" ${on?'':'disabled'}>${b?`<q>${b.text}</q>`:''}<span class="arch">${face(k,b?.no)}</span><b>${NAME[k]}</b></button>`;}).join(''),
 goods:GOODS.map(g=>{const n=onCards(s,g);return `<div class="stock ${mine(g)?'':'is-none'} ${flash.includes(g)?'pop-in':''}" data-good="${g}" aria-label="${cap(WORD[g])}: ${mine(g)}${n?`, ${n} on cards`:''}"><i class="g">${good(g)}</i><b>${mine(g)}</b><small>${n?n+' on cards':''}</small></div>`;}).join('')+giftView(on),
 hand:columns(s.hand).map(c=>`<div class="col">${c.map(k=>cardView(k)).join('')}</div>`).join(''),
 tip:S.tip?`<p>${S.tip}</p>`:'',
 sent:`<h2>Your offers</h2><button class="new ${S.sent.length?'is-small':''}" data-act="trade" data-arg="all" ${on&&busy<G.R.open?'':'disabled'} aria-label="New offer"><b>+</b><span>New offer</span></button>${S.sent.map(sentView).join('')}`,
 income:`<h2>At the start of every round</h2><ul>${GOODS.map(g=>`<li data-grow="${g}" class="${s.income[g]?'':'is-none'}"><i class="g">${good(g)}</i><b>+${s.income[g]}</b></li>`).join('')}</ul>${s.built.length?`<div class="built">${s.built.map(id=>{const k=[...KULS[S.me].start,...DECK].find(x=>x.id===id);return `<img src="./${id}.webp" alt="${k.name}" title="${k.name}: ${words(tally(k.income))} every round">`;}).join('')}</div>`:''}`,
 done:btn('end','','main big','End round','',!on),
 over:overlay()};}
const last={};
function draw(){
 if(S.trade)for(const g of GOODS)while(S.trade.net[g]>0&&!can(S.trade.net))S.trade.net[g]--; // others may have traded it away meanwhile
 const v=view(),a=document.activeElement,was=a?.dataset?.act&&[a.dataset.act,a.dataset.arg];
 for(const [n,html] of Object.entries(v))if(last[n]!==html){const box=at(`[data-region=${n}]`),pop=box.querySelector('.veil'),top=pop?.scrollTop,open=n==='over'&&!last.over&&html;last[n]=html;box.innerHTML=html;if(open)box.querySelector('.pop').focus();else if(top)box.querySelector('.veil')?.scrollTo(0,top);box.classList.toggle('is-same',!!pop&&!open);}
 const modal=!!v.over;for(const n of ['bar','offers','scores','people','goods','hand','sent','income','done'])at(`[data-region=${n}]`).inert=modal;
 if(was&&!document.activeElement?.dataset?.act){const b=[...root.querySelectorAll(`[data-act="${was[0]}"]`)].find(x=>x.dataset.arg===was[1]&&!x.disabled);(b||at('.pop'))?.focus({preventScroll:true});}
 flash=[];
}
root.innerHTML=`<header class="bar" data-region="bar"></header><main><section class="side left"><div class="offers" data-region="offers" aria-live="polite"></div><div class="panel scores" data-region="scores"></div></section><section class="mid"><div class="people" data-region="people" aria-live="polite"></div><div class="goods" data-region="goods"></div><div class="tip" data-region="tip" role="status"></div><div class="hand" data-region="hand"></div></section><section class="side right"><div class="sent" data-region="sent" aria-live="polite"></div><div class="panel income" data-region="income"></div><div class="done" data-region="done"></div></section></main><div data-region="over"></div>`;
const open=()=>S.trade||S.giftOpen||S.ask||S.cards;
root.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)return ACT[b.dataset.act](b.dataset.arg);if(e.target.classList.contains('veil')&&open())return ACT.close();});
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(S.picking){S.picking=false;return draw();}if(open())ACT.close();});
fresh();draw();if(location.search){window.draftState=S;window.draftGame=()=>G;}
