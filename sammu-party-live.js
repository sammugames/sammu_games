(() => {
'use strict';
if(window.__svPartyLive)return;window.__svPartyLive=true;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,lastError='',socket=null;
function gameId(title){return ({'Daily Chaos':'daily','Mystery Box':'mystery','Emoji Decode':'emoji','Quiz Rush':'quiz','Word Chain':'word','Quick Math':'math','Would You Rather':'choice','Meme Caption':'caption','Reaction Rush':'reaction','Story Relay':'story'})[title]||'daily'}
function getTitle(){const h=$('.svpd-game h2');return h?h.textContent.trim():'Party Deck'}
function getPrompt(){const p=$('.svpd-prompt');return p?p.innerText.replace(/\s+/g,' ').trim().slice(0,180):''}
function getOptions(){return Array.from(document.querySelectorAll('.svpd-game .svpd-option')).slice(0,4).map(x=>x.innerText.trim().slice(0,100))}
function send(name,data){if(!socket||!socket.connected){lastError='Connecting to server…';render();return}socket.emit(name,data||{})}
function join(){send('svPartyDeckJoin')}
function start(){
 const title=getTitle(),prompt=getPrompt(),options=getOptions(),id=gameId(title),m=prompt.match(/Start with:\s*([a-z])/i);
 send('svPartyDeckStart',{gameId:id,title,prompt,options,startLetter:m?m[1].toUpperCase():''});
}
function actionVote(index){if(!state)return;send('svPartyDeckAction',{gameId:state.gameId,type:'vote',index})}
function actionEntry(){if(!state)return;const input=$('#svpd-live-entry');if(!input)return;const text=input.value.trim();if(!text)return;send('svPartyDeckAction',{gameId:state.gameId,type:'entry',text});input.value=''}
function render(){
 const game=$('.svpd-game');
 if(game){
  let panel=$('#svpd-live-panel',game);
  if(!panel){panel=document.createElement('section');panel.id='svpd-live-panel';panel.style.cssText='margin:14px 0;padding:13px;border:1px solid #fbbf2444;border-radius:15px;background:#fbbf240b;color:#fff';const feedback=$('#svpd-feedback',game);if(feedback)feedback.insertAdjacentElement('beforebegin',panel);else game.appendChild(panel)}
  let html='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><b style="color:#fcd34d;font-size:13px">🌐 LIVE SERVER ROUND</b><span style="font-size:10px;color:#a1a1aa">same server only</span></div>';
  html+='<div style="display:flex;gap:8px;margin:10px 0"><button type="button" data-svpl-start style="flex:1;padding:10px;border:0;border-radius:10px;background:linear-gradient(110deg,#d97706,#fbbf24);color:#211503;font-weight:900">Start live round</button><button type="button" data-svpl-join style="flex:1;padding:10px;border:1px solid #ffffff2b;border-radius:10px;background:#ffffff10;color:#fff;font-weight:800">Join current</button></div>';
  if(lastError)html+='<p style="font-size:11px;color:#fca5a5;margin:5px 0">'+esc(lastError)+'</p>';
  if(state){
   const votes=state.votes||{},players=Array.isArray(state.players)?state.players:[];
   html+='<div style="padding:10px;border-radius:11px;background:#ffffff09"><b>'+esc(state.title)+'</b><p style="font-size:12px;color:#cbd5e1;margin:5px 0">'+esc(state.prompt||'Live activity started by '+state.startedBy)+'</p><small style="color:#a1a1aa">Started by '+esc(state.startedBy)+' · '+players.length+' players joined</small>';
   if(state.options&&state.options.length){
    html+='<div style="display:grid;gap:6px;margin-top:10px">'+state.options.map((o,i)=>'<button type="button" data-svpl-vote="'+i+'" style="padding:9px;border:1px solid #ffffff22;border-radius:9px;background:#ffffff0b;color:#fff;text-align:left">'+esc(o)+' <small style="color:#fbbf24">· '+Object.values(votes).filter(v=>v===i).length+' votes</small></button>').join('')+'</div>';
   }else{
    html+='<div style="display:flex;gap:6px;margin-top:10px"><input id="svpd-live-entry" maxlength="150" placeholder="'+(state.gameId==='word'?'Continue the word chain…':state.gameId==='story'?'Add the next story line…':'Add your entry…')+'" style="min-width:0;flex:1;padding:10px;border:1px solid #ffffff25;border-radius:9px;background:#09090b;color:#fff"><button type="button" data-svpl-submit style="padding:9px 12px;border:0;border-radius:9px;background:#a16207;color:white;font-weight:800">Send</button></div>';
   }
   if(state.entries&&state.entries.length){html+='<div style="margin-top:10px;display:grid;gap:5px">'+state.entries.slice(-6).map(e=>'<div style="padding:7px 9px;border-radius:8px;background:#ffffff08;font-size:11px"><b style="color:#fbbf24">'+esc(e.username)+':</b> '+esc(e.text)+'</div>').join('')+'</div>'}
   if(players.length)html+='<div style="margin-top:8px;color:#94a3b8;font-size:10px">Players: '+players.map(esc).join(' · ')+'</div>';
   html+='</div>';
  }else html+='<p style="margin:6px 0 0;color:#a1a1aa;font-size:11px">No live round loaded. Join current to check, or start one for your server.</p>';
  panel.innerHTML=html;
  $('[data-svpl-start]',panel).onclick=start;$('[data-svpl-join]',panel).onclick=join;
  panel.querySelectorAll('[data-svpl-vote]').forEach(b=>b.onclick=()=>actionVote(Number(b.dataset.svplVote)));
  const submit=$('[data-svpl-submit]',panel);if(submit)submit.onclick=actionEntry;
  const entry=$('#svpd-live-entry',panel);if(entry)entry.addEventListener('keydown',e=>{if(e.key==='Enter')actionEntry()});
 }else{
  const grid=$('.svpd-grid');
  if(grid&&state&&!$('#svpd-live-banner')){
   const banner=document.createElement('div');banner.id='svpd-live-banner';banner.style.cssText='grid-column:1/-1;padding:12px;border:1px solid #fbbf2466;border-radius:14px;background:#fbbf2412;color:#fff';
   banner.innerHTML='<b style="color:#fcd34d">🌐 LIVE ROUND: '+esc(state.title)+'</b><p style="font-size:11px;color:#cbd5e1;margin:5px 0">'+esc(state.startedBy)+' started this · '+(state.players||[]).length+' players</p><button type="button" style="padding:8px 12px;border:0;border-radius:9px;background:#d97706;color:#fff;font-weight:800">Join live round</button>';
   banner.querySelector('button').onclick=join;grid.prepend(banner);
  }else if(grid&&!state){const old=$('#svpd-live-banner');if(old)old.remove()}
 }
}
function attach(){
 socket=window.socket;
 if(!socket||typeof socket.on!=='function')return false;
 socket.on('svPartyDeckState',next=>{state=next||null;lastError='';render()});
 socket.on('svPartyDeckError',message=>{lastError=String(message||'Could not join the live round.');render()});
 return true;
}
if(!attach()){let tries=0;const t=setInterval(()=>{if(attach()||++tries>40)clearInterval(t)},250)}
const root=$('#svpd-content')||document.body;
new MutationObserver(()=>render()).observe(root,{childList:true,subtree:true});
document.addEventListener('click',e=>{if(e.target.closest('#sv-party-launch'))setTimeout(render,50)});
})();