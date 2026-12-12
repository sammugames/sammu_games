/* Sammu Art Studio X — high-resolution pointer/stylus drawing engine */
(function(){
 'use strict';
 const canvas=document.getElementById('draw-canvas'),modal=document.getElementById('draw-modal');
 if(!canvas||!modal||window._sammuArtStudioX)return;window._sammuArtStudioX=true;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const W=2048,H=2048,colors=['#111827','#374151','#9ca3af','#ffffff','#ef4444','#f97316','#f59e0b','#facc15','#84cc16','#22c55e','#0f766e','#06b6d4','#0ea5e9','#2563eb','#312e81','#7c3aed','#a855f7','#ec4899','#fb7185','#92400e','#000000'];
 canvas.width=W;canvas.height=H;ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
 let color='#111827',size=12,opacity=1,tool='pen',medium='digital',shape='free',symmetry=false,grid=false,drawing=false,start=null,last=null,base=null;
 let undo=[],redo=[],maxHistory=18;
 const modalHeader=modal.firstElementChild;
 const workspace=document.createElement('section');workspace.id='sv-art-workspace';
 const toolbar=document.createElement('div');toolbar.id='sv-art-toolbar';
 const options=document.createElement('div');options.id='sv-art-options';
 const palette=document.createElement('div');palette.id='sv-art-colors';
 const stage=document.createElement('div');stage.id='sv-art-stage';
 const gridLayer=document.createElement('div');gridLayer.id='sv-art-grid';
 canvas.parentNode.insertBefore(workspace,canvas);stage.append(canvas,gridLayer);workspace.append(toolbar,options,stage,palette);
 const status=document.createElement('div');status.id='sv-art-status';status.textContent='2048 × 2048 px · Stylus & touch ready';workspace.append(status);
 function button(parent,label,fn,active=false){const b=document.createElement('button');b.type='button';b.textContent=label;if(active)b.classList.add('active');b.addEventListener('click',fn);parent.append(b);return b;}
 const toolButtons={};
 [['pen','✒️ Pen'],['pencil','✏️ Pencil'],['marker','🖍️ Marker'],['neon','✨ Neon'],['eraser','🧽 Eraser'],['line','／ Line'],['rect','▱ Rectangle'],['ellipse','◯ Circle'],['text','T Text'],['eyedropper','💧 Pick'],['stamp','✨ Stamp']].forEach(([id,label])=>{toolButtons[id]=button(toolbar,label,()=>{tool=id;shape=['line','rect','ellipse'].includes(id)?id:'free';syncTools();});});
 button(toolbar,'↶ Undo',undoStep);button(toolbar,'↷ Redo',redoStep);button(toolbar,'↔ Mirror',()=>{symmetry=!symmetry;status.textContent='Mirror drawing '+(symmetry?'ON':'OFF');});button(toolbar,'▦ Grid',()=>{grid=!grid;gridLayer.style.display=grid?'block':'none';});
 const colorInput=document.createElement('input');colorInput.type='color';colorInput.value=color;colorInput.title='Custom colour';colorInput.addEventListener('input',()=>{color=colorInput.value;syncColors();});const colorLabel=document.createElement('label');colorLabel.textContent='Colour';colorLabel.append(colorInput);options.append(colorLabel);
 function slider(label,min,max,value,step,cb){const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.value=value;i.step=step;i.addEventListener('input',()=>cb(+i.value));l.append(i);options.append(l);return i;}
 const mediumSelect=document.createElement('select');mediumSelect.id='sv-art-medium';mediumSelect.title='Paint medium';
 [['digital','Digital ink'],['watercolor','Watercolour'],['acrylic','Acrylic paint'],['oil','Oil paint'],['gouache','Gouache'],['pastel','Soft pastel'],['chalk','Chalk'],['charcoal','Charcoal'],['graphite','Graphite'],['colored-pencil','Colored pencil'],['crayon','Crayon'],['marker','Alcohol marker'],['airbrush','Airbrush'],['spray','Spray paint'],['calligraphy','Calligraphy ink'],['pixel','Pixel brush']].forEach(([v,l])=>{const o=document.createElement('option');o.value=v;o.textContent=l;mediumSelect.append(o);});
 mediumSelect.addEventListener('change',()=>{medium=mediumSelect.value;status.textContent='Medium: '+mediumSelect.options[mediumSelect.selectedIndex].text;});const mediumLabel=document.createElement('label');mediumLabel.textContent='Medium';mediumLabel.append(mediumSelect);options.append(mediumLabel);
 const sizeSlider=slider('Size',1,180,size,1,v=>{size=v;});
 slider('Opacity',5,100,100,1,v=>{opacity=v/100;});
 const bg=document.createElement('input');bg.type='color';bg.value='#ffffff';const bgLabel=document.createElement('label');bgLabel.textContent='Paper';bgLabel.append(bg);options.append(bgLabel);
 bg.addEventListener('input',()=>{pushUndo();const old=ctx.globalCompositeOperation;ctx.globalCompositeOperation='destination-over';ctx.fillStyle=bg.value;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation=old;});
 const spectrum=Array.from({length:72},(_,i)=>'hsl('+Math.round(i*5)+',82%,52%)');
 const extended=['#fffaf0','#f5f5f4','#d6d3d1','#a8a29e','#78716c','#44403c','#1c1917','#7f1d1d','#b45309','#ca8a04','#4d7c0f','#166534','#115e59','#155e75','#1e40af','#3730a3','#6b21a8','#9d174d','#fda4af','#fecdd3','#fcd34d','#bef264','#86efac','#67e8f9','#93c5fd','#c4b5fd','#f0abfc'];
 const allColors=[...colors,...extended,...spectrum];
 allColors.forEach(c=>{const b=document.createElement('button');b.type='button';b.style.background=c;b.title=c;b.addEventListener('click',()=>{color=c;if(/^#[0-9a-f]{6}$/i.test(c))colorInput.value=c;syncColors();});palette.append(b);});
 button(options,'↕ Symmetry',()=>{symmetry=!symmetry;});
 button(options,'＋ Import image',importImage);
 button(options,'Aa Add text',addText);button(options,'🌈 Gradient paper',gradientPaper);button(options,'✨ Sticker',stampAtCenter);
 button(options,'⬇ Export PNG',savePNG);
 button(options,'📤 Send to chat',sendChat);
 button(options,'🧹 Clear',clearAll);
 button(options,'－ Zoom',()=>setZoom(zoom-.1));button(options,'＋ Zoom',()=>setZoom(zoom+.1));button(options,'Fit canvas',()=>setZoom(1));
 button(options,'↔ Flip canvas',()=>transformCanvas('flip'));button(options,'⤾ Rotate 90°',()=>transformCanvas('rotate'));
 button(options,'💾 Save project',saveProject);button(options,'📂 Open project',openProject);
 let zoom=1;
 function setZoom(v){zoom=Math.max(.5,Math.min(2.5,v));canvas.style.zoom=String(zoom);status.textContent='Canvas zoom '+Math.round(zoom*100)+'% · Artwork remains 2048 × 2048';}
 function transformCanvas(mode){
  pushUndo();const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;const t=tmp.getContext('2d');
  if(mode==='flip'){t.translate(W,0);t.scale(-1,1);t.drawImage(canvas,0,0);}
  else{t.translate(W/2,H/2);t.rotate(Math.PI/2);t.drawImage(canvas,-W/2,-H/2,W,H);}
  ctx.clearRect(0,0,W,H);ctx.drawImage(tmp,0,0);status.textContent=mode==='flip'?'Canvas flipped horizontally':'Canvas rotated 90°';
 }
 function saveProject(){
  const project={format:'sammu-art-project',version:1,width:W,height:H,background:bg.value,artwork:canvas.toDataURL('image/png')};
  const blob=new Blob([JSON.stringify(project)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='sammu-art-project-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function openProject(){
  const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
  input.onchange=()=>{const file=input.files&&input.files[0];if(!file)return;const reader=new FileReader();
   reader.onload=()=>{try{const p=JSON.parse(reader.result);if(p.format!=='sammu-art-project'||typeof p.artwork!=='string')throw new Error('Invalid project');const im=new Image();
    im.onload=()=>{pushUndo();ctx.clearRect(0,0,W,H);ctx.drawImage(im,0,0,W,H);if(/^#[0-9a-f]{6}$/i.test(p.background||''))bg.value=p.background;status.textContent='Project opened · '+(p.width||W)+' × '+(p.height||H);};
    im.onerror=()=>status.textContent='Could not open artwork image.';im.src=p.artwork;
   }catch(e){status.textContent='Invalid Sammu project file.';}};
   reader.readAsText(file);
  };input.click();
 }
 function syncTools(){Object.entries(toolButtons).forEach(([k,b])=>b.classList.toggle('active',k===tool));}
 function syncColors(){[...palette.children].forEach(b=>b.style.outline=b.title===color?'2px solid #fff':'none');}
 function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height,pressure:e.pressure>0?e.pressure:0.5};}
 function pushUndo(){try{undo.push(canvas.toDataURL('image/png'));if(undo.length>maxHistory)undo.shift();redo=[];}catch(e){status.textContent='History unavailable for this artwork size.';}}
 function restore(data){const im=new Image();im.onload=()=>{ctx.clearRect(0,0,W,H);ctx.drawImage(im,0,0,W,H);};im.src=data;}
 function restorePixels(data){ctx.putImageData(data,0,0);}
 function undoStep(){if(!undo.length)return;redo.push(canvas.toDataURL('image/png'));restore(undo.pop());}
 function redoStep(){if(!redo.length)return;undo.push(canvas.toDataURL('image/png'));restore(redo.pop());}
 function drawSegment(a,b){const pressure=b.pressure||.5;ctx.save();ctx.globalAlpha=opacity*(tool==='pencil'?.62:tool==='marker'?.28:1);ctx.strokeStyle=tool==='eraser'?'#ffffff':color;ctx.fillStyle=color;ctx.lineCap='round';ctx.lineJoin='round';
  const widths={watercolor:1.9,acrylic:1.15,oil:1.55,gouache:1.25,pastel:2.2,chalk:1.8,charcoal:1.35,graphite:.62,'colored-pencil':.7,crayon:1.35,marker:2.2,airbrush:3,spray:2.8,calligraphy:1.1,pixel:1,digital:1};
  ctx.lineWidth=(tool==='pencil'?Math.max(1,size*.55*pressure):tool==='marker'?size*2.2:tool==='neon'?size*1.4:size*pressure)*(widths[medium]||1);
  if(medium==='watercolor'){ctx.globalAlpha*=.19;ctx.shadowColor=color;ctx.shadowBlur=size*1.2;}
  if(medium==='oil'||medium==='acrylic'){ctx.shadowColor=color;ctx.shadowBlur=medium==='oil'?size*.22:size*.08;}
  if(medium==='pastel'||medium==='chalk'||medium==='charcoal'||medium==='crayon'){ctx.globalAlpha*=medium==='charcoal'?.48:medium==='pastel'?.38:medium==='chalk'?.52:.72;ctx.shadowColor=color;ctx.shadowBlur=size*.55;}
  if(medium==='airbrush'||medium==='spray'){ctx.globalAlpha*=medium==='airbrush'?.10:.22;ctx.shadowColor=color;ctx.shadowBlur=size*(medium==='airbrush'?2.8:1.4);}
  if(medium==='colored-pencil'||medium==='graphite'){ctx.globalAlpha*=.72;}
  if(medium==='calligraphy'){ctx.lineCap='square';ctx.lineWidth*=1.35;}
  if(medium==='pixel'){ctx.lineCap='butt';ctx.lineJoin='miter';ctx.lineWidth=Math.max(4,Math.round(size/4)*4);}
  if(tool==='neon'){ctx.shadowColor=color;ctx.shadowBlur=size*2.4;}
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(a.x,a.y,b.x,b.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  if(symmetry){ctx.beginPath();ctx.moveTo(W-a.x,a.y);ctx.quadraticCurveTo(W-a.x,a.y,W-b.x,b.y);ctx.lineTo(W-b.x,b.y);ctx.stroke();}
  if(medium==='watercolor'||medium==='airbrush'||medium==='spray'){ctx.globalAlpha=opacity*(medium==='watercolor'?.055:.045);ctx.fillStyle=color;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(b.x,b.y,size*(.45+i*.24),0,Math.PI*2);ctx.fill();}}
  ctx.restore();}
 function drawShape(a,b){ctx.save();ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.lineWidth=size;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();if(shape==='line'){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}else if(shape==='rect'){ctx.rect(a.x,a.y,b.x-a.x,b.y-a.y);}else{ctx.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(b.x-a.x)/2,Math.abs(b.y-a.y)/2,0,0,Math.PI*2);}ctx.stroke();ctx.restore();}
 function onDown(e){if(!modal.classList.contains('sv-art-open')&&getComputedStyle(modal).display==='none')return;if(e.button!==undefined&&e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();canvas.setPointerCapture?.(e.pointerId);const p=point(e);
  if(tool==='eyedropper'){const d=ctx.getImageData(Math.floor(p.x),Math.floor(p.y),1,1).data;color='#'+[d[0],d[1],d[2]].map(x=>x.toString(16).padStart(2,'0')).join('');colorInput.value=color;syncColors();tool='pen';syncTools();return;}
  pushUndo();if(tool==='text'||tool==='stamp'){const t=prompt(tool==='stamp'?'Enter an emoji or symbol to stamp:':'Enter your text:');if(t){ctx.save();ctx.globalAlpha=opacity;ctx.fillStyle=color;ctx.font=(tool==='stamp'?'':'bold ')+(size*5)+'px system-ui';ctx.fillText(t,p.x,p.y);ctx.restore();}return;}
  drawing=true;start=p;last=p;base=shape!=='free'?ctx.getImageData(0,0,W,H):null;if(shape==='free')drawSegment(p,{...p,pressure:p.pressure});}
 function onMove(e){if(!drawing)return;e.preventDefault();e.stopImmediatePropagation();const p=point(e);if(shape==='free')drawSegment(last,p);else{restorePixels(base);drawShape(start,p);}last=p;}
 function onUp(e){if(!drawing)return;e.preventDefault();e.stopImmediatePropagation();if(shape!=='free'&&last)drawShape(start,last);drawing=false;start=last=base=null;}
 canvas.addEventListener('pointerdown',onDown,true);canvas.addEventListener('pointermove',onMove,true);canvas.addEventListener('pointerup',onUp,true);canvas.addEventListener('pointercancel',onUp,true);
 function importImage(){const input=document.createElement('input');input.type='file';input.accept='image/*';input.onchange=()=>{const file=input.files&&input.files[0];if(!file)return;const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{pushUndo();const scale=Math.min(W/im.width,H/im.height);ctx.drawImage(im,(W-im.width*scale)/2,(H-im.height*scale)/2,im.width*scale,im.height*scale);URL.revokeObjectURL(url);};im.src=url;};input.click();}
 function addText(){const t=prompt('Text to add:');if(!t)return;const x=prompt('Font size (e.g. 64):','96');pushUndo();ctx.save();ctx.fillStyle=color;ctx.globalAlpha=opacity;ctx.font='bold '+Math.max(12,Math.min(300,Number(x)||96))+'px system-ui';ctx.fillText(t,160,260);ctx.restore();}
 function gradientPaper(){const second=prompt('Second gradient colour (hex, e.g. #a5b4fc):','#a5b4fc');if(!second||!/^#[0-9a-f]{6}$/i.test(second))return;pushUndo();const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,bg.value);g.addColorStop(1,second);ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}
 function stampAtCenter(){const t=prompt('Sticker emoji or symbol:','⭐');if(!t)return;pushUndo();ctx.save();ctx.font='240px system-ui';ctx.textAlign='center';ctx.fillText(t,W/2,H/2);ctx.restore();}
 function savePNG(){const a=document.createElement('a');a.download='sammu-art-'+Date.now()+'.png';a.href=canvas.toDataURL('image/png');a.click();}
 function sendChat(){if(typeof window.sendDrawingToChat==='function'){window.sendDrawingToChat();return;}const data=canvas.toDataURL('image/jpeg',.82);if(typeof socket!=='undefined'&&socket.emit){socket.emit('chatImage',{image:data,caption:'🎨 Artwork by '+(window.myUsername||'Sammu artist'),username:window.myUsername||'Artist',avatar:window.myAvatar||''});close();}else status.textContent='Chat is not connected yet.';}
 function clearAll(){if(!confirm('Clear the whole artwork?'))return;pushUndo();ctx.fillStyle=bg.value;ctx.fillRect(0,0,W,H);}
 function close(){modal.style.display='none';modal.classList.remove('sv-art-open');}
 window.SammuArtStudioOpen=function(){modal.style.display='flex';modal.classList.add('sv-art-open');document.documentElement.classList.add('sv-art-studio-active');status.textContent='SAMMU ART STUDIO ULTRA · READY';};
 window.openDrawPad=window.SammuArtStudioOpen;
 const oldClose=window.closeDrawPad;window.closeDrawPad=function(){close();};
 window.addEventListener('keydown',e=>{if(!modal.classList.contains('sv-art-open'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undoStep();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redoStep();}if(e.key==='Escape')close();});

 // ULTRA workspace: professional controls, presets, quick actions and keyboard workflow.
 const proPanel=document.createElement('aside');proPanel.id='sv-art-pro-panel';
 const proTitle=document.createElement('div');proTitle.className='sv-art-panel-title';proTitle.textContent='STUDIO CONTROL DECK';proPanel.append(proTitle);
 function section(name){const s=document.createElement('section');s.className='sv-art-panel-section';const h=document.createElement('h3');h.textContent=name;s.append(h);proPanel.append(s);return s;}
 const presetSection=section('BRUSH PRESETS');
 [['Fine liner',3,'digital'],['Soft wash',22,'watercolor'],['Bold acrylic',18,'acrylic'],['Oil impasto',24,'oil'],['Pastel cloud',30,'pastel'],['Pixel art',12,'pixel'],['Neon glow',16,'digital']].forEach(([n,sz,m])=>{const b=button(presetSection,n,()=>{size=sz;sizeSlider.value=sz;medium=m;mediumSelect.value=m;tool=m==='pixel'?'pencil':'pen';syncTools();status.textContent=n+' preset loaded';});b.classList.add('sv-art-preset');});
 const actionSection=section('CANVAS & EXPORT');
 button(actionSection,'New white canvas',()=>{if(confirm('Start a fresh white canvas?')){pushUndo();ctx.globalCompositeOperation='source-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);bg.value='#ffffff';}});
 function paperRGB(){return [parseInt(bg.value.slice(1,3),16),parseInt(bg.value.slice(3,5),16),parseInt(bg.value.slice(5,7),16)];}
 function artworkBounds(){const d=ctx.getImageData(0,0,W,H).data,p=paperRGB();let minX=W,minY=H,maxX=-1,maxY=-1;for(let y=0;y<H;y++){for(let x=0;x<W;x++){const i=(y*W+x)*4;if(d[i+3]>8&&(Math.abs(d[i]-p[0])+Math.abs(d[i+1]-p[1])+Math.abs(d[i+2]-p[2])>24)){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}}return maxX<0?null:{x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};}
 function downloadCanvas(source,name){const a=document.createElement('a');a.download=name+'-'+Date.now()+'.png';a.href=source.toDataURL('image/png');a.click();}
 button(actionSection,'Export transparent PNG',()=>{const t=document.createElement('canvas');t.width=W;t.height=H;const q=t.getContext('2d');q.drawImage(canvas,0,0);const im=q.getImageData(0,0,W,H),d=im.data,p=paperRGB();for(let i=0;i<d.length;i+=4){if(Math.abs(d[i]-p[0])+Math.abs(d[i+1]-p[1])+Math.abs(d[i+2]-p[2])<=24)d[i+3]=0;}q.putImageData(im,0,0);downloadCanvas(t,'sammu-transparent');});
 button(actionSection,'Duplicate artwork',()=>{const b=artworkBounds();if(!b){status.textContent='Nothing to duplicate yet';return;}pushUndo();const t=document.createElement('canvas');t.width=W;t.height=H;t.getContext('2d').drawImage(canvas,0,0);ctx.drawImage(t,b.x,b.y,b.w,b.h,b.x+40,b.y+40,b.w,b.h);status.textContent='Artwork duplicated';});
 button(actionSection,'Center artwork',()=>{const b=artworkBounds();if(!b){status.textContent='Nothing to center yet';return;}pushUndo();const t=document.createElement('canvas');t.width=W;t.height=H;t.getContext('2d').drawImage(canvas,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle=bg.value;ctx.fillRect(0,0,W,H);ctx.drawImage(t,b.x,b.y,b.w,b.h,Math.round((W-b.w)/2),Math.round((H-b.h)/2),b.w,b.h);status.textContent='Artwork centered on canvas';});
 const harmony=section('COLOUR HARMONY');
 const harmonyModes=[['Complementary',[0,180]],['Triadic',[0,120,240]],['Analogous',[0,25,335]],['Split contrast',[0,150,210]]];
 function hueHex(h,s,l){h=((h%360)+360)%360;s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>Math.round(255*(l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1))))).toString(16).padStart(2,'0');return '#'+f(0)+f(8)+f(4);}
 harmonyModes.forEach(([name,angles])=>button(harmony,name,()=>{const baseHue=Math.round(Math.random()*360);angles.forEach(a=>{const c=hueHex(baseHue+a,78,54);const sw=document.createElement('button');sw.type='button';sw.title=c;sw.style.background=c;sw.setAttribute('aria-label','Select '+c);sw.addEventListener('click',()=>{color=c;colorInput.value=c;syncColors();status.textContent='Active colour '+c;});palette.prepend(sw);});status.textContent=name+' palette added';}));
 const info=section('WORKSPACE INFO');const dimensions=document.createElement('p');dimensions.textContent='2048 × 2048 px · 300 DPI-ready canvas';info.append(dimensions);
 const shortcut=document.createElement('p');shortcut.textContent='Shortcuts: Ctrl/Cmd + Z undo · Ctrl/Cmd + Y redo · [ ] brush size · X swap eraser/pen';info.append(shortcut);
 workspace.append(proPanel);
 // Quick colour history and active colour indicator.
 const activeColor=document.createElement('div');activeColor.id='sv-art-active-color';activeColor.innerHTML='<span>ACTIVE COLOUR</span>';const activeDot=document.createElement('i');activeDot.style.background=color;activeColor.append(activeDot);options.prepend(activeColor);
 const originalSyncColors=syncColors;syncColors=function(){originalSyncColors();activeDot.style.background=color;};
 window.addEventListener('keydown',e=>{if(!modal.classList.contains('sv-art-open'))return;const key=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&key==='s'){e.preventDefault();saveProject();}else if(key==='['){size=Math.max(1,size-2);sizeSlider.value=size;}else if(key===']'){size=Math.min(180,size+2);sizeSlider.value=size;}else if(key==='x'){tool=tool==='eraser'?'pen':'eraser';shape='free';syncTools();}});
 syncTools();syncColors();
})();
