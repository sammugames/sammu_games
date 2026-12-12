/* SammuVerse: Neon Obby — standalone Three.js mini-game. Existing chat/socket handlers are untouched. */
(function(){
 if(window._sammuNeonObby)return;window._sammuNeonObby=true;
 const $=s=>document.querySelector(s);
 function mount(){
  const game=$('#game-screen');if(!game)return false;
  if(!$('#sv3d-launch')){
   const b=document.createElement('button');b.id='sv3d-launch';b.className='sv-max-launch';b.type='button';b.innerHTML='🕹️ PLAY NEON OBBY <span style="opacity:.7">· 3D AVATAR WORLD</span>';
   const right=$('#sv-dash-right');if(right)right.insertBefore(b,right.firstChild);else game.appendChild(b);
   b.addEventListener('click',openGame);
  }
  return true;
 }
 let overlay,renderer,scene,camera,player,raf,drawFrame,keys={},stick={x:0,y:0},jumpQueued=false,coins=0,coinMeshes=[],worldReady=false,cleanup=[];
 function openGame(){
  if(!overlay){overlay=document.createElement('section');overlay.id='sv3d-overlay';overlay.innerHTML='<canvas id="sv3d-canvas"></canvas><div class="sv3d-top"><div class="sv3d-pill">🦖 SAMMUVERSE · NEON OBBY <span id="sv3d-score">💎 0 / 12</span></div><button class="sv3d-close" id="sv3d-close">✕ EXIT</button></div><div class="sv3d-toast" id="sv3d-toast">Reach the portal and collect the crystals!</div><div class="sv3d-bottom"><div><div class="sv3d-stick" id="sv3d-stick" aria-label="Move avatar"></div><div class="sv3d-help">Drag the pad to move · Tap JUMP to leap · Collect all crystals and reach the portal.</div></div><button class="sv3d-jump" id="sv3d-jump">JUMP<br>⬆</button></div>';
   document.body.appendChild(overlay);$('#sv3d-close').onclick=closeGame;$('#sv3d-jump').onpointerdown=e=>{e.preventDefault();jumpQueued=true;};
   const pad=$('#sv3d-stick');let active=false;
   pad.onpointerdown=e=>{active=true;pad.setPointerCapture(e.pointerId);moveStick(e);};
   pad.onpointermove=e=>{if(active)moveStick(e);};pad.onpointerup=pad.onpointercancel=()=>{active=false;stick={x:0,y:0};};
   function moveStick(e){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36);const m=Math.max(1,Math.hypot(x,y));stick={x:Math.max(-1,Math.min(1,x/m)),y:Math.max(-1,Math.min(1,y/m))};}
   window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',onKeyUp);cleanup.push(()=>{window.removeEventListener('keydown',onKeyDown);window.removeEventListener('keyup',onKeyUp);});
  }
  overlay.classList.add('open');document.documentElement.style.overflow='hidden';
  if(!worldReady)boot3D();else if(drawFrame)raf=requestAnimationFrame(drawFrame);
 }
 function onKeyDown(e){keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space')jumpQueued=true;}
 function onKeyUp(e){keys[e.code]=false;}
 function closeGame(){if(overlay)overlay.classList.remove('open');document.documentElement.style.overflow='';if(raf)cancelAnimationFrame(raf);}
 async function boot3D(){
  const toast=$('#sv3d-toast');try{
   const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js');
   if(!overlay.classList.contains('open'))return;
   scene=new THREE.Scene();scene.background=new THREE.Color(0x071027);scene.fog=new THREE.Fog(0x071027,22,75);
   camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,150);
   renderer=new THREE.WebGLRenderer({canvas:$('#sv3d-canvas'),antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
   scene.add(new THREE.HemisphereLight(0x9bdcff,0x182044,2.1));
   const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.position.set(-8,18,10);sun.castShadow=true;scene.add(sun);
   const mat=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,roughness:.42,metalness:.22,emissive,emissiveIntensity:emissive?0.45:0});
   const floorMat=mat(0x17274c),edgeMat=mat(0x1b5d86,0x063b66),gold=mat(0xffd45b,0x8b5b00),portalMat=new THREE.MeshStandardMaterial({color:0x7c3aed,emissive:0x6d28d9,emissiveIntensity:1.4});
   function block(x,y,z,w,h,d,material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
   block(0,-.7,-19,18,1.2,58,floorMat);
   for(let i=0;i<9;i++){const z=-i*5;block((i%2?2.3:-2.3),-.05,z-2,3.1,.45,3.2,i%2?edgeMat:mat(0x273c70));}
   for(let i=0;i<22;i++){const x=(Math.sin(i*7.3)*10),z=-i*2.7;block(x,-.15,z,0.18,.35,0.18,edgeMat);}
   for(let i=0;i<12;i++){const x=(i%3-1)*2.2,z=-5-i*3.7;const c=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),gold);c.position.set(x,1.25,z);c.castShadow=true;scene.add(c);coinMeshes.push(c);}
   // Friendly low-poly avatar with visible face, backpack and colored limbs.
   player=new THREE.Group();const body= new THREE.Mesh(new THREE.CapsuleGeometry(.48,.78,4,8),mat(0x38bdf8,0x075985));body.position.y=1.1;body.castShadow=true;player.add(body);
   const head=new THREE.Mesh(new THREE.SphereGeometry(.43,16,12),mat(0xffd6b0));head.position.set(0,1.95,0);head.castShadow=true;player.add(head);
   const hair=new THREE.Mesh(new THREE.SphereGeometry(.44,12,8,0,Math.PI*2,0,Math.PI*.52),mat(0x172554));hair.position.set(0,2.04,0);player.add(hair);
   const eyeMat=mat(0x101827);[-.15,.15].forEach(x=>{const eye=new THREE.Mesh(new THREE.SphereGeometry(.045,8,8),eyeMat);eye.position.set(x,1.98,.39);player.add(eye);});
   const pack=block(0,0,0,.48,.6,.25,mat(0x8b5cf6));pack.position.set(0,1.08,-.48);player.add(pack);
   const limbs=[];[-.32,.32].forEach(x=>{const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.52,3,6),mat(0x25365f));leg.position.set(x,.35,0);player.add(leg);limbs.push(leg);});
   player.position.set(0,0,2);scene.add(player);
   const portal=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(1.35,.16,12,48),portalMat);ring.position.set(0,1.55,-48);portal.add(ring);const inner=new THREE.Mesh(new THREE.CircleGeometry(1.18,32),new THREE.MeshBasicMaterial({color:0x27105a,transparent:true,opacity:.65}));inner.position.set(0,1.55,-48);portal.add(inner);scene.add(portal);
   for(let i=0;i<35;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.045,6,6),new THREE.MeshBasicMaterial({color:0x9be7ff}));s.position.set((Math.random()-.5)*32,Math.random()*14-1,-Math.random()*65);scene.add(s);}
   let vy=0,onGround=true,finished=false,last=performance.now();
   function animate(now=performance.now()){
    if(!overlay.classList.contains('open'))return;raf=requestAnimationFrame(animate);
    const dt=Math.min(.04,(now-last)/1000);last=now;
    const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y;
    const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x;
    const len=Math.hypot(forward,side)||1,speed=7;
    if(!finished){player.position.x+=side/len*speed*dt;player.position.z-=forward/len*speed*dt;player.position.x=THREE.MathUtils.clamp(player.position.x,-6.2,6.2);player.position.z=THREE.MathUtils.clamp(player.position.z,-52,4);}
    if(jumpQueued&&onGround&&!finished){vy=8.2;onGround=false;}jumpQueued=false;vy-=19*dt;player.position.y+=vy*dt;if(player.position.y<=0){player.position.y=0;vy=0;onGround=true;}
    player.rotation.y=side>0?-.18:side<0?.18:0;
    limbs.forEach((l,i)=>{l.rotation.x=(Math.abs(forward)+Math.abs(side))>.1?Math.sin(now*.012+i*Math.PI)*.65:0;});
    coinMeshes.forEach((c)=>{c.rotation.y+=dt*1.8;c.rotation.x+=dt*.5;if(c.visible&&player.position.distanceTo(c.position)<1.15){c.visible=false;coins++;$('#sv3d-score').textContent='💎 '+coins+' / 12';}});
    if(player.position.z<-46&&!finished){finished=true;toast.textContent=coins===12?'🏆 PERFECT RUN! ALL 12 CRYSTALS!':'🎉 PORTAL REACHED! '+coins+'/12 CRYSTALS';toast.style.borderColor='#facc15';}
    portal.rotation.y+=dt*.7;
    const target=new THREE.Vector3(player.position.x*.55,player.position.y+2.6,player.position.z+6.5);camera.position.lerp(target,1-Math.pow(.001,dt));camera.lookAt(player.position.x,player.position.y+1.15,player.position.z-3.5);
    renderer.render(scene,camera);
   }
   drawFrame=animate;raf=requestAnimationFrame(animate);worldReady=true;toast.textContent='🏃 GO! Find the 12 glowing crystals.';
   addEventListener('resize',resize);
   cleanup.push(()=>removeEventListener('resize',resize));
   function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
  }catch(err){console.error('Neon Obby failed to load:',err);toast.textContent='3D engine could not load. Check your internet connection and retry.';}
 }
 function start(){if(mount())return;const t=setInterval(()=>{if(mount())clearInterval(t);},300);setTimeout(()=>clearInterval(t),30000);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
