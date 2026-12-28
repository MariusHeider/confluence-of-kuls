// Playing with other people: the connection to the table service, the lobby data, and the match as the server sees it.
// The server decides everything. Only laying resources on a card is shown at once and confirmed a moment later.
const API='/api/confluence/',PROTOCOL='ah26-confluence',KEY='confluence-guest',NAMED='confluence-name';
const keep=(where,k,v)=>{try{v===null?where.removeItem(k):where.setItem(k,v);}catch{}},kept=(where,k)=>{try{return where.getItem(k);}catch{return null;}};
const post=(path,body)=>fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'That did not work.');return d;});
export function makeOnline({S,draw,onMatch,onLobby}){
 const N={able:null,guest:false,name:kept(localStorage,NAMED)||'',token:null,state:'off',you:null,table:null,tables:[],invitations:[],note:'',view:null,no:0};
 let ws=null,tries=0,timer=0,wanted=false,beat=0,first=false,newest=null;
 // Is there a table service behind this page? On a plain web page there is none, then only solo play is offered.
 N.ready=fetch(API+'me').then(r=>r.ok?r.json():Promise.reject()).then(d=>{N.able=true;N.guest=!!d.guest;N.token=d.guest?kept(sessionStorage,KEY):d.token;if(!d.guest)N.name=d.name;},()=>{N.able=false;});
 N.enter=async name=>{const d=await post('guest',{name});N.token=d.token;N.name=d.name;keep(localStorage,NAMED,d.name);keep(sessionStorage,KEY,d.token);N.connect();};
 N.connect=()=>{wanted=true;if(ws||!N.token)return;clearTimeout(timer);N.state='connecting';draw();
  const w=ws=new WebSocket(location.origin.replace(/^http/,'ws')+API+'play',[PROTOCOL,N.token]);let opened=false;
  w.onopen=()=>{opened=true;tries=0;first=true;N.state='on';N.note='';clearInterval(beat);beat=setInterval(()=>w.readyState===1&&w.send('{"type":"ping"}'),20000);draw();};
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}receive(m);};
  w.onclose=()=>{if(ws!==w)return;ws=null;clearInterval(beat);if(!wanted){N.state='off';return;}
   // Refused right away, several times: the name is no longer known here (the service was started again).
   if(!opened&&++tries>3&&N.guest){N.lost();return;}
   N.state='lost';draw();timer=setTimeout(N.connect,Math.min(5000,500*2**Math.min(tries,4)));};};
 N.lost=()=>{wanted=false;N.state='off';N.token=null;keep(sessionStorage,KEY,null);N.table=N.view=newest=null;N.note='The connection was lost. Please enter your name again.';onLobby('gone');};
 N.close=()=>{wanted=false;clearTimeout(timer);clearInterval(beat);const w=ws;ws=null;w?.close();N.state='off';N.table=N.view=newest=null;};
 N.send=m=>{if(ws?.readyState!==1)return false;if(m.type==='leave')N.out=true;ws.send(JSON.stringify(m));return true;};
 N.command=c=>{if(N.send({type:'act',command:{...c,no:++N.no,turn:N.turn}}))return true;N.no--;return false;};
 function take(v){N.view=v;N.turn=v.turn;onMatch(v,first);first=false;}
 function receive(m){
  if(m.type==='home')N.out=false;if(N.out)return; // on the way out nothing pulls you back to the table
  if(m.type==='home'||m.type==='tables'){N.tables=m.tables;N.invitations=m.invitations||[];if(m.type==='home'){N.table=null;N.note=m.message||'';onLobby('home');}else draw();}
  else if(m.type==='table'){const was=N.table;N.you=m.you;N.table=m.table;N.invitations=[];if(!was)N.note='';if(m.table.phase!=='playing')N.no=0;onLobby(was?'table':'joined');}
  // A picture of the table that does not know the last click yet is not shown; the next one follows at once.
  else if(m.type==='match'){newest=m.view;if(first)N.no=Math.max(N.no,m.view.ack);if(first||m.view.ack>=N.no)take(m.view);}
  else if(m.type==='error'){N.problem?.(m.message);}
 }
 N.host=()=>N.table?.owner===N.you;
 N.resume=()=>N.ready.then(()=>{if(N.able&&N.guest&&N.token)N.connect();});
 return N;}
