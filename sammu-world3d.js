(() => {
  'use strict';
  if (window.__SAMMU_WORLD3D__) return;
  window.__SAMMU_WORLD3D__ = true;
  const style = document.createElement('link');
  style.rel = 'stylesheet'; style.href = '/sammu-world3d.css?v=1'; document.head.appendChild(style);
  const launch = document.createElement('button');
  launch.id = 'sv-world3d-launch';
  launch.innerHTML = '<span>🌍</span><span><b>ENTER 3D WORLD</b><small>Explore the floating islands</small></span><strong>↗</strong>';
  launch.type = 'button';
  const footer = document.querySelector('.sv-home-footer');
  if (footer) footer.insertBefore(launch, footer.firstChild);
  else document.body.appendChild(launch);
  const shell = document.createElement('section');
  shell.id = 'sv-world3d';
  shell.innerHTML = '<div class="sv3d-top"><div><b>🌌 SAMMUVERSE</b><small>THE SKY ISLANDS · EARLY ACCESS</small></div><button id="sv3d-exit" type="button">✕ EXIT</button></div><div class="sv3d-hud"><span id="sv3d-status">Loading your world…</span><span>WASD / ARROWS · DRAG TO LOOK</span></div><div id="sv3d-canvas"></div><div class="sv3d-controls"><div class="sv3d-pad"><button data-move="forward">▲</button><div><button data-move="left">◀</button><button data-move="back">▼</button><button data-move="right">▶</button></div></div><button id="sv3d-jump">⬆ JUMP</button></div><div class="sv3d-tip">Explore the island · Find the glowing portal · More multiplayer quests coming soon</div>';
  document.body.appendChild(shell);
  async function bootstrapSupabaseProfile(){
    try {
      const status=await fetch('/api/sammu/status').then(r=>r.json());
      if(!status.configured)return;
      let token=localStorage.getItem('sammu_supabase_access_token');
      if(!token){
        const auth=await fetch('/api/sammu/auth/anonymous',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>r.json());
        if(!auth.ok||!auth.access_token)throw new Error(auth.error||'Supabase sign-in unavailable');
        token=auth.access_token;localStorage.setItem('sammu_supabase_access_token',token);
      }
      const username=(document.getElementById('username-input')?.value||'').trim();
      const avatar=window.myAvatar||'🥷';
      if(username.length>=3){
        const saved=await fetch('/api/sammu/profile',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({username,avatar})}).then(r=>r.json());
        if(!saved.ok)console.warn('[Sammu Supabase profile]',saved.error);
      }
    } catch(err){console.warn('[Sammu Supabase] Profile sync skipped:',err.message);}
  }
  const originalEnterLobby=window.enterLobby;
  if(typeof originalEnterLobby==='function'){
    window.enterLobby=function(...args){const run=()=>originalEnterLobby.apply(this,args);bootstrapSupabaseProfile().finally(run);};
  }
  function supabaseRoom(){return String(window.selectedServerId||localStorage.getItem('sammu_selected_server')||'global').slice(0,80);}
  function supabaseToken(){return localStorage.getItem('sammu_supabase_access_token')||'';}
  async function loadSavedChat(){
    const token=supabaseToken(),area=document.getElementById('chat-area');if(!token||!area)return;
    const room=supabaseRoom();if(area.dataset.svHistoryRoom===room)return;
    try{
      const data=await fetch('/api/sammu/messages?room='+encodeURIComponent(room),{headers:{Authorization:'Bearer '+token}}).then(r=>r.json());
      if(!data.ok)return;area.dataset.svHistoryRoom=room;
      if(!data.messages?.length)return;
      const marker=document.createElement('div');marker.className='bubble-container msg-container-system';const mb=document.createElement('div');mb.className='msg-bubble';mb.textContent='↻ Previous messages';marker.appendChild(mb);area.prepend(marker);
      [...data.messages].reverse().forEach(msg=>{const row=document.createElement('div');row.className='bubble-container msg-container-incoming';row.dataset.svHistoryId=String(msg.id);const sender=document.createElement('div');sender.className='msg-sender-title';sender.textContent=msg.username||'Player';const bubble=document.createElement('div');bubble.className='msg-bubble';bubble.textContent=msg.body||'';row.append(sender,bubble);area.insertBefore(row,marker.nextSibling);});
    }catch(err){console.warn('[Sammu Supabase] History load skipped:',err.message);}
  }
  async function saveChat(payload){
    const token=supabaseToken();if(!token)return;
    const body=typeof payload==='string'?payload:payload?.text;
    const username=(typeof payload==='object'&&payload?.username)||window._savedUname||localStorage.getItem('sammu_username')||'Player';
    if(typeof body!=='string'||!body.trim()||/^[!/]/.test(body.trim()))return;
    try{await fetch('/api/sammu/messages',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({room_id:supabaseRoom(),username,body:body.trim()})});}
    catch(err){console.warn('[Sammu Supabase] Message save skipped:',err.message);}
  }
  const liveSocket=window.socket;
  if(liveSocket&&!liveSocket.__svSupabaseBound){
    liveSocket.__svSupabaseBound=true;
    const originalEmit=liveSocket.emit.bind(liveSocket);
    liveSocket.emit=function(event,payload,...args){
      if(event==='chatMessage')saveChat(payload);
      const result=originalEmit(event,payload,...args);
      if(event==='joinRoom')setTimeout(loadSavedChat,1400);
      return result;
    };
    liveSocket.on('connect',()=>setTimeout(loadSavedChat,1600));
  }
  let renderer, scene, camera, avatar, frame=0, active=false, last=0, yaw=0, pitch=.18, keys={}, touchMove={x:0,z:0}, jumpV=0, groundY=1;
  const cleanup=()=>{active=false;if(frame)cancelAnimationFrame(frame);frame=0;if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null;}};
  function status(t){const el=document.getElementById('sv3d-status');if(el)el.textContent=t;}
  async function start(){
    shell.classList.add('open'); launch.style.display='none';
    if(active)return;
    try {
      const THREE = await import('/node_modules/three/build/three.module.js');
      scene=new THREE.Scene(); scene.background=new THREE.Color(0x87c9ee); scene.fog=new THREE.Fog(0x87c9ee,38,115);
      camera=new THREE.PerspectiveCamera(65,1,.1,220);
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
      document.getElementById('sv3d-canvas').appendChild(renderer.domElement);
      scene.add(new THREE.HemisphereLight(0xc9edff,0x52604c,2.0));
      const sun=new THREE.DirectionalLight(0xfff0ce,2.5);sun.position.set(-12,24,12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
      const mat=(color,roughness=.88)=>new THREE.MeshStandardMaterial({color,roughness});
      const grass=mat(0x65a86c), earth=mat(0x70513d), rock=mat(0x64748b), trunk=mat(0x79513a), leaf=mat(0x287a58), gold=mat(0xffd66b,.32);
      function box(x,y,z,sx,sy,sz,m){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
      function island(x,z,r=12,h=2){
        const top=new THREE.Mesh(new THREE.CylinderGeometry(r*.88,r*.62,h,9,1),grass);top.position.set(x,0,z);top.castShadow=true;top.receiveShadow=true;scene.add(top);
        const under=new THREE.Mesh(new THREE.ConeGeometry(r*.68,h*2.8,9),rock);under.position.set(x,-h*1.55,z);under.rotation.y=.25;under.castShadow=true;scene.add(under);
        const ring=new THREE.Mesh(new THREE.TorusGeometry(r*.9,.11,8,64),gold);ring.rotation.x=Math.PI/2;ring.position.set(x,.16,z);scene.add(ring);
      }
      island(0,0,14,2.1); island(-24,-23,7,1.4); island(25,-30,8,1.6); island(30,20,6,1.2);
      // Main island meadow and paths
      const pathMat=mat(0xcbb58a);const path=new THREE.Mesh(new THREE.RingGeometry(3.4,4.6,48),pathMat);path.rotation.x=-Math.PI/2;path.position.y=1.08;scene.add(path);
      for(let i=0;i<17;i++){const a=i*2.399,r=5+Math.random()*7;const x=Math.cos(a)*r,z=Math.sin(a)*r;box(x,1.2,z,.22,.12,.22,mat(0x7cba80));}
      function tree(x,z,scale=1){const t=new THREE.Mesh(new THREE.CylinderGeometry(.22*scale,.34*scale,1.8*scale,7),trunk);t.position.set(x,1.9*scale,z);t.castShadow=true;scene.add(t);for(let j=0;j<3;j++){const c=new THREE.Mesh(new THREE.ConeGeometry((1.1-j*.17)*scale,1.7*scale,7),leaf);c.position.set(x,(2.5+j*.55)*scale,z);c.castShadow=true;scene.add(c);}}
      [[-8,-5],[8,-7],[-9,6],[9,7],[0,-10],[4,10],[-4,10]].forEach(p=>tree(p[0],p[1],.8+Math.random()*.4));
      // Portal landmark
      const portal=new THREE.Group();portal.position.set(0,2.9,-8);scene.add(portal);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(2.05,.22,16,64),new THREE.MeshStandardMaterial({color:0x60eaff,emissive:0x1599dd,emissiveIntensity:1.7,metalness:.45,roughness:.25}));portal.add(ring);
      const core=new THREE.Mesh(new THREE.CircleGeometry(1.78,48),new THREE.MeshBasicMaterial({color:0x2874b8,transparent:true,opacity:.28,side:THREE.DoubleSide}));portal.add(core);
      box(-2.1,1.45,-8,.4,2.9,.55,gold);box(2.1,1.45,-8,.4,2.9,.55,gold);
      // Floating crystals and clouds
      for(let i=0;i<12;i++){const a=i*.9,r=20+Math.random()*20;const c=new THREE.Mesh(new THREE.OctahedronGeometry(.55+Math.random()*.7),new THREE.MeshStandardMaterial({color:i%2?0x79e8ff:0xbba4ff,emissive:i%2?0x164e63:0x4c1d95,emissiveIntensity:.5,metalness:.45}));c.position.set(Math.cos(a)*r,4+Math.random()*8,Math.sin(a)*r);scene.add(c);}
      const cloudMat=new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.78,roughness:1});
      for(let i=0;i<15;i++){const g=new THREE.Group();const x=(Math.random()-.5)*100,z=(Math.random()-.5)*100;for(let j=0;j<4;j++){const c=new THREE.Mesh(new THREE.SphereGeometry(1.7+Math.random(),12,8),cloudMat);c.position.set(j*1.6,Math.random()*.5,Math.random()*1.3);g.add(c);}g.position.set(x,10+Math.random()*10,z);scene.add(g);}
      // Avatar: friendly explorer with simple stylized proportions
      avatar=new THREE.Group();avatar.position.set(0,1.12,5);scene.add(avatar);
      const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.85,4,8),new THREE.MeshStandardMaterial({color:0x536dfe,roughness:.55}));body.position.y=.85;body.castShadow=true;avatar.add(body);
      const head=new THREE.Mesh(new THREE.SphereGeometry(.43,20,16),mat(0xffd1a4));head.position.y=1.72;head.castShadow=true;avatar.add(head);
      const hair=new THREE.Mesh(new THREE.SphereGeometry(.45,16,8,0,Math.PI*2,0,Math.PI*.55),mat(0x30233a));hair.position.y=1.9;avatar.add(hair);
      const eyeMat=new THREE.MeshBasicMaterial({color:0x111827});for(const x of [-.15,.15]){const e=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),eyeMat);e.position.set(x,1.76,-.39);avatar.add(e);}
      for(const x of [-.23,.23]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.52,3,6),mat(0x202b4c));leg.position.set(x,.12,0);avatar.add(leg);}
      function resize(){const el=document.getElementById('sv3d-canvas');if(!el||!renderer)return;const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix();}
      resize();window.addEventListener('resize',resize);
      const down=e=>{keys[e.key.toLowerCase()]=true;};const up=e=>{keys[e.key.toLowerCase()]=false;};window.addEventListener('keydown',down);window.addEventListener('keyup',up);
      let dragging=false,px=0,py=0;renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;px=e.clientX;py=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointerup',()=>dragging=false);renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return;yaw-=(e.clientX-px)*.004;pitch=Math.max(-.25,Math.min(.65,pitch+(e.clientY-py)*.003));px=e.clientX;py=e.clientY;});
      document.querySelectorAll('[data-move]').forEach(b=>{const dir=b.dataset.move;const set=v=>{if(dir==='forward')touchMove.z=v;if(dir==='back')touchMove.z=-v;if(dir==='left')touchMove.x=-v;if(dir==='right')touchMove.x=v;};b.addEventListener('pointerdown',e=>{e.preventDefault();set(1);b.setPointerCapture(e.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>set(0)));});
      document.getElementById('sv3d-jump').onclick=()=>{if(avatar.position.y<=1.13)jumpV=.19;};
      const clock=new THREE.Clock();active=true;status('Welcome, Explorer! Find the glowing portal ✨');
      function animate(){if(!active)return;frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)+touchMove.z;const side=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+touchMove.x;const len=Math.hypot(f,side)||1;const speed=8*dt;avatar.position.x+=((Math.sin(yaw)*f+Math.cos(yaw)*side)/len)*speed;avatar.position.z+=((Math.cos(yaw)*f-Math.sin(yaw)*side)/len)*speed;avatar.position.x=Math.max(-12,Math.min(12,avatar.position.x));avatar.position.z=Math.max(-12,Math.min(12,avatar.position.z));if(f||side)avatar.rotation.y=Math.atan2(side,f)+yaw;avatar.position.y+=jumpV;jumpV-=.012;if(avatar.position.y<1.12){avatar.position.y=1.12;jumpV=0;}portal.rotation.y+=dt*.25;portal.children[0].rotation.z+=dt*.7;const target=new THREE.Vector3(avatar.position.x+Math.sin(yaw)*8,avatar.position.y+5+pitch*4,avatar.position.z+Math.cos(yaw)*8);camera.position.lerp(target,.09);camera.lookAt(avatar.position.x,avatar.position.y+1,avatar.position.z);renderer.render(scene,camera);}
      animate();
      shell.__cleanup=()=>{cleanup();window.removeEventListener('resize',resize);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
    } catch(err){console.error('[Sammu 3D]',err);status('3D engine could not load. Check that Three.js is installed with npm install.');}
  }
  launch.addEventListener('click',start);
  document.getElementById('sv3d-exit').addEventListener('click',()=>{if(shell.__cleanup)shell.__cleanup();shell.classList.remove('open');launch.style.display='flex';});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&shell.classList.contains('open'))document.getElementById('sv3d-exit').click();});
})();