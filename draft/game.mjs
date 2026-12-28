// Rules of the new, simpler game plus the computer players. No screen, no clock: the draft page and the
// balance run (tools/draft-balance.mjs) both use this file, so what is measured is what is played.
export const GOODS=['grain','timber','ore','herbs'],ANY='any',LETTER={g:'grain',w:'timber',o:'ore',h:'herbs','?':ANY};
export const RULES={rounds:5,table:6,left:3,market:2,open:3,incomeStays:false,giftFrom:2,take:6,give:3,each:3,bonus:3,ways:'same'};
const count=(a,g)=>a.reduce((n,x)=>n+(x===g),0);
export const tally=a=>Object.fromEntries(GOODS.map(g=>[g,count(a,g)])),zero=()=>({grain:0,timber:0,ore:0,herbs:0});
const letters=t=>t?t.split(' ').map(x=>LETTER[x]):[];
// A card: goods in ("g g h", ? = any good) and what comes out: points, goods (makes), goods every round (income), points every round (steady).
const c=(id,kind,name,needs,out,more={})=>{const n=letters(needs);return {id,pic:id,kind,name,needs:n,cost:tally(n),any:count(n,ANY),v:GOODS.map(g=>count(n,g)),points:out.points||0,steady:out.steady||0,makes:letters(out.makes),income:letters(out.income),...more};};
const L={late:true};

// SAME: every Kul grows two goods, 2 of the first and 1 of the second each round. The three starting cards have the
// same shape for all four, turned by one good, so nobody starts ahead. Everybody chooses from the same two new cards.
// OWN: every Kul also has its own way. Its starting cards differ, and one of the two new cards is its own.
export const KULS={
 nandi:{name:'Nandi',quality:'Receptivity',a:'grain',b:'timber',goods:{own:{start:{grain:4,timber:3},income:{grain:2,timber:1}}},gift:['Open Hands','Take 6 resources of your choice.'],
  same:[c('kitchen','workshop','Kitchen','g o',{makes:'g g w w'}),c('meal','points','Shared Meal','g g h',{points:5}),c('fields','income','New Fields','g g o h',{income:'g w'})],
  way:['Rich harvests','You get the most resources.'],
  own:[c('kitchen','workshop','Kitchen','g o',{makes:'g g w w'}),c('meal','points','Shared Meal','g g h',{points:5}),c('fields','income','New Fields','g g o h',{income:'g w'})],
  deck:[c('valley','workshop','Green Valley','g h',{makes:'g g g w w'}),c('blanket','points','Shared Blanket','g g g w h',{points:8}),c('lights','points','Walk of Lights','g g g w w o h',{points:14},L),c('circle','points','Banyan Circle','g g g g o h',{points:12},L)]},
 garuda:{name:'Garuda',quality:'Courage',a:'ore',b:'herbs',gift:['Second Flight','Choose a full card. It pays twice.'],
  same:[c('stone','workshop','Stone Yard','o g',{makes:'o o h h'}),c('stars','points','Star Tower','o o w',{points:5}),c('path','income','Mountain Path','o o g w',{income:'o h'})],
  way:['Bold plans','Your cards cost more and pay more.'],
  own:[c('stone','workshop','Stone Yard','o h g',{makes:'o o o h h h'}),c('stars','points','Star Tower','o o o g',{points:7}),c('path','income','Mountain Path','o o g w',{income:'o h'})],
  deck:[c('pass','workshop','High Pass','o h w',{makes:'o o o h h h'}),c('leap','points','Great Leap','o o o h h w',{points:11}),c('climb','points','Long Climb','o o o o h h g w',{points:14},L),c('eagle','points','Eagle Flight','o o h h h h g w',{points:14},L)]},
 naga:{name:'Naga',quality:'Perception',a:'herbs',b:'grain',gift:['Shifting Sight','Give 3 of one resource. Take 3 of each other one.'],
  same:[c('herbs','workshop','Herb Garden','h w',{makes:'h h g g'}),c('library','points','Library','h h o',{points:5}),c('well','income','Village Well','h h w o',{income:'h g'})],
  way:['Free choice','? means any resource you like.'],
  own:[c('herbs','workshop','Herb Garden','h w',{makes:'h h g g'}),c('library','points','Library','h ? ?',{points:4}),c('well','income','Village Well','h h w o',{income:'h g'})],
  deck:[c('chest','workshop','Riddle Chest','w o',{makes:'h h g ? ?'}),c('moon','points','Moon Bridge','h w o ?',{points:8}),c('council','points','Night Council','h h w w o ?',{points:12},L),c('stillness','points','Stillness','h h w o o ?',{points:12},L)]},
 gaja:{name:'Gaja',quality:'Steadfastness',a:'timber',b:'ore',gift:['Firm Foundation','Choose a card. It is filled for free and gives 3 points more.'],
  same:[c('wood','workshop','Woodworkers','w h',{makes:'w w o o'}),c('bridge','points','Stone Bridge','w w g',{points:5}),c('forest','income','Old Forest','w w h g',{income:'w o'})],
  way:['Lasting works','Your buildings bring points every round.'],
  own:[c('wood','workshop','Woodworkers','w h',{makes:'w w o o'}),c('bridge','points','Stone Bridge','w w g',{points:5}),c('forest','income','Old Forest','w w h g',{income:'w o',steady:2})],
  deck:[c('door','income','Temple Door','w w g',{steady:3,income:'w'}),c('arches','income','Stone Arches','o w g h',{income:'w',steady:3}),c('gathering','points','Great Gathering','w w w o g h',{points:12},L),c('elephant','points','Elephant Guard','w w o o g h',{points:12},L)]}};
