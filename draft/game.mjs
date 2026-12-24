// Rules of the new, simpler game plus the computer players. No screen, no clock: the draft page and the
// balance run (tools/draft-balance.mjs) both use this file, so what is measured is what is played.
export const GOODS=['grain','timber','ore','herbs'],LETTER={g:'grain',w:'timber',o:'ore',h:'herbs'};
export const RULES={rounds:5,table:6,left:3,market:2,open:3,incomeStays:false,giftFrom:2,take:5,give:3,each:3};
const count=(a,g)=>a.reduce((n,x)=>n+(x===g),0);
export const tally=a=>Object.fromEntries(GOODS.map(g=>[g,count(a,g)])),zero=()=>({grain:0,timber:0,ore:0,herbs:0});
const c=(id,kind,name,needs,out)=>{const n=needs.split(' ').map(x=>LETTER[x]);return {id,kind,name,needs:n,cost:tally(n),...out};};

// Every Kul grows two goods: 2 of the first and 1 of the second each round. The three starting cards have the
// same shape for all four, turned by one good, so nobody starts ahead.
export const KULS={
 nandi:{name:'Nandi',quality:'Receptivity',a:'grain',b:'timber',gift:['Open Hands','Take 5 goods of your choice.'],start:[
  c('kitchen','workshop','Kitchen','g o',{makes:['grain','grain','timber','timber']}),c('meal','points','Shared Meal','g g h',{points:5}),c('fields','income','New Fields','g g o h',{income:['grain','timber']})]},
 garuda:{name:'Garuda',quality:'Courage',a:'ore',b:'herbs',gift:['Second Flight','Choose a full card. It pays twice.'],start:[
  c('stone','workshop','Stone Yard','o g',{makes:['ore','ore','herbs','herbs']}),c('stars','points','Star Tower','o o w',{points:5}),c('path','income','Mountain Path','o o g w',{income:['ore','herbs']})]},
 naga:{name:'Naga',quality:'Perception',a:'herbs',b:'grain',gift:['Shifting Sight','Give 3 of one good. Take 3 of each other good.'],start:[
  c('herbs','workshop','Herb Garden','h w',{makes:['herbs','herbs','grain','grain']}),c('library','points','Library','h h o',{points:5}),c('well','income','Village Well','h h w o',{income:['herbs','grain']})]},
 gaja:{name:'Gaja',quality:'Steadfastness',a:'timber',b:'ore',gift:['Firm Foundation','Choose a card. It is filled for free.'],start:[
  c('wood','workshop','Woodworkers','w h',{makes:['timber','timber','ore','ore']}),c('bridge','points','Stone Bridge','w w g',{points:5}),c('forest','income','Old Forest','w w h g',{income:['timber','ore']})]}};
export const SEATS=Object.keys(KULS);
export const grows=k=>[KULS[k].a,KULS[k].b];

// The shared pile. Grain + ore and wood + herbs always come together: every Kul grows exactly one of each pair,
// so a shared card is equally hard for all and always asks for a trade. Late cards cost more and give more.
export const DECK=[
 c('village','workshop','Village Square','g o',{makes:['timber','timber','herbs','herbs']}),
 c('flowers','workshop','Flower Market','w h',{makes:['grain','grain','ore','ore']}),
 c('lake','income','Lake House','g o',{income:['timber']}),
 c('gate','income','Garden Gate','w h',{income:['grain']}),
 c('lamps','points','Light a Lamp','w h',{points:3}),
 c('campfire','points','Campfire','g o',{points:3}),
 c('training','points','Morning Class','w w h h',{points:7}),
 c('maps','points','Map Room','g w o h',{points:7}),
 c('festival','points','Festival','g g o o w h',{points:12,late:true}),
 c('courtyard','points','Courtyard','w w h h g o',{points:12,late:true}),
 c('hut','points','Mountain Hut','g g g o o o',{points:12,late:true}),
 c('hall','points','Great Hall','w w w h h h',{points:12,late:true})];
export const KIND={workshop:'Workshop',points:'Points',income:'Income'},ORDER={workshop:0,points:1,income:2};

export const card=d=>({...d,placed:d.needs.map(()=>false)});
export const full=k=>k.placed.every(Boolean);
export const onCards=(s,g)=>s.hand.reduce((n,k)=>n+(k.spent?0:k.needs.reduce((m,x,i)=>m+(x===g&&k.placed[i]===true),0)),0);
export const free=(s,g)=>s.goods[g]-onCards(s,g);
export const canPay=(s,o)=>GOODS.every(g=>free(s,g)>=(o[g]||0));
const shuffle=(a,rnd)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

