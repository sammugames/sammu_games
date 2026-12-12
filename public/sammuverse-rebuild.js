/* SammuVerse rebuild shell + chat-first engagement */
(function(){
 'use strict';
 if(window.__sammuVerseRebuildV3)return;window.__sammuVerseRebuildV3=true;
 const $=(s,r=document)=>r.querySelector(s);
 function sendCommand(cmd){
   const input=$('#chat-input');
   if(!input)return;
   input.value=cmd;
   if(typeof window.sendChat==='function')window.sendChat();
   else if(window.socket){window.socket.emit('chatMessage',cmd);input.value='';}
   else {input.focus();input.placeholder='Join the lobby to play';}
 }
 function build(){
  const game=$('#game-screen'),hero=$('#sv-mascot-hero'),chat=$('#chat-area'),input=$('#chat-input'),players=$('#player-list'),arena=$('#arena-container');
  if(!game||!hero||!chat||!input||!players||!arena||game.dataset.svBuilt==='yes')return false;
  game.dataset.svBuilt='yes';
  // Keep one canonical chat stream and one composer in the new layout.
  document.querySelectorAll('#chat-area').forEach((node,i)=>{if(i>0)node.remove();});
  const oldHead=$('h1',game),theme=$('.theme-bar',game),score=$('.score-board',game),mvp=$('#mvp-bar'),hall=$('#legendary-hall'),teams=$('.team-arena',game),host=$('#host-panel'),react=$('.react-box',game);
  const composer=input.parentElement;
  const playerTitle=[...game.querySelectorAll('h3')].find(n=>n.textContent.includes('Lobby Players'));
  const top=document.createElement('header');top.className='sv-topbar';
  top.innerHTML='<div class="sv-brand"><div class="sv-brand-mark">🦖</div><div><div class="sv-brand-name">SammuVerse</div><div class="sv-brand-tag">PLAY • CHAT • EXPLORE • TOGETHER</div></div></div><nav class="sv-nav"><button class="active" data-go="sv-mascot-hero">⌂ Home</button><button data-go="sv-rebuild-center">▣ Chat</button><button data-go="sv-rebuild-left">♙ Players</button><button data-go="sv-rebuild-right">★ Arena</button></nav><div class="sv-online-pill">● LIVE UNIVERSE</div>';
  game.insertBefore(top,hero);
  const grid=document.createElement('div');grid.id='sv-rebuild-grid';
  const left=document.createElement('aside');left.id='sv-rebuild-left';left.className='sv-panel';
  const center=document.createElement('main');center.id='sv-rebuild-center';center.className='sv-panel';
  const right=document.createElement('aside');right.id='sv-rebuild-right';right.className='sv-panel';
  left.innerHTML='<h2>🌌 Your Space <span style="color:#67e8f9;font-size:10px">PROFILE</span></h2><div class="sv-profile"><div class="sv-profile-avatar" id="sv-profile-avatar">🦖</div><div><div class="sv-profile-name" id="sv-profile-name">Space Explorer</div><div class="sv-profile-level">✦ UNIVERSE MEMBER</div></div></div><div class="sv-section-kicker">⚡ QUICK CHAT GAMES</div><div class="sv-quick-grid"><button data-cmd="!task">🎯 Quick Task</button><button data-cmd="!quiz">🧠 Brain Quiz</button><button data-cmd="!riddle">🔐 Mystery Riddle</button><button data-cmd="!unscramble">🔤 Word Rush</button></div><div class="sv-task-card" style="margin-top:10px"><strong>🎁 MYSTERY BOX DROP</strong><p>Keep chat open! A secret code appears in the lobby; first correct entry wins the surprise.</p></div><div class="sv-section-kicker">👥 PLAYERS IN LOBBY</div>';
  center.innerHTML='<div class="sv-chat-head"><div class="sv-chat-title">💬 SammuVerse Chat</div><div class="sv-live-tag">● REAL-TIME COMMUNITY</div></div><div class="sv-chat-tools"><button data-cmd="!task">⚡ Get a task</button><button data-cmd="!quiz">🧠 Quiz me</button><button data-cmd="!movie">🎬 Movie guess</button><button data-cmd="!word">🔗 Word chain</button></div>';
  right.innerHTML='<h2>🚀 Explore SammuVerse</h2><div class="sv-section-kicker">CHAT CHALLENGES</div><div class="sv-game-grid"><button class="sv-game-tile" data-cmd="!movie"><span>🎬</span>Movie Guess</button><button class="sv-game-tile" data-cmd="!anime"><span>🍥</span>Anime Quiz</button><button class="sv-game-tile" data-cmd="!quiz"><span>🧠</span>Brain Battle</button><button class="sv-game-tile" data-cmd="!word"><span>🔗</span>Word Chain</button><button class="sv-game-tile" data-cmd="!riddle"><span>🗝️</span>Riddle Room</button><button class="sv-game-tile" data-cmd="!unscramble"><span>🔤</span>Word Rush</button></div><div class="sv-section-kicker">SAMMU ARENA</div><div class="sv-arena-cta"><div style="font-size:30px">🏆</div><strong>Live Multiplayer Arena</strong><div style="font-size:10px;color:#fef3c7;margin-top:4px">Team up • Compete • Win</div></div><div class="sv-section-kicker">LIVE STATS</div><div class="sv-stat-grid"><div class="sv-stat"><b id="sv-stat-players">0</b><small>PLAYERS</small></div><div class="sv-stat"><b>∞</b><small>CHAT FUN</small></div><div class="sv-stat"><b>⚡</b><small>LIVE</small></div></div>';
  game.insertBefore(grid,hero.nextSibling);grid.append(left,center,right);
  left.append(playerTitle||document.createElement('div'));left.append(players);if(react)left.append(react);
  const chatStage=document.createElement('div');chatStage.className='sv-chat-stage';
  chatStage.append(chat);
  const composerWrap=document.createElement('div');composerWrap.className='sv-composer-wrap';composerWrap.append(composer);
  chatStage.append(composerWrap);center.append(chatStage);
  // Remove any stale duplicate chat shells left by earlier UI injections.
  document.querySelectorAll('.sv-old-chat-clone,[data-sv-chat-duplicate="true"]').forEach(n=>n.remove());
  const rightNodes=[oldHead,theme,score,mvp,hall,teams,host,arena].filter(Boolean);
  rightNodes.forEach(node=>{const card=document.createElement('section');card.className='sv-rebuild-card';card.append(node);right.append(card);});
  const rotate=document.createElement('div');rotate.className='sv-rotate-screen';rotate.innerHTML='<div class="sv-rotate-card"><div class="sv-rotate-icon">📱↻</div><div class="sv-rotate-title">SammuVerse is built for landscape</div><p>Rotate your phone sideways for the full gaming universe.</p><button type="button" id="sv-rotate-continue">I rotated — enter universe</button><small>Tip: turn on Auto-rotate in your phone settings.</small></div>';document.body.append(rotate);
  const enter=()=>{rotate.classList.add('is-dismissed');try{if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}catch(_){}};
  $('#sv-rotate-continue',rotate).addEventListener('click',enter);
  const updateOrientation=()=>{rotate.classList.toggle('is-portrait',window.matchMedia('(orientation: portrait)').matches);rotate.classList.toggle('is-landscape',window.matchMedia('(orientation: landscape)').matches);};window.addEventListener('orientationchange',updateOrientation);window.addEventListener('resize',updateOrientation);updateOrientation();
  const name=$('#username-input')?.value?.trim();if(name)$('#sv-profile-name').textContent=name;
  const avatar=$('.avatar-opt.selected', $('#login-screen')||document);if(avatar)$('#sv-profile-avatar').textContent=avatar.textContent.trim();
  const count=$('#player-count'),mirror=$('#sv-stat-players');
  if(count&&mirror){const sync=()=>mirror.textContent=count.textContent||'0';new MutationObserver(sync).observe(count,{childList:true,subtree:true,characterData:true});sync();}
  top.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{const t=$('#'+b.dataset.go);if(t)t.scrollIntoView({behavior:'smooth',block:'start'});top.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));}));
  game.addEventListener('click',e=>{const b=e.target.closest('[data-cmd]');if(b){e.preventDefault();sendCommand(b.dataset.cmd);}});
  const arenaBtn=right.querySelector('.sv-arena-cta');if(arenaBtn)arenaBtn.addEventListener('click',()=>{const target=$('#arena-container');if(target)target.scrollIntoView({behavior:'smooth',block:'start'});});
  return true;
 }
 function start(){let tries=0;const timer=setInterval(()=>{if(build()||++tries>100)clearInterval(timer);},200);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