export const SEATS=Object.keys(KULS);
export const goodsOf=(k,ways)=>KULS[k].goods?.[ways]||{start:{[KULS[k].a]:3,[KULS[k].b]:2},income:{[KULS[k].a]:2,[KULS[k].b]:1}};
export const cardsOf=(k,ways)=>KULS[k][ways];

// The shared pile. Grain + ore and wood + herbs always come together: every Kul grows exactly one of each pair,
// so a shared card is equally hard for all and always asks for a trade. Late cards cost more and give more.
export const DECK=[
 c('village','workshop','Village Square','g o',{makes:'w w h h'}),
 c('flowers','workshop','Flower Market','w h',{makes:'g g o o'}),
 c('lake','income','Lake House','g o',{income:'w h'}),
 c('gate','income','Garden Gate','w h',{income:'g o'}),
 c('lamps','points','Light a Lamp','w h',{points:4}),
 c('campfire','points','Campfire','g o',{points:4}),
 c('training','points','Morning Class','w w h h',{points:8}),
 c('maps','points','Map Room','g g o o',{points:8}),
 c('festival','points','Festival','g g o o w h',{points:13},L),
 c('courtyard','points','Courtyard','w w h h g o',{points:13},L),
 c('hut','points','Mountain Hut','g g g o o o',{points:13},L),
 c('hall','points','Great Hall','w w w h h h',{points:13},L)];
export const KIND={workshop:'Workshop',points:'Points',income:'Income'},ORDER={workshop:0,points:1,income:2};
export const ALL=Object.fromEntries([...DECK,...SEATS.flatMap(k=>[...KULS[k].same,...KULS[k].own,...KULS[k].deck])].map(d=>[d.id,d]));