export function newGame(rnd=Math.random,rules={}){
 const R={...RULES,...rules},seats={};
 for(const k of SEATS){const K=KULS[k];seats[k]={kul:k,goods:{...zero(),[K.a]:3,[K.b]:2},income:{...zero(),[K.a]:2,[K.b]:1},built:[],points:0,hand:K.start.map(card),gift:'later',market:R.market};}
 return {R,rnd,round:1,seats,early:shuffle(DECK.filter(d=>!d.late),rnd),late:shuffle(DECK.filter(d=>d.late),rnd),draw:null};
}
export const isLast=G=>G.round===G.R.rounds;

/* one round, step by step */
export function pay(s){const ready=s.hand.filter(full);for(const k of ready){k.needs.forEach((g,i)=>{if(k.placed[i]===true)s.goods[g]--;});k.spent=true;}return ready.sort((a,b)=>ORDER[a.kind]-ORDER[b.kind]);}
export function reward(s,k){const x=k.twice?2:1;
 if(k.kind==='points')s.points+=k.points*x;
 else if(k.kind==='income'){for(const g of k.income)s.income[g]+=x;s.built.push(k.id);}
 else for(const g of k.makes)s.goods[g]+=x;}
export function clear(G,s){if(s.gift==='set')s.gift='used';s.hand=s.hand.filter(k=>!(k.spent&&k.kind==='income'&&!G.R.incomeStays));for(const k of s.hand){k.placed=k.placed.map(()=>false);k.spent=k.twice=false;}}
export function startRound(G){G.round++;for(const s of Object.values(G.seats)){for(const g of GOODS)s.goods[g]+=s.income[g];s.market=G.R.market;if(G.round===G.R.giftFrom&&s.gift==='later')s.gift='ready';}}
// The same two cards for everybody. Each Kul keeps one and nobody takes anything away from anybody.
export function reveal(G){
 const late=G.round>G.R.rounds*.6,name=late?'late':'early';let pile=G[name];
 if(pile.length<2)pile=shuffle(DECK.filter(d=>!!d.late===late),G.rnd);
 const first=late?pile[0]:pile.find(k=>k.kind==='points')||pile[0],second=late?pile[1]:pile.find(k=>k.kind!=='points')||pile.find(k=>k!==first);
 G[name]=pile.filter(k=>k!==first&&k!==second);return G.draw=[first,second];}
export function finalPoints(G){for(const s of Object.values(G.seats)){s.leftover=GOODS.reduce((n,g)=>n+s.goods[g],0);s.points+=Math.floor(s.leftover/G.R.left);}}

/* computer players: what is this pile of goods worth to me right now? */
const GOOD=1.35; // points one spare good is worth while rounds remain
function cardWorth(G,k){const rest=G.R.rounds-G.round,u=rest?GOOD:1/G.R.left;
 return k.kind==='points'?k.points:k.kind==='workshop'?k.makes.length*u*.95:rest?k.income.length*GOOD*rest*.95:0;}
function spare(G,s,goods){ // what is left over after paying: one more of the same good is worth a little less each time
 if(isLast(G))return GOODS.reduce((n,g)=>n+goods[g],0)/G.R.left;
 let v=0;for(const g of GOODS){let u=GOOD*(s.want?.[g]?1.08:.92);for(let i=0;i<goods[g];i++){v+=u;u*=.9;}}return v;}
function wants(s){const w=zero();for(const k of s.hand)for(const g of k.needs)w[g]++;return w;}
// The best set of cards these goods can pay for. `twice` and `gratis` try out an ability.
export function plan(G,s,goods=s.goods,{twice=false,gratis=false}={}){
 s.want=wants(s);const H=s.hand,n=H.length,W=H.map(k=>cardWorth(G,k)),left=zero();let best={value:-1,cards:[]};
 for(let m=0;m<1<<n;m++){let v=0;for(const g of GOODS)left[g]=goods[g];
  for(let i=0;i<n;i++)if(m>>i&1){v+=W[i];for(const g of GOODS)left[g]-=H[i].cost[g];}
  let ok=true;for(const g of GOODS)if(left[g]<0){ok=false;break;}if(!ok)continue;
  if(twice&&m)v+=Math.max(...W.filter((_,i)=>m>>i&1));
  v+=spare(G,s,left);if(v>best.value)best={value:v,cards:H.filter((_,i)=>m>>i&1)};}
 if(gratis){let top=best;H.forEach((k,i)=>{const p=plan(G,{...s,hand:H.filter(x=>x!==k)},goods);if(p.value+W[i]>top.value)top={value:p.value+W[i],cards:p.cards,free:k};});return top;}
 return best;}
