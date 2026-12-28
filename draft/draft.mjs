// The whole game on one page: menu, solo match, lobby and shared match. The rules and the computer players live in
// game.mjs and are the same ones the balance run measures and the server uses. In a shared match (S.online) the server
// decides, see online.mjs. ?rounds=8 plays longer, ?income=stay keeps income cards.
import {good as drawing,icon,lamp} from '../src/icons.mjs';
import {play,goods as rustle,wake,isMuted,setMuted,music,musicOn,setMusic,musicState} from './sound.mjs';
import {makeTour} from './tour.mjs';
import {makeOnline} from './online.mjs';
import {GOODS,ANY,KULS,DECK,SEATS,ALL,KIND,tally,zero,full,free,onCards,canPay,newGame,isLast,goodsOf,cardsOf,pay,reward,clear,grow,startRound,reveal,finalPoints,gain,wish,useMarket,useGift,fill,place,bless,pickOwed,choose,take,calm,tradeOut,swap,sight,card,put,slots as slotsOf,unlay} from './game.mjs';
const Q=new URLSearchParams(location.search),FAST=Q.has('fast'),STILL=matchMedia('(prefers-reduced-motion:reduce)').matches;
const WORD={grain:'grain',timber:'wood',ore:'stone',herbs:'herbs',any:'any resource'},cap=s=>s[0].toUpperCase()+s.slice(1),KUL=Object.fromEntries(SEATS.map(k=>[k,KULS[k].name])),NAME={...KUL},esc=t=>String(t).replace(/[&<>"']/g,x=>`&#${x.charCodeAt(0)};`);
const KEEP='confluence-draft',saved=(()=>{try{return JSON.parse(localStorage.getItem(KEEP))||{};}catch{return {};}})();
const S={me:SEATS.includes(saved.me)?saved.me:'nandi',ways:(Q.get('ways')||saved.ways)==='own'?'own':'same',gentle:Q.has('gentle')?Q.get('gentle')!=='0':saved.gentle!==false,toured:!!saved.toured},root=document.querySelector('#draft'),pick=a=>a[Math.floor(Math.random()*a.length)],total=o=>GOODS.reduce((n,g)=>n+(o[g]||0),0);
let G,flash=[],timers=[];
const me=()=>G.seats[S.me],seat=k=>G.seats[k],others=()=>SEATS.filter(k=>k!==S.me),mine=g=>free(me(),g);
const sleep=ms=>new Promise(r=>setTimeout(r,FAST?ms/12:ms)),later=(ms,f)=>timers.push(setTimeout(f,FAST?ms/12:ms)),quiet=()=>{timers.forEach(clearTimeout);timers=[];};

function lay(){G=newGame(Math.random,{incomeStays:Q.get('income')==='stay',rounds:+Q.get('rounds')||5,ways:S.ways,gentle:S.gentle});for(const k of others())calm(G,seat(k));}
function fresh(){quiet();lay();
 Object.assign(NAME,KUL);Object.assign(S,{online:false,players:null,leaving:false,phase:'start',offers:[],sent:[],refused:new Set(),trade:null,cards:Q.get('view')==='cards',picking:false,giftOpen:false,giftPlus:null,giftBack:null,owed:null,tip:'',bubble:{},ask:null,seq:0,log:[],swapFor:null,look:null});}
const slots=k=>slotsOf(me(),k);
const missing=k=>{const s=slots(k);return k.needs.filter((g,i)=>s[i]==='miss');};

/* the other three really play: they offer, take each other's offers and answer yours */
function say(k,text,no=false){const id=++S.seq;S.bubble[k]={text,no,id};draw();setTimeout(()=>{if(S.bubble[k]?.id===id){delete S.bubble[k];draw();}},4200);}
const key=(k,o)=>k+JSON.stringify([o.get,o.give]);
function live(){quiet();S.refused.clear();later(1500,tick);}
function tick(){
 if(S.phase!=='play')return;later(1300+Math.random()*1200,tick);if(S.hold)return; // the checks can ask the others to wait
 const k=pick(others()),s=seat(k),now=Date.now(),old=FAST?600:7000;
 // offers stay honest: what somebody no longer has or wants is withdrawn
 S.offers=S.offers.filter(o=>o.by||o.from!==k||canPay(s,o.get)&&gain(G,s,o.give,o.get)>-.05);
 // an open offer can be snatched by another Kul
 const hit=s.deals!==0&&S.offers.find(o=>!o.by&&o.to==='all'&&o.from!==k&&now-o.born>old&&canPay(s,o.give)&&canPay(seat(o.from),o.get)&&gain(G,s,o.get,o.give)>.1);
 if(hit){swap(s,seat(hit.from),{get:hit.get,give:hit.give});if(s.deals)s.deals--;hit.by=k;later(3000,()=>{S.offers=S.offers.filter(o=>o!==hit);draw();});return draw();}
 if(!S.offers.some(o=>o.from===k)&&!S.sent.some(o=>o.state==='wait'||o.state==='counter'&&o.by===k)){
  const w=wish(G,s,[...others().filter(x=>x!==k).map(seat),me()]);
  if(w){const o={id:++S.seq,from:k,to:'all',get:w.give,give:w.get,born:now};if(!S.refused.has(key(k,o))){S.offers.push(o);if(GOODS.every(g=>me().goods[g]>=(o.give[g]||0)))play('offer');}}}
 draw();
}
function deal(k,iGet,iGive){swap(me(),seat(k),{get:iGet,give:iGive});play('yes');rustle(GOODS.filter(g=>iGet[g]),.42);flash=GOODS.filter(g=>iGet[g]||iGive[g]);}
function settle(o,state,by,text){o.state=state;o.by=by;o.text=text;draw();if(state!=='counter')setTimeout(()=>{S.sent=S.sent.filter(x=>x!==o);draw();},state==='yes'?4000:9000);}
function answer(id){
 const o=S.sent.find(x=>x.id===id);if(!o||o.state!=='wait'||S.phase!=='play')return;
 if(!canPay(me(),o.give))return settle(o,'no',null,'You no longer have enough');
 const asked=o.to==='all'?others().sort(()=>Math.random()-.5):[o.to],able=asked.filter(k=>canPay(seat(k),o.get)),likes=(k,give)=>gain(G,seat(k),give,o.get),yes=able.find(k=>likes(k,o.give)>=(o.again?-.4:-.05));
 if(yes){deal(yes,o.get,o.give);S.offers=S.offers.filter(x=>x.from!==yes);say(yes,'Gladly!');return settle(o,'yes',yes,`${NAME[yes]} accepted`);}
 if(!o.again)for(const k of able){const g=GOODS.filter(x=>o.give[x]).sort((a,b)=>mine(b)-mine(a))[0],give={...o.give,[g]:o.give[g]+1};
  if(likes(k,give)>=0){o.give=give;play('offer');say(k,'One more, please.');return settle(o,'counter',k,`${NAME[k]} asks for more`);}}
 play('no');if(o.to==='all'){asked.forEach(k=>say(k,'No, thank you.',true));return settle(o,'no',null,'Nobody wants this');}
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
 begin(){remember();music();lay();S.phase='play';draw();live();},
 // The tutorial is a match with Nandi; the Kul and the cards chosen before are kept for the next match.
 learn(){N.close();remember();music();S.kept={me:S.me,ways:S.ways};S.me='nandi';S.ways='same';lay();S.phase='play';draw();live();tour.start(true);},
 help(){if(S.phase==='play')tour.start(false);},
 music(){setMusic(!musicOn());draw();},
 mute(){setMuted(!isMuted());draw();},
 kul(k){S.me=k;remember();if(S.phase==='lobby')N.send({type:'kul',kul:k});else draw();},
 // menu and leaving
 menu(){quiet();if(N.state!=='off')N.close();fresh();S.phase='menu';draw();},
 solo(){N.close();fresh();draw();},
 back(){if(S.phase==='start')return ACT.menu();if(S.phase==='lobby'){if(N.table)N.send({type:'leave'});else ACT.menu();return;}S.leaving=true;draw();},
 quitMatch(){S.leaving=false;if(S.online){N.send({type:'leave'});fresh();S.phase='lobby';return draw();}restore();ACT.menu();},
 cards(){S.cards=true;draw();},
 card(id){const k=me().hand.find(x=>x.id===id);if(!k||S.phase!=='play')return;const s=slots(k),was=[...k.placed];S.tip='';
  if(s.includes('can')){place(me(),k);const laid=k.needs.map((g,i)=>k.placed[i]&&!was[i]?g===ANY?k.placed[i]:g:null).filter(Boolean);rustle(laid);if(full(k))play('full',.15+.2*new Set(laid).size);}
  else if(k.placed.some(Boolean))unlay(me(),k);else S.tip='Click a missing resource to trade for it.';
  if(!s.includes('can'))play('tap');draw();},
 want(g){openTrade('all',g===ANY?null:g);},
 // a "?" field: the next click puts another good on it
 other(a){const [id,i]=a.split('.'),k=me().hand.find(x=>x.id===id);if(!k||S.phase!=='play')return;const now=GOODS.indexOf(k.placed[i]);for(let n=1;n<4;n++){const g=GOODS[(now+n)%4];if(mine(g)>0){k.placed[i]=g;rustle([g]);return draw();}}},
 ways(w){if(S.phase==='lobby')return N.send({type:'options',ways:w});S.ways=w;remember();lay();draw();},
 time(t){const time=+t;keepTime(time);N.send({type:'options',time});},
 level(l){if(S.phase==='lobby')return N.send({type:'options',gentle:l==='gentle'});S.gentle=l==='gentle';remember();lay();draw();},
 trade(k){openTrade(k||'all');},
 to(k){const t=S.trade,m=k==='market'||t.to==='market';t.to=k;if(m)t.net=zero();for(const g of GOODS)while(t.net[g]>0&&!can(t.net))t.net[g]--;draw();},
 // The market only deals in threes, so one click gives three.
 more(g){const n=S.trade.net,u=market()&&n[g]<0?3:1,next={...n,[g]:n[g]+u};if(next[g]<=0||can(next)){S.trade.net=next;play('tap');draw();}},
 less(g){const n=S.trade.net,u=market()&&n[g]<=0?3:1;if(u-n[g]<=mine(g)){n[g]-=u;play('tap');draw();}},
 look(id){S.look=id;play('tap');draw();},
 close(){S.leaving=false;S.look=null;S.trade=null;S.ask=null;S.giftOpen=false;S.giftPlus=null;S.cards=false;draw();},
 send(){const t=S.trade,give={},get={};for(const g of GOODS)t.net[g]>0?get[g]=t.net[g]:t.net[g]<0&&(give[g]=-t.net[g]);if(!dealOk())return;
  if(market()){for(const g of GOODS)me().goods[g]+=(get[g]||0)-(give[g]||0);me().market-=total(get);flash=[...Object.keys(get),...Object.keys(give)];S.trade=null;rustle([...Object.keys(give),...Object.keys(get)]);return draw();}
  S.trade=null;S.offers=S.offers.filter(o=>o.id!==t.counter);S.sent=S.sent.filter(o=>o.id!==t.counter&&o.state!=='no'&&o.state!=='yes');
  const o={id:++S.seq,to:t.to,give,get,state:'wait',again:t.again};S.sent.push(o);play('tap');draw();if(!tour.busy())later(1700+Math.random()*900,()=>answer(o.id));},
 recall(id){S.sent=S.sent.filter(o=>o.id!=id);draw();},
 agree(id){const o=S.sent.find(x=>x.id==id);if(!o||blocked(o))return;if(!canPay(seat(o.by),o.get))return settle(o,'no',o.by,'Sorry, it is gone');deal(o.by,o.get,o.give);say(o.by,'Thank you!');settle(o,'yes',o.by,`You traded with ${NAME[o.by]}`);},
 yes(id){const o=S.offers.find(x=>x.id==id);if(!o||o.by||blocked(o))return;S.offers=S.offers.filter(x=>x!==o);S.trade=null;if(!canPay(seat(o.from),o.get))return say(o.from,'Sorry, it is gone.',true);deal(o.from,o.get,o.give);say(o.from,'Thank you!');},
 no(id){const o=S.offers.find(x=>x.id==id);if(o)S.refused.add(key(o.from,o));S.offers=S.offers.filter(x=>x!==o);play('tap');draw();},
 counter(id){const o=S.offers.find(x=>x.id==id)||S.sent.find(x=>x.id==id),net=zero();for(const g of GOODS)net[g]=(o.get[g]||0)-Math.min(o.give[g]||0,mine(g));S.trade={to:o.from||o.by,net,counter:o.id,again:true};draw();},
 // abilities can be taken back until the round ends
 gift(){const s=me();S.tip='';
  if(s.gift==='set'){if(!GIFT.back())return;if(S.giftBack)for(const g of GOODS)s.goods[g]+=S.giftBack[g];for(const k of s.hand){if(k.placed.includes('gift'))k.placed=k.placed.map(()=>false);k.twice=false;k.extra=0;}S.giftBack=null;s.gift='ready';play('tap');return draw();}
  if(s.gift!=='ready')return;if(S.me==='nandi'||S.me==='naga'){S.giftOpen=true;S.giftPlus=zero();}else if(S.picking)S.picking=false;else if(s.hand.some(GIFT.ok))S.picking=true;else S.tip=S.me==='garuda'?'Fill a card first. Then it can pay twice.':'All your cards are full already.';draw();},
 bless(id){const k=me().hand.find(x=>x.id===id);if(!GIFT.ok(k))return;if(S.me==='garuda')k.twice=true;else bless(G,k);me().gift='set';S.picking=false;play('full');draw();},
 plus(g){if(total(S.giftPlus)<toTake()){S.giftPlus[g]++;rustle([g]);draw();}},
 minus(g){if(S.giftPlus[g]){S.giftPlus[g]--;play('tap');draw();}},
 takeAll(){if(total(S.giftPlus)!==toTake())return;if(S.owed){const done=S.owed;for(const g of GOODS)me().goods[g]+=S.giftPlus[g];flash=GOODS.filter(g=>S.giftPlus[g]);S.owed=S.giftPlus=null;rustle(flash);draw();return done();}
  change(Object.fromEntries(GOODS.map(g=>[g,me().goods[g]+S.giftPlus[g]])));},
 see(g){if(mine(g)>=G.R.give)change(sight(G,me().goods,g));},
 end(){const k=me().hand.find(x=>!full(x)&&!missing(x).length);if(k&&!S.ask){S.ask=k.id;return draw();}S.ask=null;finish();},
 anyway(){S.ask=null;finish();},
 keep(id){const d=me().draw.find(x=>x.id===id);if(me().hand.length>=G.R.table){S.swapFor=d;return draw();}put(me(),d);begin();},
 drop(id){me().hand=me().hand.filter(k=>k.id!==id);put(me(),S.swapFor);S.swapFor=null;begin();},
 leave(){S.swapFor=null;begin();},
 again(){if(S.kept){restore();return ACT.menu();}fresh();draw();},
 // lobby
 multi(){quiet();fresh();S.phase='lobby';draw();N.connect();},
 enter(){const n=at('#name')?.value.trim();if(!n)return at('#name')?.focus();N.note='';N.enter(n).catch(e=>{N.note=e.message;draw();});},
 host(){wake();N.send({type:'create',kul:S.me,ways:S.ways,gentle:S.gentle,time:remembered().time});},
 join(c){N.send({type:'join',code:c,kul:S.me});},
 decline(c){N.send({type:'decline',code:c});},
 invite(id){N.send({type:'invite',id});},
 away(id){N.send({type:'remove',id});},
 launch(){N.send({type:'start'});}
};
// The same moves in a shared match: they go to the server, and the table is drawn when the answer comes.
const sendCard=id=>{const k=me().hand.find(x=>x.id===id);N.command({type:'lay',id,placed:k.placed.map(x=>x===true||GOODS.includes(x)?x:false)});};
const ONLINE={
 card(id){const k=me().hand.find(x=>x.id===id),was=JSON.stringify(k?.placed);ACT.card(id);if(k&&JSON.stringify(k.placed)!==was)sendCard(id);},
 other(a){ACT.other(a);sendCard(a.split('.')[0]);},
 send(){const t=S.trade,give={},get={};for(const g of GOODS)t.net[g]>0?get[g]=t.net[g]:t.net[g]<0&&(give[g]=-t.net[g]);if(!dealOk())return;S.trade=null;play('tap');draw();N.command(t.to==='market'?{type:'market',get,give}:{type:'offer',to:t.to,get,give,counter:t.counter});},
 recall(id){const o=S.sent.find(x=>x.id==id);N.command({type:o?.state==='counter'?'no':'recall',id:+id});},
 agree(id){N.command({type:'yes',id:+id});},yes(id){S.trade=null;N.command({type:'yes',id:+id});draw();},no(id){play('tap');N.command({type:'no',id:+id});},
 gift(){if(me().gift!=='set')return ACT.gift();if(GIFT.back())N.command({type:'back'});},
 bless(id){S.picking=false;play('full');N.command({type:'gift',id});draw();},
 takeAll(){if(total(S.giftPlus)!==toTake())return;const pick=S.giftPlus;N.command(S.owed?{type:'owed',pick}:{type:'gift',pick});S.owed=S.giftPlus=null;S.giftOpen=false;draw();},
 see(g){S.giftOpen=false;S.giftPlus=null;N.command({type:'gift',good:g});draw();},
 end(){if(S.players[S.me].ready)return N.command({type:'ready',ready:false});const k=me().hand.find(x=>!full(x)&&!missing(x).length);if(k&&!S.ask){S.ask=k.id;return draw();}S.ask=null;N.command({type:'ready'});draw();},
 anyway(){S.ask=null;N.command({type:'ready'});draw();},
 keep(id){if(me().hand.length>=G.R.table){S.swapFor=me().draw.find(x=>x.id===id);return draw();}S.phase='wait';play('full');N.command({type:'keep',id});draw();},
 drop(id){const d=S.swapFor.id;S.swapFor=null;S.phase='wait';play('full');N.command({type:'keep',id:d,drop:id});draw();},
 leave(){S.swapFor=null;S.phase='wait';N.command({type:'keep',id:null});draw();},
 // Back to the table with everybody who is still there.
 again(){if(N.table?.phase==='ended')N.send({type:'again'});fresh();S.phase='lobby';draw();}
};
const toTake=()=>S.owed?me().owed:G.R.take;
function restore(){Object.assign(S,S.kept||{});S.kept=null;}
function remembered(){try{return JSON.parse(localStorage.getItem(KEEP))||{};}catch{return {};}}
function keepTime(time){try{localStorage.setItem(KEEP,JSON.stringify({...remembered(),time}));}catch{}}
function remember(){try{localStorage.setItem(KEEP,JSON.stringify({...remembered(),me:S.me,ways:S.ways,...S.kept,gentle:S.gentle,toured:S.toured}));}catch{}}
// Goods of your choice, made by a card with "?": the round goes on once they are chosen.
const choosing=()=>new Promise(ok=>{S.giftPlus=zero();S.owed=()=>{me().owed=0;ok();};draw();});
function change(next){const s=me();S.giftBack=Object.fromEntries(GOODS.map(g=>[g,s.goods[g]-next[g]]));flash=GOODS.filter(g=>S.giftBack[g]);s.goods=next;s.gift='set';S.giftOpen=false;S.giftPlus=null;rustle(GOODS.filter(g=>S.giftBack[g]<0));draw();}
function begin(){S.phase='play';play('full');draw();live();}

/* end of a round: everything happens on the table itself */
function fly(from,to,html,cls=''){if(STILL||!from||!to)return;const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),n=document.createElement('div');n.className='fly '+cls;n.innerHTML=html;n.style.cssText=`left:${a.x+a.width/2-(cls?80:20)}px;top:${a.y+a.height/2-(cls?45:20)}px`;document.body.append(n);
 n.animate([{transform:'none',opacity:1},{transform:`translate(${b.x+b.width/2-a.x-a.width/2}px,${b.y+b.height/2-a.y-a.height/2}px) scale(${cls?.35:.8})`,opacity:.9}],{duration:FAST?80:650,easing:'ease-in-out'}).finished.then(()=>n.remove());}
const at=s=>root.querySelector(s);
async function finish(){
 quiet();Object.assign(S,{tip:'',look:null,phase:'resolve',offers:[],sent:[],trade:null,picking:false});draw();await sleep(350);
 const s=me(),bots=others().map(seat),g=G;tradeOut(G,bots,30);
 for(const b of bots){useMarket(G,b);useGift(G,b);fill(G,b);}
 const ready=pay(s);S.log.push(total(s.goods));await payout(s,ready);if(G!==g)return;// left in the middle
 for(const b of bots){const was=b.points,cards=pay(b);cards.forEach(k=>reward(b,k));const built=cards.some(k=>k.kind==='income');clear(G,b);pickOwed(G,b);cheer(b.kul,b.points-was,built,cards.length);}
 clear(G,s);S.giftBack=null;draw();await sleep(1100);if(G!==g)return;
 if(isLast(G)){finalPoints(G);S.phase='over';play(s.points>=Math.max(...bots.map(b=>b.points))?'win':'points');return draw();}
 startRound(G);for(const b of bots)calm(G,b);await harvest(s);if(G!==g)return;
 reveal(G);for(const b of bots)take(G,b,choose(G,b));S.phase='draw';draw();
}
function cheer(k,points,built,cards){if(points>0)say(k,`+${points}${lamp()}`);else if(built)say(k,'More income!');else if(cards)say(k,'More resources!');}
async function harvest(s){if(s.steady)fly(at('[data-grow=lamp]'),at(`[data-score=${S.me}]`),lamp());for(const g of GOODS)if(s.income[g])fly(at(`[data-grow=${g}]`),at(`[data-good=${g}]`),good(g));flash=GOODS.filter(g=>s.income[g]);rustle(flash,.5);if(s.steady)play('points',.3);draw();await sleep(900);}
// Your full cards pay out one after the other.
async function payout(s,ready){const g=G;
 for(const k of ready){if(G!==g)return;k.glow=true;draw();if(k.kind!=='workshop')play(k.kind==='income'?'build':'points');await sleep(350);const out=at(`[data-card="${k.id}"] .out`);
  if(k.kind==='points')fly(out,at(`[data-score=${S.me}]`),lamp());else if(k.kind==='income')fly(at(`[data-card="${k.id}"]`),at('.panel.income'),`<img src="./${k.pic}.webp" alt="">`,'is-card');else for(const g of new Set(k.makes))if(g!==ANY)fly(out,at(`[data-good=${g}]`),good(g));
  await sleep(650);reward(s,k);if(k.kind==='workshop'){flash=[...new Set(k.makes)].filter(g=>g!==ANY);rustle(flash);}k.glow=false;if(k.kind==='income'&&!G.R.incomeStays)s.hand=s.hand.filter(x=>x!==k);draw();await sleep(250);if(s.owed&&!S.online)await choosing();}
}

/* shared match: the server's picture of the table */
const N=makeOnline({S,draw:()=>draw(),onMatch,onLobby});
let shown=null,moving=false,waiting=null;
function names(v){for(const k of SEATS)NAME[k]=esc(v.players[k].human?v.players[k].name.trim().split(/\s+/)[0].slice(0,12):KUL[k]);S.players=v.players;}
// The picture on the screen becomes the server's. What is new since the last one is heard and seen.
function adopt(v,quietly){
 const old=quietly||!G?null:me()?.goods,sent=S.sent;G={R:v.R,round:v.round,seats:v.seats,rnd:Math.random};S.me=v.me;S.ways=v.R.ways;names(v);S.giftBack=v.back;S.offers=v.offers;S.sent=v.sent.map(o=>({...o,text:o.state==='yes'?NAME[o.by]+' accepted':o.state==='counter'?NAME[o.by]+' answers':o.by?NAME[o.by]+' said no':esc(o.text||'')}));S.until=v.remaining===null?0:performance.now()+v.remaining;
 const s=me(),fresh=quietly?false:v.trades>S.trades;S.trades=v.trades;
 S.owed=null;if(v.phase==='play')S.phase='play';else if(v.phase==='ended')S.phase='over';else if(s.owed){S.phase='resolve';S.owed=()=>{};S.giftPlus??=zero();}else S.phase=s.draw?'draw':'wait';
 if(S.phase!=='play'){S.trade=null;S.giftOpen=false;S.picking=false;S.ask=null;}if(!S.owed&&!S.giftOpen)S.giftPlus=null;
 if(old){const plus=GOODS.filter(g=>s.goods[g]>old[g]);flash=GOODS.filter(g=>s.goods[g]!==old[g]);if(fresh)play('yes');rustle(plus,fresh?.42:0);
  if(v.offers.some(o=>!o.by&&o.id>S.heard&&GOODS.every(g=>s.goods[g]>=(o.give[g]||0)))||v.sent.some(o=>o.state==='counter'&&!sent.some(x=>x.id===o.id)))play('offer');
  if(v.sent.some(o=>o.state==='no'&&sent.some(x=>x.id===o.id&&x.state==='wait')))play('no');}
 for(const o of v.offers)S.heard=Math.max(S.heard,o.id);
 for(const x of v.says)if(x.id>S.said){S.said=x.id;if(!quietly)say(x.kul,x.text,x.no);}}
async function onMatch(v,first){
 if(!S.online){quiet();if(tour.busy())tour.end();fresh();Object.assign(S,{online:true,said:0,heard:0,trades:0});shown=null;music();}
 if(moving){waiting=v;return;}
 if(shown!==null&&v.turn<shown){fresh();Object.assign(S,{online:true,said:0,heard:0,trades:0});shown=null;}// a new match at the same table
 const news=shown!==null&&v.turn===shown+1&&v.was&&!first;shown=v.turn;
 if(!news){adopt(v,first);return draw();}
 moving=true;waiting=v;if(tour.busy())tour.end();
 // The round is over: first your cards pay out, exactly as in a match against the computer.
 quiet();Object.assign(S,{tip:'',look:null,phase:'resolve',offers:[],sent:[],trade:null,picking:false,giftOpen:false,giftPlus:null,owed:null,ask:null,until:0});for(const k of SEATS)S.players[k]={...S.players[k],ready:false};
 for(const k of others()){const x=v.seats[k];G.seats[k]={...x,points:G.seats[k].points};}const s=G.seats[S.me]=structuredClone(v.was);draw();await sleep(350);
 await payout(s,pay(s));for(const k of others()){const g=v.gained[k];seat(k).points+=g.points;cheer(k,g.points,g.built,g.cards);}
 clear(G,s);S.giftBack=null;draw();await sleep(1100);
 if(v.phase!=='ended'&&S.online){G.round++;grow(G,s);await harvest(s);}
 moving=false;if(!S.online)return;const now=waiting;waiting=null;const late=now.turn>shown;shown=now.turn;adopt(now,late);for(const x of now.says)S.said=Math.max(S.said,x.id);
 if(S.phase==='over')play(me().points>=Math.max(...SEATS.map(k=>seat(k).points))?'win':'points');draw();}
function onLobby(what){
 // Whoever looks at the result may do so in peace, also when the others go back to the table.
 if(S.online&&(moving||S.phase==='over')&&what==='table')return draw();
 if(S.online&&N.table?.phase==='playing')return draw();
 if(what==='gone'&&!S.online&&S.phase!=='lobby')return draw();
 if(what==='gone'||S.online){fresh();S.phase='lobby';}else if(what==='joined'&&S.phase!=='lobby'){quiet();fresh();S.phase='lobby';}
 if(N.table){S.me=N.table.people.find(p=>p.id===N.you)?.kul||S.me;S.ways=N.table.ways;}
 draw();}
N.problem=text=>{if(S.phase==='lobby')N.note=text;else S.tip=esc(text);draw();};
const clock=()=>{if(!S.until||!S.online)return '';const s=Math.max(0,Math.ceil((S.until-performance.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
setInterval(()=>{const c=at('.clock'),t=clock();if(c&&c.textContent!==t){c.textContent=t;c.classList.toggle('is-late',S.phase==='play'&&S.until-performance.now()<16000);}},250);

/* drawing */
// Every symbol is defined once and only referred to afterwards, which keeps the page small and quick.
const sprite=`<svg class="sprite" aria-hidden="true">${[...GOODS,ANY].map(g=>drawing(g).replace('<svg ',`<symbol id="good-${g}" `).replace('</svg>','</symbol>')).join('')}</svg>`,good=g=>`<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#good-${g}"/></svg>`;
const icons=o=>GOODS.flatMap(g=>Array(o[g]||0).fill(`<i class="g">${good(g)}</i>`)).join(''),words=o=>GOODS.filter(g=>o[g]).map(g=>`${o[g]} ${WORD[g]}`).join(' and ');
const face=(k,no)=>`<img class="face" src="./${k}-${no?'no':'glad'}.webp" alt="" width="300" height="300">`;
const btn=(act,arg,cls,body,label,off)=>`<button class="${cls}" data-act="${act}" data-arg="${arg}" ${label?`aria-label="${label}"`:''} ${off?'disabled':''}>${body}</button>`;
const lampN=n=>`<b class="pts">${lamp()}<span>${n}</span></b>`,sr=t=>`<span class="sr">${t}</span>`;
const plusN=o=>GOODS.filter(g=>o[g]).map(g=>`<span><i class="g">${good(g)}</i><b>+${o[g]}</b></span>`).join('');
const list=l=>[...GOODS,ANY].map(g=>[g,l.filter(x=>x===g).length]).filter(x=>x[1]).map(([g,n])=>`${n} ${WORD[g]}`).join(', ');
function output(k){const x=k.twice?'<em class="twice">×2</em>':k.extra?`<em class="twice">+${k.extra}</em>`:'';
 if(k.kind==='points')return `<div class="out is-points">${lamp()}<b>+${k.points}</b>${x}</div>`;
 if(k.kind==='income')return `<div class="out is-income">${plusN(tally(k.income))}${k.steady?`<span>${lamp()}<b>+${k.steady}</b></span>`:''}<small>income every round</small>${x}</div>`;
 return `<div class="out is-goods" data-n="${k.makes.length}">${k.makes.map(g=>`<i class="g">${good(g)}</i>`).join('')}${x}</div>`;}
const says=k=>`${k.name}. ${KIND[k.kind]}. Needs ${list(k.needs)}. Gives ${[k.points?k.points+' points':'',k.income.length?list(k.income)+' every round':'',k.steady?k.steady+' points every round':'',list(k.makes)].filter(Boolean).join(', ')}.`;
function cardView(k,mode='hand'){
 const inHand=mode==='hand',on=inHand&&S.phase==='play'&&!S.picking,s=inHand?slots(k):k.needs.map(()=>mode==='built'?'in':'plain'),done=mode==='built'||inHand&&full(k),aim=inHand&&S.picking;
 const slot=(g,i)=>s[i]==='miss'&&on?btn('want',g,'slot is-miss',good(g),g===ANY?'One more resource is missing. Trade for it':`${cap(WORD[g])} is missing. Trade for it`):g===ANY&&on&&GOODS.includes(k.placed[i])?btn('other',k.id+'.'+i,'slot is-in is-any',`${good(k.placed[i])}<em>?</em>`,`${cap(WORD[k.placed[i]])} on a field for any resource. Use another one`):`<span class="slot is-${s[i]}">${good(GOODS.includes(k.placed[i])?k.placed[i]:g)}${s[i]==='in'?`<em>${icon('check')}</em>`:''}</span>`;
 const act=mode==='show'||mode==='built'?sr(says(k)):mode!=='hand'?btn(mode,k.id,'whole','',`${mode==='keep'?'Keep':'Put away'} ${says(k)}`):aim?btn('bless',k.id,'whole','',`Choose ${says(k)}`,!GIFT.ok(k)):btn('card',k.id,'whole','',`${says(k)} ${done?'Full. Take resources back':s.includes('can')?'Place resources':k.placed.some(Boolean)?'Take resources back':'Trade for resources'}`,!on);
 return `<article class="card kind-${k.kind} ${k.needs.length>6?'is-wide is-huge':k.needs.length>4?'is-wide':''} ${done?'is-done':''} ${k.glow?'is-glow':''} ${aim?GIFT.ok(k)?'is-aim':'is-dim':''}" data-card="${k.id}" data-key="${k.id}">${act}<div class="pic"><img src="./${k.pic}.webp" alt="" width="500" height="270"><h3>${k.name}</h3></div><div class="flow"><div class="in">${k.needs.map(slot).join('')}</div>${icon('arrow','to')}${output(k)}</div></article>`;}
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
 const foot={wait:()=>btn('recall',o.id,'no',icon('close'),'Take this offer back'),yes:()=>`<p class="status">${icon('check')}${o.text}</p>`,no:()=>`<p class="status">${icon('close')}${o.text}</p>`,
  counter:()=>`<p class="status">${o.text}</p>${why?`<p class="why">${why}</p>`:''}<div class="btns">${btn('agree',o.id,'yes',icon('check'),'Accept',!!why)}${btn('recall',o.id,'no',icon('close'),'Decline')}${btn('counter',o.id,'plain','Counter')}</div>`}[o.state]();
 return `<article class="note mine is-${o.state}" data-key="s${o.id}" ${who?`data-kul="${who}"`:''}><header>${who?face(who,o.state==='no'):`<span class="group">${icon('people')}</span>`}<h3>${who?NAME[who]:'Everyone'}</h3>${o.state==='wait'?'<small>waiting…</small>':''}</header>${both(o)}<div class="foot">${foot}</div></article>`;}
function offerView(o){const why=blocked(o);return `<article class="note ${o.by?'is-gone':''}" data-key="o${o.id}" data-kul="${o.from}"><header>${face(o.from)}<h3>${NAME[o.from]}</h3><small>${o.to==='all'?'to all':'only to you'}</small></header>${both(o)}${o.by?`<p class="status">${NAME[o.by]} took it</p>`:`<div class="btns">${why?`<p class="why">${why}</p>`:btn('yes',o.id,'yes',icon('check'),'Accept')}${btn('no',o.id,'no',icon('close'),'Decline')}${why?'':btn('counter',o.id,'plain','Counter')}</div>`}</article>`;}
function tradeView(){
 const t=S.trade,m=market(),chip=(k,b)=>`<button class="chip" data-act="to" data-arg="${k}" aria-pressed="${t.to===k}">${b}</button>`,title=t.counter?`Counteroffer to ${NAME[t.to]}`:'New offer';
 const list=fits(),need=GOODS.filter(g=>t.net[g]>0||t.want===g),taken=GOODS.reduce((n,g)=>n+Math.max(0,t.net[g]),0);
 const strip=t.counter?'':m?`<p>3 of one good for 1 other.</p>`:list.length?`${list.map(o=>`<div class="ready" data-kul="${o.from}">${face(o.from)}<b>${NAME[o.from]} offers</b>${both(o)}${btn('yes',o.id,'yes',icon('check'),`Accept: get ${words(o.get)} for ${words(o.give)}`)}</div>`).join('')}`:need.length?`<p>${GOODS.some(g=>t.want===g&&!has(t.to,g))?`Nobody has ${WORD[t.want]} right now.`:`Nobody offers ${need.map(g=>WORD[g]).join(' or ')} yet. Make your own offer.`}</p>`:'<p>Choose what you want and what you give.</p>';
 return `<div class="veil"><section class="pop trade" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1"><header><h2>${title}</h2>${btn('close','','round',icon('close'),'Close')}</header>
 ${t.counter?'':`<div class="chips">${chip('all','Everyone')}${others().map(k=>chip(k,face(k)+NAME[k])).join('')}${me().market?chip('market','Market'):''}</div><div class="strip">${strip}</div>`}
 <div class="swap"><b class="lab">${t.to==='all'?'Others have':m?'Market has':NAME[t.to]+' has'}</b>${GOODS.map(g=>{const n=has(t.to,g)-(m?taken:Math.max(0,t.net[g]));return `<div class="theirs ${n?'':'is-none'}"><i class="g">${good(g)}</i><b>${n}</b></div>`;}).join('')}
 <b class="lab is-get">You get</b>${GOODS.map(g=>{const n=Math.max(0,t.net[g]),u=m&&t.net[g]<0?3:1;return btn('more',g,'pull get '+(n?'on':''),icon('arrow','down')+(n?`<i class="g">${good(g)}</i><b>${n}</b>`:'<b>0</b>'),`Get one ${WORD[g]}`,t.net[g]+u>0&&!can({...t.net,[g]:t.net[g]+u}));}).join('')}
 <b class="lab is-give">You give</b>${GOODS.map(g=>{const n=Math.max(0,-t.net[g]);return btn('less',g,'pull give '+(n?'on':''),icon('arrow','up')+(n?`<i class="g">${good(g)}</i><b>${n}</b>`:'<b>0</b>'),`Give ${m?3:1} ${WORD[g]}`,(m&&t.net[g]<=0?3:1)-t.net[g]>mine(g));}).join('')}
 <b class="lab">You have then</b>${GOODS.map(g=>`<div class="have ${t.net[g]>0?'plus':t.net[g]<0?'minus':''}"><i class="g">${good(g)}</i><b>${mine(g)+t.net[g]}</b></div>`).join('')}</div>
 ${btn('send','','main big',m?'Trade':t.to==='all'?'Offer to everyone':'Offer to '+NAME[t.to],'',!dealOk())}</section></div>`;}
const tile=o=>GOODS.filter(g=>o[g]).map(g=>`<span class="have"><i class="g">${good(g)}</i><b>${o[g]}</b></span>`).join('');
const wayText=v=>v.way[1].replace('?',`<i class="g is-inline">${good(ANY)}</i>`),starts=k=>tile(goodsOf(k,S.ways).start),yields=k=>`<span class="yield">${plusN(goodsOf(k,S.ways).income)}</span>`;
function cardsView(){ // every card side by side: one column for each Kul, one row for each kind
 const show=k=>cardView(card(k),'show'),row=(name,f)=>`<tr><th scope="row">${name}</th>${SEATS.map(k=>`<td data-kul="${k}">${f(k,KULS[k])}</td>`).join('')}</tr>`,start=t=>k=>show(cardsOf(k,S.ways).find(c=>c.kind===t)),pile=late=>['workshop','income','points'].flatMap(t=>DECK.filter(k=>!!k.late===late&&k.kind===t)).map(show).join('');
 const own=S.ways==='own',mineRow=(late,n)=>k=>show(KULS[k].deck.filter(c=>!!c.late===late)[n]),after=Math.floor(G.R.rounds*.6),early=`rounds 2 ${after>3?'to':'and'} ${after}`,last=`rounds ${after+1} ${G.R.rounds-after>2?'to':'and'} ${G.R.rounds}`;
 return `<div class="veil"><section class="pop allcards" role="dialog" aria-modal="true" tabindex="-1" aria-label="All cards"><header><h2>All cards</h2>${seg('ways','Cards',WAYS,S.ways,S.phase!=='start')}${btn('close','','round',icon('close'),'Close')}</header>
 <div class="wide"><table><thead><tr><td></td>${SEATS.map(k=>`<th scope="col" data-kul="${k}">${face(k)}<b>${KUL[k]}</b></th>`).join('')}</tr></thead><tbody>${own?row('Its way',(k,v)=>`<p class="power"><b>${v.way[0]}</b><span>${wayText(v)}</span></p>`):''}${row('Starts with',k=>`<div class="tiles">${starts(k)}</div>`)}${row('Income every round',yields)}${row('Makes resources',start('workshop'))}${row('Gives points',start('points'))}${row('Raises income',start('income'))}${row('Once per match',(k,v)=>`<p class="power"><b>${v.gift[0]}</b>${v.gift[1]}</p>`)}${own?row(`Own cards, ${early}`,mineRow(false,0))+row('',mineRow(false,1))+row(`Own cards, ${last}`,mineRow(true,0))+row('',mineRow(true,1)):''}</tbody></table></div>
 <h3>${own?'Shared cards':'New cards'} in ${early}, the same for everyone</h3><div class="pile">${pile(false)}</div><h3>${own?'Shared cards':'New cards'} in ${last}</h3><div class="pile">${pile(true)}</div></section></div>`;}
// A choice between two settings
const WAYS=[['same','Same for all'],['own','Own for each Kul']],LEVELS=[['gentle','Gentle'],['strong','Strong']],TIMES=[[60,'1 min'],[90,'1½ min'],[120,'2 min'],[180,'3 min']];
const seg=(act,name,l,now,off)=>`<div class="seg" role="group" aria-label="${name}"><span>${name}</span>${l.map(([k,t])=>`<button data-act="${act}" data-arg="${k}" aria-pressed="${k===now}" ${off?'disabled':''}>${t}</button>`).join('')}</div>`;
const pickGoods=n=>{const left=n-total(S.giftPlus);return `<div class="four">${GOODS.map(g=>`<div class="takeit">${btn('plus',g,'grab',`<i class="g">${good(g)}</i><b>+${S.giftPlus[g]}</b>`,`Take one ${WORD[g]}`,!left)}${btn('minus',g,'round','−',`One ${WORD[g]} less`,!S.giftPlus[g])}</div>`).join('')}</div>${btn('takeAll','','main big',left?`Choose ${left} more`:'Take them','',!!left)}`;};
// The way in: tutorial, alone against the computer, or with other people.
const back=label=>btn('back','','round back',icon('arrow'),label),titled=(t,h='h2')=>`<header class="titled">${back('Back')}<${h}>${t}</${h}><i></i></header>`;
function menuView(){
 const tile=(act,cls,pic,name,sub,off)=>`<button class="mode ${cls}" data-act="${act}" data-arg="" ${off?'disabled':''}><span class="art">${pic}</span><b>${name}</b><small>${sub}</small></button>`;
 return `<div class="veil menu"><section class="pop" role="dialog" aria-modal="true" tabindex="-1" aria-label="Confluence of Kuls"><h1>Confluence of Kuls</h1><div class="modes">
 ${tile('learn',S.toured?'':'is-new','<img src="./hat-idle.webp" alt="" width="300" height="263">','Tutorial',S.toured?'Learn how to play':'New here? Start with this')}
 ${tile('solo','',`<span class="arch" data-kul="${S.me}">${face(S.me)}</span>`,'Singleplayer','You against the computer')}
 ${tile('multi','',SEATS.map(k=>`<span class="arch" data-kul="${k}">${face(k)}</span>`).join(''),'Multiplayer',N.able===false?'Coming soon':'2 to 4 players',!N.able)}</div></section></div>`;}
function lobbyView(){
 const t=N.table,note=N.note?`<p class="notice" role="status">${esc(N.note)}</p>`:'',page=(title,cls,body)=>`<div class="veil lobby ${cls}"><section class="pop" role="dialog" aria-modal="true" tabindex="-1" aria-label="${title}">${titled(title)}${note}${body}</section></div>`;
 if(!N.token)return page('Multiplayer','is-small',`<label class="nameit"><span>Your name</span><input id="name" maxlength="24" autocomplete="nickname" value="${esc(N.name)}"></label>${btn('enter','','main big','Continue')}`);
 if(N.state!=='on')return page('Multiplayer','is-small','<p>Connecting…</p>');
 if(!t)return page('Multiplayer','is-home',`${N.invitations.map(i=>`<div class="invited"><b>${esc(i.from)} invites you to a table</b>${btn('join',i.code,'main','Join')}${btn('decline',i.code,'plain','Not now')}</div>`).join('')}
  <ul class="tables">${N.tables.filter(x=>!N.invitations.some(i=>i.code===x.code)).map(x=>`<li><span class="sit">${SEATS.map(k=>{const p=x.seats.find(s=>s.kul===k);return `<span class="arch ${p?'':'is-free'}" data-kul="${k}" title="${p?esc(p.name):'Free'}">${face(k)}</span>`;}).join('')}</span><span class="whose"><b>${esc(x.owner)}</b><small>${4-x.people} ${x.people===3?'place':'places'} free</small></span>${btn('join',x.code,'plain','Join',`Join the table of ${esc(x.owner)}`)}</li>`).join('')||(N.invitations.length?'':'<li class="none">No open tables right now</li>')}</ul>${btn('host','','main big','Open a new table')}`);
 const host=N.host(),lead=t.people.find(p=>p.id===t.owner),here=t.people.filter(p=>p.connected).length;
 return page(host?'Your table':`${esc(lead.name)}’s table`,'is-table',`<div class="places">${SEATS.map(k=>{const p=t.people.find(x=>x.kul===k),v=KULS[k],me_=p?.id===N.you,line=t.ways==='own'?`<b>${v.way[0]}</b><span>${wayText(v)}</span>`:`<b>${v.gift[0]}</b>${v.gift[1]}`;
   return `<div class="place ${p?me_?'is-me':'is-taken':'is-free'} ${p&&!p.connected?'is-gone':''}" data-kul="${k}">${btn('kul',k,'whole','',p?me_?`${v.name}, your place`:`${v.name}, taken by ${esc(p.name)}`:`Play ${v.name}`,!!p)}<span class="portrait"><span class="arch">${face(k)}</span><b class="who">${v.name}</b></span><span class="by">${p?me_?'You':esc(p.name):'Free'}${p?.id===t.owner?'<small>Host</small>':''}</span><span class="power">${line}</span>${host&&p&&!me_?btn('away',p.id,'round kick',icon('close'),`Remove ${esc(p.name)} from the table`):''}</div>`;}).join('')}</div>
  <div class="settings">${seg('ways','Cards',WAYS,t.ways,!host)}${seg('level','The computer plays',LEVELS,t.gentle?'gentle':'strong',!host)}${seg('time','Time for each round',TIMES,t.time,!host)}</div>
  ${t.people.length<4&&(t.around.length||here<2)?`<div class="around"><b>${t.around.length?'Invite':'Nobody else is here right now'}</b>${t.around.map(p=>btn('invite',p.id,'plain',p.invited?`${esc(p.name)} <small>invited</small>`:`+ ${esc(p.name)}`,p.invited?`${esc(p.name)} is invited`:`Invite ${esc(p.name)}`,p.invited)).join('')}</div>`:''}
  <div class="go">${host?btn('launch','','main big','Start',here>1?'':'Start. One more player is needed',here<2):''}<small>${host?here<2?'You need at least one more player.':t.people.length<4?'The computer takes the free places.':'':`Waiting for ${esc(lead.name)} to start`}</small></div>`);}
function overlay(){
 if(S.cards)return cardsView();
 if(S.phase==='menu')return menuView();
 if(S.phase==='lobby')return lobbyView();
 if(S.leaving)return `<div class="veil"><section class="pop" role="dialog" aria-modal="true" tabindex="-1" aria-label="Leave this match?"><h2>Leave this match?</h2><p>${S.online?'The computer plays on in your place.':'Your progress will be lost.'}</p><div class="btns">${btn('close','','main big','Keep playing')}${btn('quitMatch','','plain big','Leave')}</div></section></div>`;
 if(S.phase==='start')return `<div class="veil choose"><section class="pop" role="dialog" aria-modal="true" tabindex="-1" aria-label="Choose your Kul">${titled('Choose your Kul','h1')}<p class="goal">Fill your cards with resources. The most contribution points after ${G.R.rounds} rounds win.</p>
  <div class="settings">${seg('ways','Cards',WAYS,S.ways)}${seg('level','The others play',LEVELS,S.gentle?'gentle':'strong')}</div>
  <div class="kuls ${S.ways==='own'?'is-own':''}">${Object.entries(KULS).map(([k,v])=>`<button class="kul" data-kul="${k}" data-act="kul" data-arg="${k}" aria-pressed="${S.me===k}"><span class="arch">${face(k)}</span><span class="who"><b>${v.name}</b><i>${v.quality}</i></span>${S.ways==='own'?`<span class="way"><b>${v.way[0]}</b><span>${wayText(v)}</span></span>`:''}<span class="facts"><span><small>You start with</small><span class="tiles">${starts(k)}</span></span><span><small>Income every round</small>${yields(k)}</span></span><span class="power"><small>Once per match</small><b>${v.gift[0]}</b>${v.gift[1]}</span></button>`).join('')}</div>${btn('begin','','main big','Play as '+NAME[S.me])}</section></div>`;
 if(S.phase==='over'){const l=SEATS.map(k=>[k,seat(k).points]).sort((a,b)=>b[1]-a[1]),top=l[0][1],p=Math.floor(me().leftover/G.R.left);return `<div class="veil"><section class="pop end" role="dialog" aria-modal="true" tabindex="-1" aria-label="Result"><h1>${me().points===top?'You win!':NAME[l[0][0]]+' wins'}</h1><ol>${l.map(([k,n])=>`<li data-kul="${k}" class="${n===top?'is-top':''}">${face(k,n!==top)}<b>${NAME[k]}</b>${lampN(n)}</li>`).join('')}</ol>${p?`<p>Your ${me().leftover} resources left over gave ${p} point${p>1?'s':''}.</p>`:''}<div class="btns">${btn('again','','main big','Play again')}${btn('quitMatch','','plain big','Leave')}</div></section></div>`;}
 if(S.phase==='draw')return S.swapFor?`<div class="veil"><section class="pop pickcard" role="dialog" aria-modal="true" tabindex="-1" aria-label="Which card goes?"><h2>Your table is full. Which card goes?</h2><div class="pile">${columns(me().hand).flat().map(k=>cardView(k,'drop')).join('')}</div>${btn('leave','','plain big','Keep my cards')}</section></div>`
  :`<div class="veil"><section class="pop pickcard" role="dialog" aria-modal="true" tabindex="-1" aria-label="Choose one new card"><h2>Choose one new card</h2><div class="two">${me().draw.map((k,i)=>`<div class="pickone">${S.ways==='own'?`<small>${i?`Only for ${NAME[S.me]}`:'Offered to everyone'}</small>`:''}${cardView(card(k),'keep')}</div>`).join('')}</div></section></div>`;
 if(S.owed)return `<div class="veil"><section class="pop power-pop" data-kul="${S.me}" role="dialog" aria-modal="true" tabindex="-1" aria-label="Choose goods"><h2>Take any ${me().owed} resources</h2>${pickGoods(me().owed)}</section></div>`;
 if(S.giftOpen){
  const [n,text]=KULS[S.me].gift,body=S.me==='nandi'?pickGoods(G.R.take)
   :`<div class="list">${GOODS.map(g=>btn('see',g,'turn',`<span class="gives">${icon('arrow','up')}<span>${icons({[g]:G.R.give})}</span></span><span class="gets">${icon('arrow','down')}<span>${icons(Object.fromEntries(GOODS.filter(x=>x!==g).map(x=>[x,G.R.each])))}</span></span>`,`Give ${G.R.give} ${WORD[g]}, take ${G.R.each} of each other good`,mine(g)<G.R.give)).join('')}</div>`;
  return `<div class="veil"><section class="pop power-pop" data-kul="${S.me}" role="dialog" aria-modal="true" tabindex="-1" aria-label="${n}">${btn('close','','round',icon('close'),'Close')}<span class="arch">${face(S.me)}</span><h2>${n}</h2><p>${text}</p>${body}</section></div>`;}
 if(S.ask)return `<div class="veil"><section class="pop" role="dialog" aria-modal="true" tabindex="-1" aria-label="End the round?"><h2>You can still fill ${me().hand.find(k=>k.id===S.ask).name}.</h2><div class="btns">${btn('close','','main big','Go back')}${btn('anyway','','plain big','End round')}</div></section></div>`;
 if(S.look){const k=card(ALL[S.look]);return `<div class="veil"><section class="pop looked" role="dialog" aria-modal="true" tabindex="-1" aria-label="${k.name}">${cardView(k,'built')}${btn('close','','round',icon('close'),'Close')}</section></div>`;}
 return S.trade?tradeView():'';}
function giftView(on){
 const s=me(),[n,text]=KULS[S.me].gift;
 const back=s.gift==='set'&&GIFT.back(),line=s.gift==='later'?`From round ${G.R.giftFrom}`:s.gift==='set'&&back?'Take back':s.gift==='set'||s.gift==='used'?'Used':S.picking?'Choose a card. Click here to stop.':text;
 return `<button class="gift is-${S.picking?'picking':s.gift}" data-kul="${S.me}" data-act="gift" data-arg="" aria-label="${n}. ${text} ${line===text?'':line}" ${on&&(s.gift==='ready'||back)?'':'disabled'}>${face(S.me)}<b>${n} ${star(/^(set|used)$/.test(s.gift))}</b><small>${line}</small></button>`;}
// Everyone at the table: the portrait, and a slip of paper behind it with the points, a star as long as the special
// ability is still to come (golden) or was used (pale), and what the others have.
const star=(used,tip='')=>`<span class="star ${used?'is-used':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9Z"/></svg>${tip&&`<em>${tip}</em>`}</span>`;
// Who has ended the round already. The computer is done as soon as one person is.
const hasEnded=k=>!!S.online&&S.phase==='play'&&(S.players[k].human&&!S.players[k].away?S.players[k].ready:SEATS.some(x=>S.players[x].human&&!S.players[x].away&&S.players[x].ready));
function playerView(k){
 const s=seat(k),mine=k===S.me,b=S.bubble[k],used=s.gift==='set'||s.gift==='used',fin=hasEnded(k);
 const inner=`<span class="portrait"><span class="arch">${face(k,b?.no)}</span><b class="who">${mine?'You':NAME[k]}</b>${fin?`<span class="fin">${icon('check')}</span>`:''}</span><span class="slip"><span class="top">${lampN(s.points)}${star(used,used?'Special ability used':'Special ability not used yet')}</span>${mine?'':`<span class="mini">${GOODS.map(g=>`<span class="${free(s,g)?'':'is-none'}"><i class="g">${good(g)}</i>${free(s,g)}</span>`).join('')}</span>`}</span>${b?`<q>${b.text}</q>`:''}`;
 const about=`${s.points} contribution points. Special ability ${used?'used':'not used yet'}${fin?'. Has ended the round':''}`;
 return mine?`<div class="person is-me ${fin?'is-fin':''}" data-kul="${k}" data-score="${k}" role="group" aria-label="You, ${NAME[k]}: ${about}">${inner}</div>`
  :`<button class="person ${b?'talks':''} ${fin?'is-fin':''}" data-kul="${k}" data-score="${k}" data-act="trade" data-arg="${k}" aria-label="Trade with ${NAME[k]}. ${about}. Has ${words(Object.fromEntries(GOODS.map(g=>[g,free(s,g)])))||'nothing'}" ${S.phase==='play'?'':'disabled'}>${inner}</button>`;}
const NOTE='<svg class="ico" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 24V8l14-3v16"/><circle cx="8.5" cy="24" r="3.5"/><circle cx="22.5" cy="21" r="3.5"/><path class="strike" d="M4 5l24 23"/></svg>';
function view(){
 const on=S.phase==='play',s=me(),busy=S.sent.filter(o=>o.state==='wait'||o.state==='counter').length,R=G.R.rounds;
 return {
 bar:`<div class="home">${back('Leave the match')}<h1>Confluence of Kuls</h1></div><div class="rounds" role="img" aria-label="Round ${G.round} of ${R}"><b>Round ${G.round}<span class="of"> of ${R}</span></b><span>${Array.from({length:R},(_,i)=>`<i class="${i+1<G.round?'was':i+1===G.round?'now':''}">${i+1}</i>`).join('')}</span>${S.online?'<b class="clock" role="timer"></b>':''}</div><div class="tools">${btn('help','','round','<b>?</b>','How to play',S.phase!=='play')}${btn('cards','','plain','<span><span class="of">All </span>cards</span>','All cards')}${btn('music','','round note-btn'+(musicOn()?'':' is-off'),NOTE,musicOn()?'Turn music off':'Turn music on')}${btn('mute','','round',icon(isMuted()?'mute':'sound'),isMuted()?'Turn sound on':'Turn sound off')}</div>`,
 offers:`<h2>Offers for you</h2>${S.offers.filter(o=>GOODS.every(g=>s.goods[g]>=(o.give[g]||0))).map(offerView).join('')||'<p class="none">None yet</p>'}`,
 people:[S.me,...others()].map(playerView).join(''),
 goods:GOODS.map(g=>{const n=onCards(s,g);return `<div class="stock ${mine(g)?'':'is-none'}" data-good="${g}" aria-label="${cap(WORD[g])}: ${mine(g)}${n?`, ${n} on cards`:''}"><i class="g">${good(g)}</i><b>${mine(g)}</b><small>${n?n+' on cards':''}</small></div>`;}).join(''),
 gift:giftView(on),
 hand:columns(s.hand).map((c,i,l)=>`<div class="col" data-most="${Math.max(...l.map(x=>x.length))}">${c.map(k=>cardView(k)).join('')}</div>`).join(''),
 tip:S.online&&N.state!=='on'?'<p>Connection lost. Trying again…</p>':S.phase==='wait'?'<p>The others are still choosing.</p>':S.tip?`<p>${S.tip}</p>`:'',
 sent:`<h2>Your offers</h2><button class="new ${S.sent.length?'is-small':''}" data-act="trade" data-arg="all" ${on&&busy<G.R.open?'':'disabled'} aria-label="New offer"><b>+</b><span>New offer</span></button>${[...S.sent].sort((a,b)=>(b.state==='counter')-(a.state==='counter')).map(sentView).join('')}`,
 income:`<h2>Income every round</h2><ul>${GOODS.map(g=>`<li data-grow="${g}" class="${s.income[g]?'':'is-none'}"><i class="g">${good(g)}</i><b>+${s.income[g]}</b></li>`).join('')}${s.steady?`<li data-grow="lamp">${lamp()}<b>+${s.steady}</b></li>`:''}</ul>${s.built.length?`<div class="built">${s.built.map(id=>{const k=ALL[id];return btn('look',id,'thumb',`<img src="./${id}.webp" alt="" width="500" height="270"><span>${k.name}</span>`,`Show ${k.name}`,!on);}).join('')}</div>`:''}`,
 done:S.online&&S.players[S.me].ready&&on?btn('end','','plain big waits',`<span>${icon('check')}Round ended</span><small>Take it back</small>`,'You have ended the round. Click to take it back'):btn('end','','main big','End round','',!on),
 over:overlay()};}
// Only what really changed is touched, so pictures, focus, hover and running movements stay as they are.
const last={},mold=document.createElement('template'),keyOf=n=>n.dataset?.key;
function morph(a,b){
 if(a.isEqualNode(b))return;if(a.nodeName!==b.nodeName||keyOf(a)!==keyOf(b)){a.replaceWith(b);return;}
 if(a.nodeType===3){a.data=b.data;return;}
 for(const x of [...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
 kids(a,b);}
function kids(a,b){const named=new Map([...a.children].filter(keyOf).map(n=>[keyOf(n),n]));let at=a.firstChild;
 for(const n of [...b.childNodes]){const k=keyOf(n),old=k?named.get(k):at&&!keyOf(at)?at:null;if(!old){a.insertBefore(n,at);continue;}if(old!==at)a.insertBefore(old,at);else at=at.nextSibling;morph(old,n);}
 while(at){const next=at.nextSibling;at.remove();at=next;}}
function draw(){
 if(S.trade)for(const g of GOODS)while(S.trade.net[g]>0&&!can(S.trade.net))S.trade.net[g]--; // others may have traded it away meanwhile
 const v=view(),a=document.activeElement,was=a?.dataset?.act&&[a.dataset.act,a.dataset.arg],opened=v.over&&!last.over;
 for(const [n,html] of Object.entries(v))if(last[n]!==html){last[n]=html;mold.innerHTML=html;kids(at(`[data-region=${n}]`),mold.content);}
 if(opened)at('.pop').focus({preventScroll:true});
 const modal=!!v.over||tour.busy();for(const n of ['bar','offers','people','goods','gift','hand','sent','income','done'])at(`[data-region=${n}]`).inert=modal&&n!==tour.region()&&!(n==='bar'&&!v.over);
 if(was&&!document.activeElement?.dataset?.act){const b=[...root.querySelectorAll(`[data-act="${was[0]}"]`)].find(x=>x.dataset.arg===was[1]&&!x.disabled);(b||at('.pop'))?.focus({preventScroll:true});}
 if(!STILL)for(const g of flash)at(`[data-good=${g}]>b`)?.animate([{transform:'scale(1)'},{transform:'scale(1.4)',color:'#3b7d3a'},{transform:'scale(1)'}],500);
 flash=[];tour.refresh();
}
root.innerHTML=`${sprite}<header class="bar" data-region="bar"></header><main><section class="side left"><div class="offers" data-region="offers" aria-live="polite"></div><div class="giftbox" data-region="gift"></div></section><section class="mid"><div class="people" data-region="people" aria-live="polite"></div><div class="own"><div class="goods" data-region="goods"></div></div><div class="tip" data-region="tip" role="status"></div><div class="hand" data-region="hand"></div></section><section class="side right"><div class="sent" data-region="sent" aria-live="polite"></div><div class="panel income" data-region="income"></div><div class="done" data-region="done"></div></section></main><div data-region="over"></div>`;
// The table is a stage: on every computer window it is drawn as large as fits, never larger than the window. Only small
// screens (phones, upright tablets) and extremely low windows scroll.
const LEAST=[1180,600];
function fit(){const w=innerWidth,h=innerHeight,stage=w>=960&&h>=430,raw=Math.min(w/LEAST[0],h/LEAST[1]),z=stage?Math.max(.72,raw>1?1+(raw-1)*.6:raw):1;
 root.dataset.fit=stage?'stage':'flow';root.style.zoom=z;root.style.setProperty('--W',w/z+'px');root.style.setProperty('--H',Math.max(h/z,stage?LEAST[1]-2:0)+'px');}
addEventListener('resize',fit);fit();
const tour=makeTour({S,G:()=>G,at,me,others,NAME,WORD,KULS,good,lamp,star,icon,play,draw,remember,zoom:()=>+root.style.zoom||1,has:(k,g)=>free(seat(k),g),leave:()=>ACT.again()});
const open=()=>S.leaving||S.look||S.trade||S.giftOpen||S.ask||S.cards;
root.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled){if(!tour.allows(b))return;(S.online&&ONLINE[b.dataset.act]||ACT[b.dataset.act])(b.dataset.arg);return tour.did(b.dataset.act);}if(e.target.classList.contains('veil')&&open()&&!tour.busy())return ACT.close();});
addEventListener('keydown',e=>{if(e.key!=='Escape'||S.owed)return;if(tour.busy())return tour.end(true);if(S.picking){S.picking=false;return draw();}if(open())ACT.close();});
root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='name')ACT.enter();});
for(const e of ['pointerdown','keydown'])addEventListener(e,wake,{capture:true,passive:true});
fresh();S.phase='menu';draw();N.ready.then(()=>draw());N.resume();if(location.search){window.draftOnline=N;window.draftState=S;window.draftGame=()=>G;window.draftMusic=musicState;}
// Fetch the pictures of the cards that can still come while nobody waits for them.
const kept=[];(self.requestIdleCallback||setTimeout)(()=>{for(const n of [...Object.keys(ALL),...SEATS.map(k=>k+'-no')]){const i=new Image();i.src=`./${n}.webp`;i.decode().catch(()=>{});kept.push(i);}});