export const card=d=>({...d,placed:d.needs.map(()=>false)});
// Puts a card on the table. In long matches a card can come a second time; the copy gets a name of its own.
export function put(s,d){const k=card(d);while(s.hand.some(x=>x.id===k.id))k.id+='+';s.hand.push(k);}
export const full=k=>k.placed.every(Boolean);
// What lies on field i: its own good, or on a "?" field the good that was put there. A gift costs nothing.
export const lies=(k,i)=>k.placed[i]===true?k.needs[i]:GOODS.includes(k.placed[i])?k.placed[i]:null;
export const onCards=(s,g)=>s.hand.reduce((n,k)=>n+(k.spent?0:k.needs.reduce((m,x,i)=>m+(lies(k,i)===g),0)),0);
export const free=(s,g)=>s.goods[g]-onCards(s,g);
// What every field of a card looks like: filled, could be filled now, or missing. A "?" field takes whatever is left.
export function slots(s,k){const left=Object.fromEntries(GOODS.map(g=>[g,free(s,g)])),r=k.needs.map((g,i)=>k.placed[i]?'in':g===ANY?'':left[g]-->0?'can':'miss');let rest=GOODS.reduce((n,g)=>n+Math.max(0,left[g]),0);return r.map(x=>x||(rest-->0?'can':'miss'));}
// Takes the goods off a card again; an ability that was used on it is given back too (keep: the goods stay).
export function unlay(s,k,keep=false){if(k.placed.includes('gift')||k.twice){s.gift='ready';k.twice=false;k.extra=0;}if(!keep)k.placed=k.placed.map(()=>false);}
export const canPay=(s,o)=>GOODS.every(g=>!o[g]||free(s,g)>=o[g]);
const shuffle=(a,rnd)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

export function newGame(rnd=Math.random,rules={}){
 const R={...RULES,...rules},seats={},half=(l,late)=>shuffle(l.filter(d=>!!d.late===late),rnd);
 for(const k of SEATS){const K=goodsOf(k,R.ways),own=KULS[k].deck;seats[k]={kul:k,goods:{...zero(),...K.start},income:{...zero(),...K.income},steady:0,owed:0,built:[],points:0,hand:cardsOf(k,R.ways).map(card),gift:'later',market:R.market,draw:null,early:half(own,false),late:half(own,true)};}
 return {R,rnd,round:1,seats,early:half(DECK,false),late:half(DECK,true)};
}
export const isLast=G=>G.round===G.R.rounds;

/* one round, step by step */
export function pay(s){const ready=s.hand.filter(full);for(const k of ready){k.needs.forEach((_,i)=>{const g=lies(k,i);if(g)s.goods[g]--;});k.spent=true;}return ready.sort((a,b)=>ORDER[a.kind]-ORDER[b.kind]);}
export function reward(s,k){const x=k.twice?2:1;s.points+=k.points*x+(k.extra||0);
 if(k.kind==='income'){for(const g of k.income)s.income[g]+=x;s.steady+=k.steady*x;s.built.push(k.pic);}
 for(const g of k.makes)if(g===ANY)s.owed+=x;else s.goods[g]+=x;}
export function clear(G,s){if(s.gift==='set')s.gift='used';s.hand=s.hand.filter(k=>!(k.spent&&k.kind==='income'&&!G.R.incomeStays));for(const k of s.hand){k.placed=k.placed.map(()=>false);k.spent=k.twice=false;k.extra=0;}}
export function grow(G,s){for(const g of GOODS)s.goods[g]+=s.income[g];s.points+=s.steady;s.market=G.R.market;if(G.round===G.R.giftFrom&&s.gift==='later')s.gift='ready';}
export function startRound(G){G.round++;for(const s of Object.values(G.seats))grow(G,s);}
// Two new cards for everybody, keep one, nobody takes anything away from anybody. SAME: the same two for all.
// OWN: one of them is the same for all, the other one is your own.
export const isLate=G=>G.round>G.R.rounds*.6;
export function reveal(G){
 const late=isLate(G),name=late?'late':'early',all=DECK.filter(d=>!!d.late===late);let pile=G[name];
 if(pile.length<2)pile=shuffle(all,G.rnd);
 if(G.R.ways==='own'){const first=pile[0];G[name]=pile.slice(1);
  for(const s of Object.values(G.seats)){if(!s[name].length)s[name]=shuffle(KULS[s.kul].deck.filter(d=>!!d.late===late),G.rnd);s.draw=[first,s[name].shift()];}return;}
 const first=late?pile[0]:pile.find(k=>k.kind==='points')||pile[0],second=late?pile[1]:pile.find(k=>k.kind!=='points')||pile.find(k=>k!==first);
 G[name]=pile.filter(k=>k!==first&&k!==second);for(const s of Object.values(G.seats))s.draw=[first,second];}
