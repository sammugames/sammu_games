/* SammuVerse Rebuild — reuses the existing live game/chat elements */
(function(){
 'use strict';
 if(window.__sammuVerseRebuildBoot)return;window.__sammuVerseRebuildBoot=true;
 const $=(q,root=document)=>root.querySelector(q);
 function build(){
  const game=$('#game-screen');if(!game)return false;if($('#sv-rebuild-grid'))return true;
  const hero=$('#sv-mascot-hero'),chat=$('#chat-area'),input=$('#chat-input'),composer=input&&input.parentElement;
  const players=$('#player-list'),reactions=$('.react-box'),arena=$('#arena-container');
  if(!chat||!composer||!arena)return;
  const headings=[...game.querySelectorAll('h3')];
  const playerHeading=headings.find(n=>(n.textContent||'').toLowerCase().includes('lobby players'));
  const score=$('.score-board',game),mvp=$('#mvp-bar'),hall=$('#legendary-hall'),teams=$('.team-arena',game),host=$('#host-panel');
  const top=document.createElement('header');top.className='sv-rebuild-header';
  top.innerHTML='<div class="sv-rebuild-brand"><span class="sv-rebuild-mark">🦖</span><span>SAMMUVERSE<small>THE MULTIPLAYER UNIVERSE</small></span></div><nav class="sv-rebuild-nav" aria-label="Main navigation"><button type="button" data-sv-target="sv-rebuild-center">💬 Chat</button><button type="button" data-sv-target="sv-rebuild-left">👥 Players</button><button type="button" data-sv-target="sv-rebuild-right">🎮 Arena</button><button type="button" data-sv-target="sv-mascot-hero">🏠 Home</button></nav><span class="sv-rebuild-live">● LIVE LOBBY</span>';
  game.insertBefore(top,hero||game.firstChild);
  const grid=document.createElement('div');grid.id='sv-rebuild-grid';
  const left=document.createElement('aside');left.id='sv-rebuild-left';left.className='sv-rebuild-panel';
  const center=document.createElement('main');center.id='sv-rebuild-center';center.className='sv-rebuild-panel';
  const right=document.createElement('aside');right.id='sv-rebuild-right';right.className='sv-rebuild-panel';
  left.innerHTML='<h2>Community</h2><div class="sv-panel-label">PLAYERS ONLINE</div>';
  center.innerHTML='<div class="sv-chat-heading"><strong>💬 Community Chat</strong><span>● REAL-TIME</span></div>';
  right.innerHTML='<h2>Live Arena</h2><div class="sv-rebuild-card"><div class="sv-mini-stat">PLAYERS IN LOBBY</div><div class="sv-count" id="sv-rebuild-player-count">0</div></div>';
  game.insertBefore(grid,(hero||top).nextSibling);grid.append(left,center,right);
  if(playerHeading)left.append(playerHeading);if(players)left.append(players);if(reactions)left.append(reactions);
  center.append(chat);
  const quick=document.createElement('div');quick.className='sv-game-shelf';quick.innerHTML='<span class="sv-game-chip">⚡ Live multiplayer</span><span class="sv-game-chip">🏆 Team battles</span><span class="sv-game-chip">🧩 Mini-games</span><span class="sv-game-chip">🎨 Creative games</span>';
  center.append(quick);
  const wrap=document.createElement('div');wrap.className='sv-chat-composer';wrap.append(composer);center.append(wrap);
  [score,mvp,hall,teams,host,arena].filter(Boolean).forEach((node)=>{const card=document.createElement('section');card.className='sv-rebuild-card';card.append(node);right.append(card);});
  const count=$('#player-count'),mirror=$('#sv-rebuild-player-count');
  if(count&&mirror){const sync=()=>mirror.textContent=count.textContent||'0';new MutationObserver(sync).observe(count,{childList:true,subtree:true,characterData:true});sync();}
  top.querySelectorAll('[data-sv-target]').forEach(btn=>btn.addEventListener('click',()=>{const target=$('#'+btn.dataset.svTarget);if(target)target.scrollIntoView({behavior:'smooth',block:'start'});}));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build,{once:true});else build();
 let n=0;const timer=setInterval(()=>{if(build()||++n>80)clearInterval(timer)},250);
})();
