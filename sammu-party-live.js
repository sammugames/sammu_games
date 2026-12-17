(() => {
'use strict';
if(window.__svPartyLive)return;window.__svPartyLive=true;
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,error='',sock=null;
const ids={'Daily Chaos':'daily','Mystery Box':'mystery','Emoji Decode':'emoji','Quiz Rush':'quiz','Word Chain':'word','Quick Math':'math','Would You Rather':'choice','Meme Caption':'caption','Reaction Rush':'reaction','Story Relay':'story'};
function send(ev,data){if(sock&&sock.connected){sock.emit(ev,data||{});error=''}else error='Connecting to server…';render()}
function join(){send('svPartyDeckJoin')}
function start(){const h=$('.svpd-game h2'),p=$('.svpd-prompt'),title=h?h.textContent.trim():'Party Deck',prompt=p?p.innerText.replace(/\s+/g,' ').trim().slice(0,180):'',opts=Array.from(document.querySelectorAll('.svpd-game .svpd-option')).slice(0,4).map(b=>b.innerText.trim().slice(0,100)),m=prompt.match(/Start with:\s*([a-z])/i);send('svPartyDeckStart',{gameId:ids[title]||'daily',title,prompt,options:opts,startLetter:m?m[1].toUpperCase():''})}
function vote(i){if(state)send('svPartyDeckAction',{gameId:state.gameId,type:'vote',index:i})}
function entry(){if(!state)return;const el=$('#svpd-live-entry'),text=el&&el.value.trim();if(text){send('svPartyDeckAction',{gameId:state.gameId,type:'entry',text});el.value=''}}
function render(){
 const game=$('.svpd-game');
 if(game){
  let panel=$('#svpd-live-panel',game);
  if(!panel){panel=document.createElement('section');panel.id='svpd-live-panel';panel.style.cssText='margin:14px 0;padding:13px;border:1px solid #fbbf2444;border-radius:15px;background:#fbbf240b;color:#fff';const fb=$('#svpd-feedback',game);if(fb)fb.insertAdjacentElement('beforebegin',panel);else game.appendChild(panel)}
  let h='<div style="display:flex;justify-content:space-between;gap:8px"><b style="color:#fcd34d;font-size:13px">🌐 LIVE SERVER ROUND</b><small style="color:#a1a1aa">same server</small></div><div style="display:flex;gap:8px;margin:10px 0"><button data-pl-start style="flex:1;padding:10px;border:0;border-radius:10px;background:linear-gradient(110deg,#d97706,#fbbf24);color:#211503;font-weight:900">Start live round</button><button data-pl-join style="flex:1;padding:10px;border:1px solid #ffffff2b;border-radius:10px;background:#ffffff10;color:#fff;font-weight:800">Join current</button></div>';
  if(error)h+='<p style="font-size:11px;color:#fca5a5">'+esc(error)+'</p>';
  if(state){const votes=state.votes||{},players=state.players||[];h+='<div style="padding:10px;border-radius:11px;background:#ffffff09"><b>'+esc(state.title)+'</b><p style="font-size:12px;color:#cbd5e1;margin:5px 0">'+esc(state.prompt||'Live round started by '+state.startedBy)+'</p><small style="color:#a1a1aa">'+esc(state.startedBy)+' · '+players.length+' players</small>';
   if(state.options&&state.options.length){h+='<div style="display:grid;gap:6px;margin-top:10px">'+state.options.map((o,i)=>'<button data-pl-vote="'+i+'" style="padding:9px;border:1px solid #ffffff22;border-radius:9px;background:#ffffff0b;color:#fff;text-align:left">'+esc(o)+' <small style="color:#fbbf24">· '+Object.values(votes).filter(v=>v===i).length+' votes</small></button>').join('')+'</div>'}
   else h+='<div style="display:flex;gap:6px;margin-top:10px"><input id="svpd-live-entry" maxlength="150" placeholder="'+(state.gameId==='word'?'Continue word chain…':state.gameId==='story'?'Add story line…':'Add your entry…')+'" style="min-width:0;flex:1;padding:10px;border:1px solid #ffffff25;border-radius:9px;background:#09090b;color:#fff"><button data-pl-submit style="padding:9px 12px;border:0;border-radius:9px;background:#a16207;color:white;font-weight:800">Send</button></div>';
   if(state.entries&&state.entries.length)h+='<div style="margin-top:10px;display:grid;gap:5px">'+state.entries.slice(-6).map(e=>'<div style="padding:7px 9px;border-radius:8px;background:#ffffff08;font-size:11px"><b style="color:#fbbf24">'+esc(e.username)+':</b> '+esc(e.text)+'</div>').join('')+'</div>';
   if(players.length)h+='<div style="margin-top:8px;color:#94a3b8;font-size:10px">Players: '+players.map(esc).join(' · ')+'</div>';h+='</div>'
  }else h+='<p style="color:#a1a1aa;font-size:11px">No live round loaded. Join current to check or start one for this server.</p>';
  panel.innerHTML=h; $('[data-pl-start]',panel).onclick=start;$('[data-pl-join]',panel).onclick=join;
  panel.querySelectorAll('[data-pl-vote]').forEach(b=>b.onclick=()=>vote(Number(b.dataset.plVote)));
  const sb=$('[data-pl-submit]',panel);if(sb)sb.onclick=entry;
  const inp=$('#svpd-live-entry',panel);if(inp)inp.onkeydown=e=>{if(e.key==='Enter')entry()};
 }else{
  const grid=$('.svpd-grid'),old=$('#svpd-live-banner');
  if(grid&&state&&!old){const b=document.createElement('div');b.id='svpd-live-banner';b.style.cssText='grid-column:1/-1;padding:12px;border:1px solid #fbbf2466;border-radius:14px;background:#fbbf2412;color:#fff';b.innerHTML='<b style="color:#fcd34d">🌐 LIVE ROUND: '+esc(state.title)+'</b><p style="font-size:11px;color:#cbd5e1;margin:5px 0">'+esc(state.startedBy)+' started · '+(state.players||[]).length+' players</p><button style="padding:8px 12px;border:0;border-radius:9px;background:#d97706;color:#fff;font-weight:800">Join live round</button>';b.querySelector('button').onclick=join;grid.prepend(b)}
  if(grid&&!state&&old)old.remove();
 }
}
function attach(){sock=window.socket;if(!sock||!sock.on)return false;sock.on('svPartyDeckState',s=>{state=s||null;error='';render()});sock.on('svPartyDeckError',m=>{error=String(m||'Could not join live round');render()});return true}
if(!attach()){let n=0,t=setInterval(()=>{if(attach()||++n>40)clearInterval(t)},250)}
const root=$('#svpd-content')||document.body;new MutationObserver(render).observe(root,{childList:true,subtree:true});
document.addEventListener('click',e=>{if(e.target.closest('#sv-party-launch'))setTimeout(()=>{join();render()},80)});
})();