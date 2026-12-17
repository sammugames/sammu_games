(() => {
'use strict';
if (window.__sammuUnoLounge) return;
window.__sammuUnoLounge = true;
const $ = (s, r=document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state = null, wildIndex = null, hiddenChat = false, chatRestore = [];
function sock(){ try { return window.socket || socket || null; } catch(e) { return window.socket || null; } }
function emit(name,data){ const s=sock(); if(s && s.connected) s.emit(name,data); }
function modal(){return $('#unoModal')}
function build(){
 const m=modal(); if(!m)return;
 m.innerHTML='<section class="svuno-shell"><header class="svuno-head"><div><small>ROYAL LOUNGE • PRIVATE TABLE</small><h2>UNO <span>ROYale</span></h2><p id="svuno-status">Waiting for players to join</p></div><div class="svuno-head-actions"><button id="svuno-hidechat">Hide Chat</button><button id="svuno-close" aria-label="Close">×</button></div></header><div class="svuno-table-wrap"><div class="svuno-table"><div class="svuno-seats" id="svuno-seats"></div><div class="svuno-center"><div class="svuno-brand">SAMMUVERSE</div><div id="svuno-topcard" class="svuno-cardback">UNO</div><div id="svuno-turn">Start a table to play</div><div id="svuno-color"></div></div></div></div><div id="svuno-lobby-actions" class="svuno-actions"><button id="svuno-start" class="gold">Start UNO</button><button id="svuno-join" class="green">Join Table</button><button id="svuno-bot">＋ Add Bot</button></div><div id="svuno-play-actions" class="svuno-actions" hidden><button id="svuno-draw">Draw Card</button><button id="svuno-call" class="gold">UNO!</button><button id="svuno-leave">Leave Table</button></div><div id="svuno-wild" class="svuno-wild" hidden><span>Choose a colour</span><button data-color="red">Red</button><button data-color="blue">Blue</button><button data-color="green">Green</button><button data-color="yellow">Yellow</button></div><div id="svuno-hand" class="svuno-hand"></div><footer>Up to 10 seats · Live server table · Your hand is private</footer></section>';
 const st=document.createElement('style');st.id='svuno-style';st.textContent=`
 #unoModal{display:none;position:fixed;inset:0;z-index:1000001;align-items:center;justify-content:center;padding:10px;background:radial-gradient(circle at 50% 15%,#312e81aa,#020617f2 70%);backdrop-filter:blur(14px)}
 #unoModal .svuno-shell{width:min(760px,100%);max-height:96dvh;overflow:auto;border:1px solid #fbbf2477;border-radius:28px;padding:16px;background:linear-gradient(145deg,#111827,#101827 55%,#090d18);color:#fff;box-shadow:0 25px 90px #000c,0 0 45px #f59e0b22}
 .svuno-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:4px 4px 13px;border-bottom:1px solid #ffffff1c}.svuno-head small{letter-spacing:2px;color:#fbbf24;font-size:9px;font-weight:900}.svuno-head h2{font-size:25px;margin:3px 0;background:linear-gradient(90deg,#fff7cc,#fbbf24,#f9a8d4);background-clip:text;color:transparent;font-weight:1000}.svuno-head p{margin:0;color:#a5b4c8;font-size:11px}.svuno-head-actions{display:flex;gap:6px}.svuno-head-actions button,.svuno-actions button{border:1px solid #ffffff24;border-radius:12px;padding:9px 12px;color:#fff;background:#ffffff12;font-weight:850}.svuno-head-actions #svuno-close{font-size:20px;padding:4px 12px;background:#7f1d1d}
 .svuno-table-wrap{padding:12px 0}.svuno-table{position:relative;width:min(100%,620px);height:clamp(250px,48vw,350px);margin:auto;border:9px solid #d6a43a;border-radius:50%;background:radial-gradient(ellipse,#0b7551 0%,#07543e 62%,#063b30 100%);box-shadow:inset 0 0 0 5px #f9d77a55,inset 0 0 35px #001b16,0 14px 35px #0009}.svuno-table:before{content:"";position:absolute;inset:12px;border:1px solid #f8e7ad55;border-radius:50%;pointer-events:none}.svuno-center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;flex-direction:column;gap:6px;z-index:2}.svuno-brand{font-size:9px;letter-spacing:3px;color:#f5d78b;font-weight:900}.svuno-cardback{width:48px;height:68px;border:3px solid white;border-radius:11px;background:conic-gradient(#ef4444 0 90deg,#2563eb 90deg 180deg,#eab308 180deg 270deg,#16a34a 270deg);display:grid;place-items:center;font-weight:1000;font-size:15px;text-shadow:0 2px 4px #000;box-shadow:0 6px 18px #0009;transform:rotate(-8deg)}#svuno-turn{font-size:11px;color:#fef3c7;font-weight:800;text-align:center;max-width:180px}#svuno-color{font-size:10px;color:#d1fae5}
 .svuno-seats{position:absolute;inset:0}.svuno-seat{position:absolute;left:50%;top:50%;width:94px;transform:translate(-50%,-50%);padding:7px 5px;border:1px solid #ffffff3d;border-radius:13px;background:#081c19dd;text-align:center;box-shadow:0 5px 12px #0008;font-size:10px}.svuno-seat.active{border-color:#fde047;box-shadow:0 0 16px #facc50aa}.svuno-seat b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.svuno-seat small{color:#cbd5e1}.svuno-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:8px 0}.svuno-actions button{min-width:105px;cursor:pointer}.svuno-actions .gold{background:linear-gradient(120deg,#f59e0b,#b45309);border:0;color:#211400}.svuno-actions .green{background:linear-gradient(120deg,#10b981,#047857);border:0}.svuno-hand{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;max-height:160px;overflow:auto;padding:10px 2px}.svuno-card{width:48px;height:70px;border:2px solid #fff;border-radius:10px;color:#fff;font-weight:1000;font-size:17px;box-shadow:0 5px 12px #0009;cursor:pointer}.svuno-card.red{background:linear-gradient(145deg,#fb7185,#991b1b)}.svuno-card.blue{background:linear-gradient(145deg,#60a5fa,#1e40af)}.svuno-card.green{background:linear-gradient(145deg,#4ade80,#166534)}.svuno-card.yellow{background:linear-gradient(145deg,#fde047,#a16207);color:#111}.svuno-card.wild{background:conic-gradient(#ef4444 0 90deg,#2563eb 90deg 180deg,#eab308 180deg 270deg,#16a34a 270deg)}.svuno-wild{display:flex;justify-content:center;align-items:center;gap:7px;flex-wrap:wrap}.svuno-wild button{border:0;border-radius:9px;padding:8px 12px;color:#fff;font-weight:900}.svuno-wild button[data-color=red]{background:#dc2626}.svuno-wild button[data-color=blue]{background:#2563eb}.svuno-wild button[data-color=green]{background:#16a34a}.svuno-wild button[data-color=yellow]{background:#eab308;color:#111}.svuno-shell footer{text-align:center;color:#64748b;font-size:9px;padding-top:8px}@media(max-width:480px){#unoModal{padding:5px}.svuno-shell{padding:10px!important;border-radius:20px!important}.svuno-table{height:260px;border-width:6px}.svuno-seat{width:76px;padding:6px 3px;font-size:9px}.svuno-head h2{font-size:21px}.svuno-actions button{min-width:90px;padding:8px}}`;
 if(!$('#svuno-style'))document.head.appendChild(st);
 $('#svuno-start').onclick=()=>{emit('unoStartTable');setTimeout(()=>emit('unoJoin'),80)};
 $('#svuno-join').onclick=()=>emit('unoJoin');
 $('#svuno-bot').onclick=()=>emit('unoAddBot');
 $('#svuno-draw').onclick=()=>emit('unoDrawCard');
 $('#svuno-call').onclick=()=>emit('unoCallShout');
 $('#svuno-leave').onclick=()=>{emit('unoLeave');state=null;render()};
 $('#svuno-close').onclick=()=>{m.style.display='none';restoreChat()};
 $('#svuno-hidechat').onclick=toggleChat;
 $('#svuno-wild').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(wildIndex!==null){emit('unoPlayCard',{idx:wildIndex,chosenColor:b.dataset.color});wildIndex=null;$('#svuno-wild').hidden=true}});
}
function toggleChat(){
 const selectors=['#chat-area','#chat-container','#chat-panel','#chat-section','.chat-container','#chatWindow'];
 if(!hiddenChat){chatRestore=[];selectors.forEach(sel=>document.querySelectorAll(sel).forEach(el=>{chatRestore.push([el,el.style.display]);el.style.display='none'}));hiddenChat=true;$('#svuno-hidechat').textContent='Show Chat'}
 else restoreChat();
}
function restoreChat(){if(!hiddenChat)return;chatRestore.forEach(([el,d])=>{if(el&&el.isConnected)el.style.display=d});chatRestore=[];hiddenChat=false;const b=$('#svuno-hidechat');if(b)b.textContent='Hide Chat'}
function open(mode){
 const m=modal();if(!m)return;m.style.display='flex';
 if(mode==='start')emit('unoStartTable');else emit('unoJoin');
 setTimeout(()=>emit('unoJoin'),120);
}
function render(){
 const m=modal();if(!m)return;
 const players=state?.players||[],lobby=state?.phase==='lobby',playing=state?.phase==='play';
 $('#svuno-status').textContent=state?(lobby?'Table open • '+players.length+'/10 seats':playing?'Live match • '+players.length+' players':'Waiting for table'):'No active table in this server';
 $('#svuno-seats').innerHTML=players.map((p,i)=>{const angle=(i/Math.max(players.length,1))*Math.PI*2-Math.PI/2;const radiusX=42,radiusY=39;return '<div class="svuno-seat '+(p.isTurn?'active':'')+'" style="left:'+(50+Math.cos(angle)*radiusX)+'%;top:'+(50+Math.sin(angle)*radiusY)+'%"><b>'+esc(p.username)+'</b><small>'+(playing?(p.count||0)+' cards':p.isBot?'BOT':'Joined')+'</small></div>'}).join('');
 $('#svuno-lobby-actions').hidden=!!playing;
 $('#svuno-play-actions').hidden=!playing;
 $('#svuno-start').disabled=!!playing||!state;
 $('#svuno-join').disabled=!!playing||!state;
 $('#svuno-bot').disabled=!!playing||!state||players.length>=10;
 $('#svuno-turn').textContent=playing?(state.isMyTurn?'Your turn':state.turnName+"'s turn"):(lobby?'Tap Start UNO when ready':'Create a table or join one');
 const top=state?.topCard;$('#svuno-topcard').textContent=top?(top.v==='WILD'?'WILD':top.v):'UNO';
 $('#svuno-topcard').style.background=top?({red:'#dc2626',blue:'#2563eb',green:'#16a34a',yellow:'#eab308',wild:'conic-gradient(#ef4444 0 90deg,#2563eb 90deg 180deg,#eab308 180deg 270deg,#16a34a 270deg)'}[top.c]):'conic-gradient(#ef4444 0 90deg,#2563eb 90deg 180deg,#eab308 180deg 270deg,#16a34a 270deg)';
 $('#svuno-color').textContent=state?.activeColor?'Active colour: '+state.activeColor.toUpperCase():'';
 $('#svuno-hand').innerHTML=(state?.myHand||[]).map((c,i)=>'<button class="svuno-card '+esc(c.c)+'" data-card="'+i+'" '+(!state.isMyTurn?'disabled':'')+'>'+esc(c.v)+'</button>').join('');
 $('#svuno-hand').querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.card),c=state?.myHand?.[i];if(!c||!state.isMyTurn)return;if(c.c==='wild'){wildIndex=i;$('#svuno-wild').hidden=false}else emit('unoPlayCard',{idx:i})});
 $('#svuno-wild').hidden=wildIndex===null;
}
function attach(){
 const s=sock();if(!s||!s.on)return false;
 if(s.__svUnoBound)return true;s.__svUnoBound=true;
 s.on('unoSync',data=>{state=data||null;render()});
 s.on('unoEnd',()=>{state=null;render()});
 return true;
}
build();window.openUnoLounge=open;
if(!attach()){let tries=0;const timer=setInterval(()=>{if(attach()||++tries>50)clearInterval(timer)},200)}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal()?.style.display==='flex'){modal().style.display='none';restoreChat()}});
})();