const after=(goods,plus,minus)=>Object.fromEntries(GOODS.map(g=>[g,goods[g]+(plus[g]||0)-(minus[g]||0)]));
export const gain=(G,s,get,give,base=plan(G,s).value)=>plan(G,s,after(s.goods,get,give)).value-base;
// The offer this Kul would most like to make: one for one, only for goods somebody else really has.
export function wish(G,s,others){let best=null;const base=plan(G,s).value;for(const x of GOODS)if(others.some(o=>free(o,x)>0))for(const y of GOODS)if(x!==y&&s.goods[y]>0){const v=gain(G,s,{[x]:1},{[y]:1},base)+G.rnd()*.25;if(v>.45&&(!best||v>best.v))best={v,get:{[x]:1},give:{[y]:1}};}return best;}
export function useMarket(G,s){while(s.market>0){let best=null;if(!GOODS.some(g=>s.goods[g]>=3))return;const base=plan(G,s).value;for(const y of GOODS)if(s.goods[y]>=3)for(const x of GOODS)if(x!==y){const v=gain(G,s,{[x]:1},{[y]:3},base);if(v>.3&&(!best||v>best.v))best={v,x,y};}if(!best)return;s.goods[best.y]-=3;s.goods[best.x]++;s.market--;}}
const handfuls=n=>{const r=[];for(let a=0;a<=n;a++)for(let b=0;a+b<=n;b++)for(let c=0;a+b+c<=n;c++)r.push({grain:a,timber:b,ore:c,herbs:n-a-b-c});return r;};
export const sight=(G,goods,y)=>Object.fromEntries(GOODS.map(g=>[g,goods[g]+(g===y?-G.R.give:G.R.each)]));
// Abilities: use it when it pays off enough, and at the latest in the last round.
export const PATIENCE={nandi:8.5,garuda:10,naga:8,gaja:9};
export function useGift(G,s){
 if(s.gift!=='ready')return;const base=plan(G,s).value,rest=G.R.rounds-G.round,need=rest?PATIENCE[s.kul]:.01;let best={v:0};
 if(s.kul==='nandi')for(const plus of handfuls(G.R.take)){const v=plan(G,s,after(s.goods,plus,{})).value-base;if(v>best.v)best={v,run:()=>s.goods=after(s.goods,plus,{})};}
 if(s.kul==='naga')for(const y of GOODS)if(s.goods[y]>=G.R.give){const next=sight(G,s.goods,y),v=plan(G,s,next).value-base;if(v>best.v)best={v,run:()=>s.goods=next};}
 if(s.kul==='garuda')best={v:plan(G,s,s.goods,{twice:true}).value-base,run:()=>s.mode='twice'};
 if(s.kul==='gaja')best={v:plan(G,s,s.goods,{gratis:true}).value-base,run:()=>s.mode='gratis'};
 if(best.v>=need){best.run();s.gift='set';}}
// Put the goods on the cards of the best plan.
export function fill(G,s){
 const p=plan(G,s,s.goods,{twice:s.mode==='twice',gratis:s.mode==='gratis'});
 for(const k of p.cards)k.placed=k.needs.map(()=>true);if(p.free)p.free.placed=p.free.needs.map(()=>'gift');
 if(s.mode==='twice'){const k=p.cards.sort((a,b)=>cardWorth(G,b)-cardWorth(G,a))[0];if(k)k.twice=true;}
 s.mode=null;}
function lasting(G,k){const rest=G.R.rounds-G.round,cost=k.needs.length*GOOD;return k.kind==='points'?(k.points-cost)*(rest+1):k.kind==='workshop'?(k.makes.length*GOOD*.95-cost)*rest*.8:k.income.length*GOOD*rest-cost;}
export function choose(G,s){const [a,b]=G.draw,w=k=>lasting(G,k)+G.rnd();return w(a)>=w(b)?a:b;}
export function take(G,s,d){ // a full table swaps its weakest card
 if(s.hand.length>=G.R.table){const weak=[...s.hand].sort((a,b)=>lasting(G,a)-lasting(G,b))[0];if(lasting(G,weak)>=lasting(G,d))return;s.hand=s.hand.filter(k=>k!==weak);}s.hand.push(card(d));}

// Open trading among computer players until nobody has a good idea any more. Returns the number of trades.
export function tradeOut(G,S,turns=60){let trades=0;for(let turn=0,quiet=0;turn<turns&&quiet<S.length;turn++){
 const s=S[Math.floor(G.rnd()*S.length)],rest=S.filter(x=>x!==s),w=wish(G,s,rest);if(!w){quiet++;continue;}
 const takers=rest.filter(o=>canPay(o,w.get)).map(o=>[gain(G,o,w.give,w.get),o]).filter(x=>x[0]>=.05).sort((a,b)=>b[0]-a[0]);
 if(!takers.length){quiet+=.5;continue;}quiet=0;trades++;swap(s,takers[0][1],w);}return trades;}
export function swap(s,o,{get,give}){for(const g of GOODS){const d=(get[g]||0)-(give[g]||0);s.goods[g]+=d;o.goods[g]-=d;}}