export function finalPoints(G){for(const s of Object.values(G.seats)){s.leftover=GOODS.reduce((n,g)=>n+s.goods[g],0);s.points+=Math.floor(s.leftover/G.R.left);}}

/* computer players: what is this pile of goods worth to me right now? */
const GOOD=1.35,FADE=.9,CHOICE=1.12; // points one spare good is worth while rounds remain; the next one of the same good a little less; a good of choice a little more
const STEP=Array.from({length:80},(_,i)=>FADE**i),SUM=[0];for(const x of STEP)SUM.push(SUM.at(-1)+x);
const unit=s=>s.eye||GOOD;
function cardWorth(G,s,k){const rest=G.R.rounds-G.round,u=rest?unit(s):1/G.R.left;let v=k.points;
 for(const g of k.makes)v+=u*.95*(rest&&g===ANY?CHOICE:1);
 return v+(rest?k.income.length*unit(s)*rest*.95+k.steady*rest:0);}
// The best set of cards these goods can pay for. `twice` and `gratis` try out an ability. `hope`: while trading, one
// card that lacks one or two goods counts in part, so that a Kul works towards a big card and not only for the last good.
const HOPE=[1,.5,.22];
export function plan(G,s,goods=s.goods,{twice=false,gratis=false,hope=false}={}){
 const H=s.hand,n=H.length,last=isLast(G),W=H.map(k=>cardWorth(G,s,k)),l=GOODS.map(g=>goods[g]),u=unit(s),U=GOODS.map((_,j)=>u*(H.some(k=>k.v[j]>0)?1.08:.92));
 let best=-1,mask=0;
 const leaf=(m,v,any,top)=>{let a=l[0],b=l[1],c=l[2],d=l[3];
  if(any){if(a+b+c+d<any)return;if(last){a+=b+c+d-any;b=c=d=0;}else for(;any>0;any--){const x=a?U[0]*STEP[a-1]:99,y=b?U[1]*STEP[b-1]:99,z=c?U[2]*STEP[c-1]:99,w=d?U[3]*STEP[d-1]:99;if(x<=y&&x<=z&&x<=w)a--;else if(y<=z&&y<=w)b--;else if(z<=w)c--;else d--;}}
  v+=last?(a+b+c+d)/G.R.left:U[0]*SUM[a]+U[1]*SUM[b]+U[2]*SUM[c]+U[3]*SUM[d];if(twice)v+=top;if(v>best){best=v;mask=m;}};
 const go=(i,m,v,any,top)=>{if(i===n)return leaf(m,v,any,top);go(i+1,m,v,any,top);const q=H[i].v;
  if(l[0]>=q[0]&&l[1]>=q[1]&&l[2]>=q[2]&&l[3]>=q[3]){for(let j=0;j<4;j++)l[j]-=q[j];go(i+1,m|1<<i,v+W[i],any+H[i].any,Math.max(top,W[i]));for(let j=0;j<4;j++)l[j]+=q[j];}
  else if(hope){let d=0;for(let j=0;j<4;j++)if(l[j]<q[j])d+=q[j]-l[j];if(d>2)return;hope=false;const was=[...l];for(let j=0;j<4;j++)l[j]=Math.max(0,l[j]-q[j]);go(i+1,m,v+W[i]*HOPE[d],any+H[i].any,top);for(let j=0;j<4;j++)l[j]=was[j];hope=true;}};
 go(0,0,0,0,0);
 let out={value:best,cards:H.filter((_,i)=>mask>>i&1)};
 if(gratis)H.forEach((k,i)=>{const p=plan(G,{...s,hand:H.filter(x=>x!==k)},goods);if(p.value+W[i]>out.value)out={value:p.value+W[i],cards:p.cards,free:k};});
 return out;}
const after=(goods,plus,minus)=>({grain:goods.grain+(plus.grain||0)-(minus.grain||0),timber:goods.timber+(plus.timber||0)-(minus.timber||0),ore:goods.ore+(plus.ore||0)-(minus.ore||0),herbs:goods.herbs+(plus.herbs||0)-(minus.herbs||0)});
const DREAM={hope:true};
export const gain=(G,s,get,give,base=plan(G,s,s.goods,DREAM).value)=>plan(G,s,after(s.goods,get,give),DREAM).value-base;
// The offer this Kul would most like to make: one for one, only for goods somebody else really has.
export function wish(G,s,others){let best=null;const base=plan(G,s,s.goods,DREAM).value;for(const x of GOODS)if(others.some(o=>free(o,x)>0))for(const y of GOODS)if(x!==y&&s.goods[y]>0){const v=gain(G,s,{[x]:1},{[y]:1},base)+G.rnd()*.25;if(v>.45&&(!best||v>best.v))best={v,get:{[x]:1},give:{[y]:1}};}return best;}
export function useMarket(G,s){if(s.calm)return;while(s.market>0){let best=null;if(!GOODS.some(g=>s.goods[g]>=3))return;const base=plan(G,s,s.goods,DREAM).value;for(const y of GOODS)if(s.goods[y]>=3)for(const x of GOODS)if(x!==y){const v=gain(G,s,{[x]:1},{[y]:3},base);if(v>.3&&(!best||v>best.v))best={v,x,y};}if(!best)return;s.goods[best.y]-=3;s.goods[best.x]++;s.market--;}}
const HANDS={};const handfuls=n=>HANDS[n]??=(()=>{const r=[];for(let a=0;a<=n;a++)for(let b=0;a+b<=n;b++)for(let c=0;a+b+c<=n;c++)r.push({grain:a,timber:b,ore:c,herbs:n-a-b-c});return r;})();
export const sight=(G,goods,y)=>Object.fromEntries(GOODS.map(g=>[g,goods[g]+(g===y?-G.R.give:G.R.each)]));
// Goods of free choice are taken at the end of a round, with the next round's harvest in mind.
export function pickOwed(G,s){if(!s.owed)return;const H=after(s.goods,s.income,{});let best=null;for(const p of handfuls(s.owed)){const v=plan(G,s,after(H,p,{})).value+G.rnd()*.01;if(!best||v>best.v)best={v,p};}s.goods=after(s.goods,best.p,{});s.owed=0;}
// Abilities: use it when it pays off enough, and at the latest in the last round.
export const PATIENCE={nandi:9.3,garuda:10,naga:5.5,gaja:10};
export function useGift(G,s,need=PATIENCE[s.kul]){
 if(s.gift!=='ready'||s.calm)return;const base=plan(G,s).value;let best={v:0};if(isLast(G))need=.01;
 if(s.kul==='nandi')for(const plus of handfuls(G.R.take)){const v=plan(G,s,after(s.goods,plus,{})).value-base;if(v>best.v)best={v,run:()=>s.goods=after(s.goods,plus,{})};}
 if(s.kul==='naga')for(const y of GOODS)if(s.goods[y]>=G.R.give){const next=sight(G,s.goods,y),v=plan(G,s,next).value-base;if(v>best.v)best={v,run:()=>s.goods=next};}
 if(s.kul==='garuda')best={v:plan(G,s,s.goods,{twice:true}).value-base,run:()=>s.mode='twice'};
 if(s.kul==='gaja')best={v:plan(G,s,s.goods,{gratis:true}).value-base,run:()=>s.mode='gratis'};
 if(best.v>=need){best.run();s.gift='set';}}
// Which good to put on a "?" field: the one that is spare, seen from all other cards on the table.
export function spareGood(s,not=null){let best=null,top=-99;for(const g of GOODS){const n=free(s,g);if(n<=0)continue;const v=n-s.hand.reduce((m,k)=>m+(k===not?0:k.needs.reduce((x,y,i)=>x+(y===g&&!k.placed[i]),0)),0)+n*.1;if(v>top){top=v;best=g;}}return best;}
export function place(s,k){k.needs.forEach((g,i)=>{if(!k.placed[i]&&g!==ANY&&free(s,g)>0)k.placed[i]=true;});k.needs.forEach((g,i)=>{if(!k.placed[i]&&g===ANY)k.placed[i]=spareGood(s,k)||false;});}
export function bless(G,k){k.placed=k.needs.map(()=>'gift');k.extra=G.R.bonus;}
// Put the goods on the cards of the best plan.
export function fill(G,s){
 const p=plan(G,s,s.goods,{twice:s.mode==='twice',gratis:s.mode==='gratis'});
 for(const k of p.cards)k.placed=k.needs.map(g=>g!==ANY);for(const k of p.cards)place(s,k);if(p.free)bless(G,p.free);
 if(s.mode==='twice'){const k=[...p.cards].sort((a,b)=>cardWorth(G,s,b)-cardWorth(G,s,a))[0];if(k)k.twice=true;}
 s.mode=null;}
// What a card is worth over all rounds that are left, if it is filled every time.
export function lasting(G,s,k){const rest=G.R.rounds-G.round,u=unit(s),K=KULS[s.kul],cost=k.needs.reduce((n,g)=>n+(g===K.a||g===ANY?.85:g===K.b?.95:1.1),0)*u;
 if(k.kind==='income')return k.income.length*u*rest+k.steady*rest-cost;
 const make=k.makes.reduce((n,g)=>n+(g===ANY?CHOICE:1),0)*u*.95;return k.points?(k.points+make-cost)*(rest+1)*.7:(make-cost)*rest;}
export function choose(G,s){const [a,b]=s.draw,w=k=>lasting(G,s,k)+G.rnd()*(s.calm?9:1);return w(a)>=w(b)?a:b;}
export function take(G,s,d){ // a full table swaps its weakest card
 if(s.hand.length>=G.R.table){const weak=[...s.hand].sort((a,b)=>lasting(G,s,a)-lasting(G,s,b))[0];if(lasting(G,s,weak)>=lasting(G,s,d))return;s.hand=s.hand.filter(k=>k!==weak);}put(s,d);}

// A gentle computer player trades at most twice a round, picks new cards by feeling and leaves the market and its ability alone.
export const calm=(G,s)=>{if(G.R.gentle){s.calm=true;s.deals=2;}};
// Open trading among computer players until nobody has a good idea any more. Returns the number of trades.
export function tradeOut(G,S,turns=60){let trades=0;for(let turn=0,quiet=0;turn<turns&&quiet<S.length;turn++){
 const s=S[Math.floor(G.rnd()*S.length)],rest=S.filter(x=>x!==s&&x.deals!==0);if(s.deals===0||s.shy){quiet++;continue;}const w=wish(G,s,rest);if(!w){quiet++;continue;}
 const takers=rest.filter(o=>canPay(o,w.get)).map(o=>[gain(G,o,w.give,w.get)+G.rnd()*.02,o]).filter(x=>x[0]>=.05).sort((a,b)=>b[0]-a[0]);
 if(!takers.length){quiet+=.5;continue;}quiet=0;trades++;const o=takers[0][1];swap(s,o,w);if(s.deals)s.deals--;if(o.deals)o.deals--;}return trades;}
export function swap(s,o,{get,give}){for(const g of GOODS){const d=(get[g]||0)-(give[g]||0);s.goods[g]+=d;o.goods[g]-=d;}}
