/* SAMMU ART STUDIO X+ — layered, responsive drawing engine */
(() => {
 'use strict';
 const modal=document.getElementById('draw-modal');
 if(!modal || window.__sammuArtStudioXPlus) return;
 window.__sammuArtStudioXPlus=true;
 const W=2048,H=2048,MAX_LAYERS=12,MAX_HISTORY=12;
 const $=(tag,attrs={},parent)=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>{if(k==='text')n.textContent=v;else if(k==='class')n.className=v;else if(k==='style')Object.assign(n.style,v);else n.setAttribute(k,v)});if(parent)parent.append(n);return n};
 const old=document.getElementById('sv-art-workspace'); if(old)old.remove();
 const oldCanvas=document.getElementById('draw-canvas'); if(oldCanvas)oldCanvas.remove();
 const header=modal.querySelector('.sv-art-header');
 const workspace=$('section',{id:'sv-art-x-workspace'},modal);
 const top=$('div',{class:'svx-top'},workspace);
 const tools=$('div',{class:'svx-tools'},workspace);
 const main=$('div',{class:'svx-main'},workspace);
 const stage=$('div',{class:'svx-stage'},main);
 const canvas=$('canvas',{id:'draw-canvas',width:W,height:H,'aria-label':'Sammu Art Studio canvas'},stage);
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const side=$('aside',{class:'svx-side'},main);
 const layersBox=$('section',{class:'svx-card'},side);
 const layersHead=$('div',{class:'svx-card-head'},layersBox);$('strong',{text:'LAYERS'},layersHead);
 const layerActions=$('div',{class:'svx-actions'},layersBox);
 const layerList=$('div',{class:'svx-layer-list'},layersBox);
 const settings=$('section',{class:'svx-card'},side);$('strong',{text:'BRUSH & COLOUR'},settings);
 const settingsBody=$('div',{class:'svx-settings'},settings);
 const footer=$('div',{class:'svx-footer'},workspace);
 const status=$('span',{text:'Ready · 2048 × 2048'},footer);
 const toolsDef=[['brush','Brush'],['pencil','Pencil'],['marker','Marker'],['neon','Neon'],['airbrush','Airbrush'],['eraser','Eraser'],['line','Line'],['rect','Rectangle'],['ellipse','Ellipse'],['fill','Fill'],['eyedropper','Picker'],['text','Text']];
 let tool='brush',color='#172554',size=12,opacity=1,zoom=1,drawing=false,start=null,last=null,space=false,pan=null,activeId=1,nextId=2,history=[],redo=[],symmetry=false,grid=false;
 let layers=[makeLayer(1,'Background')];
 function makeLayer(id,name){const c=document.createElement('canvas');c.width=W;c.height=H;return{id,name,canvas:c,ctx:c.getContext('2d',{willReadFrequently:true}),visible:true,opacity:1};}
 function say(s){status.textContent=s;}
 function composite(){ctx.clearRect(0,0,W,H);for(const l of layers){if(!l.visible)continue;ctx.save();ctx.globalAlpha=l.opacity;ctx.drawImage(l.canvas,0,0);ctx.restore();}}
 function snapshot(){const l=active();if(!l)return;try{history.push({id:l.id,data:l.ctx.getImageData(0,0,W,H)});if(history.length>MAX_HISTORY)history.shift();redo=[];}catch(e){say('History memory limit reached.');}}
 function active(){return layers.find(l=>l.id===activeId)||layers[0];}
 function restore(stack,other){if(!stack.length)return;const l=active();other.push({id:l.id,data:l.ctx.getImageData(0,0,W,H)});const s=stack.pop();const target=layers.find(x=>x.id===s.id);if(target)target.ctx.putImageData(s.data,0,0);composite();renderLayers();}
 function undo(){restore(history,redo);say('Undo');}
 function redoAction(){restore(redo,history);say('Redo');}
 function button(parent,label,fn,cls=''){const b=$('button',{type:'button',text:label,class:cls},parent);b.addEventListener('click',fn);return b;}
 const toolButtons={};
 function syncTools(){Object.entries(toolButtons).forEach(([k,b])=>b.classList.toggle('active',k===tool));}
 toolsDef.forEach(([id,label])=>toolButtons[id]=button(tools,label,()=>{tool=id;syncTools();say(label+' selected');}));
 button(tools,'↶ Undo',undo);button(tools,'↷ Redo',redoAction);
 button(tools,'Mirror',()=>{symmetry=!symmetry;say('Mirror '+(symmetry?'on':'off'));});
 button(tools,'Grid',()=>{grid=!grid;stage.classList.toggle('svx-grid',grid);});
 const colorInput=$('input',{type:'color',value:color,title:'Brush colour'},settingsBody);
 colorInput.addEventListener('input',()=>color=colorInput.value);
 const sizeLabel=$('label',{text:'Brush size · 12 px'},settingsBody);
 const sizeInput=$('input',{type:'range',min:1,max:180,value:size},settingsBody);
 sizeInput.addEventListener('input',()=>{size=+sizeInput.value;sizeLabel.textContent='Brush size · '+size+' px';});
 const opacityLabel=$('label',{text:'Opacity · 100%'},settingsBody);
 const opacityInput=$('input',{type:'range',min:1,max:100,value:100},settingsBody);
 opacityInput.addEventListener('input',()=>{opacity=+opacityInput.value/100;opacityLabel.textContent='Opacity · '+opacityInput.value+'%';});
 const blendLabel=$('label',{text:'Layer opacity'},settingsBody);
 const layerOpacity=$('input',{type:'range',min:0,max:100,value:100},settingsBody);
 layerOpacity.addEventListener('input',()=>{const l=active();l.opacity=+layerOpacity.value/100;composite();});
 const swatches=['#111827','#ffffff','#ef4444','#f97316','#f59e0b','#facc15','#84cc16','#22c55e','#14b8a6','#06b6d4','#0ea5e9','#2563eb','#4f46e5','#7c3aed','#c026d3','#ec4899','#fb7185','#92400e','#000000'];
 const palette=$('div',{class:'svx-palette'},settingsBody);
 swatches.forEach(c=>{const b=$('button',{type:'button',title:c,style:{background:c}},palette);b.addEventListener('click',()=>{color=c;colorInput.value=c;});});
 button(layerActions,'＋ Add layer',addLayer);button(layerActions,'Duplicate',duplicateLayer);button(layerActions,'Delete',deleteLayer);
 function addLayer(){if(layers.length>=MAX_LAYERS){say('Maximum '+MAX_LAYERS+' layers');return;}const l=makeLayer(nextId++,'Layer '+nextId);layers.push(l);activeId=l.id;renderLayers();say('New layer added');}
 function duplicateLayer(){if(layers.length>=MAX_LAYERS)return say('Layer limit reached');const src=active(),l=makeLayer(nextId++,src.name+' copy');l.ctx.drawImage(src.canvas,0,0);layers.splice(layers.indexOf(src)+1,0,l);activeId=l.id;renderLayers();composite();}
 function deleteLayer(){if(layers.length===1)return say('Keep at least one layer');layers=layers.filter(l=>l.id!==activeId);activeId=layers[layers.length-1].id;renderLayers();composite();}
 function renderLayers(){layerList.replaceChildren();layers.slice().reverse().forEach(l=>{const row=$('div',{class:'svx-layer-row'+(l.id===activeId?' active':'')},layerList);const eye=button(row,l.visible?'◉':'○',()=>{l.visible=!l.visible;renderLayers();composite();},'svx-eye');const name=$('button',{type:'button',text:l.name,class:'svx-layer-name'},row);name.addEventListener('click',()=>{activeId=l.id;layerOpacity.value=Math.round(l.opacity*100);renderLayers();});const rename=button(row,'✎',()=>{const n=prompt('Layer name',l.name);if(n&&n.trim()){l.name=n.trim().slice(0,32);renderLayers();}},'svx-small');});}
 renderLayers();
 const exportBtn=button(top,'Export PNG',exportPNG);button(top,'Save project',saveProject);button(top,'Open project',openProject);button(top,'Import image',importImage);button(top,'Clear layer',clearLayer);button(top,'Zoom −',()=>setZoom(zoom-.15));button(top,'Zoom +',()=>setZoom(zoom+.15));button(top,'Fit',()=>setZoom(1));
 function setZoom(v){zoom=Math.max(.35,Math.min(3,v));canvas.style.transform='scale('+zoom+')';stage.style.setProperty('--svx-zoom',zoom);say('Zoom '+Math.round(zoom*100)+'%');}
 function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height,p:e.pressure>0?e.pressure:.5};}
 function draw(a,b){const l=active(),c=l.ctx;c.save();c.globalAlpha=opacity;c.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';c.strokeStyle=color;c.fillStyle=color;c.lineCap='round';c.lineJoin='round';let width=size*(tool==='pencil'?.48:tool==='marker'?1.8:tool==='neon'?1.3:1)*(b.p||.5);c.lineWidth=Math.max(.7,width);
 if(tool==='neon'){c.shadowColor=color;c.shadowBlur=size*2.1;}if(tool==='airbrush'){c.globalAlpha*=.13;c.shadowColor=color;c.shadowBlur=size*2.5;}
 if(tool==='pencil')c.globalAlpha*=.7;if(tool==='marker')c.globalAlpha*=.34;
 c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(a.x,a.y,b.x,b.y);c.lineTo(b.x,b.y);c.stroke();
 if(symmetry&&tool!=='eraser'){c.beginPath();c.moveTo(W-a.x,a.y);c.quadraticCurveTo(W-a.x,a.y,W-b.x,b.y);c.lineTo(W-b.x,b.y);c.stroke();}
 c.restore();composite();}
 function shapeDraw(a,b,preview){const l=active(),c=preview?ctx:l.ctx;c.save();c.globalAlpha=opacity;c.strokeStyle=color;c.lineWidth=size;c.lineCap='round';c.beginPath();if(tool==='line'){c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);}else if(tool==='rect'){c.rect(a.x,a.y,b.x-a.x,b.y-a.y);}else{c.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(b.x-a.x)/2,Math.abs(b.y-a.y)/2,0,0,Math.PI*2);}c.stroke();c.restore();}
 function floodFill(x,y){const l=active(),c=l.ctx;const img=c.getImageData(0,0,W,H),d=img.data,sx=Math.floor(x),sy=Math.floor(y),start=(sy*W+sx)*4,target=[d[start],d[start+1],d[start+2],d[start+3]],hex=color.slice(1),fill=[parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16),Math.round(opacity*255)];if(target.every((v,i)=>v===fill[i]))return;const stack=[[sx,sy]],seen=new Uint8Array(W*H);let count=0;while(stack.length&&count<1800000){const [px,py]=stack.pop();if(px<0||py<0||px>=W||py>=H)continue;const pos=py*W+px;if(seen[pos])continue;seen[pos]=1;const k=pos*4;if(Math.abs(d[k]-target[0])+Math.abs(d[k+1]-target[1])+Math.abs(d[k+2]-target[2])>30||Math.abs(d[k+3]-target[3])>20)continue;d[k]=fill[0];d[k+1]=fill[1];d[k+2]=fill[2];d[k+3]=fill[3];count++;stack.push([px+1,py],[px-1,py],[px,py+1],[px,py-1]);}c.putImageData(img,0,0);composite();say('Fill applied');}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&!space)return;e.preventDefault();if(space){pan={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};return;}canvas.setPointerCapture(e.pointerId);const p=point(e);if(tool==='eyedropper'){const d=active().ctx.getImageData(Math.max(0,Math.min(W-1,p.x|0)),Math.max(0,Math.min(H-1,p.y|0)),1,1).data;color='#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('');colorInput.value=color;return;}snapshot();if(tool==='fill'){floodFill(p.x,p.y);return;}if(tool==='text'){const t=prompt('Text to add');if(t){const c=active().ctx;c.save();c.fillStyle=color;c.globalAlpha=opacity;c.font='bold '+Math.max(12,size*5)+'px system-ui';c.fillText(t,p.x,p.y);c.restore();composite();}return;}drawing=true;start=last=p;if(['brush','pencil','marker','neon','airbrush','eraser'].includes(tool))draw(p,p);});
 canvas.addEventListener('pointermove',e=>{if(pan){stage.scrollLeft=pan.left-(e.clientX-pan.x);stage.scrollTop=pan.top-(e.clientY-pan.y);return;}if(!drawing)return;e.preventDefault();const p=point(e);if(['brush','pencil','marker','neon','airbrush','eraser'].includes(tool))draw(last,p);else{composite();shapeDraw(start,p,true);}last=p;});
 function end(e){if(pan){pan=null;return;}if(!drawing)return;if(['line','rect','ellipse'].includes(tool)){const l=active();shapeDraw(start,last,false);composite();}drawing=false;start=last=null;}
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 function clearLayer(){snapshot();active().ctx.clearRect(0,0,W,H);composite();say('Active layer cleared');}
 function exportPNG(){const out=document.createElement('canvas');out.width=W;out.height=H;const c=out.getContext('2d');layers.forEach(l=>{if(l.visible){c.globalAlpha=l.opacity;c.drawImage(l.canvas,0,0);}});c.globalAlpha=1;download(out.toDataURL('image/png'),'sammu-artwork.png');}
 function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click();}
 function saveProject(){const data={format:'sammu-art-studio-xplus',version:2,width:W,height:H,layers:layers.map(l=>({name:l.name,visible:l.visible,opacity:l.opacity,image:l.canvas.toDataURL('image/png')}))};const blob=new Blob([JSON.stringify(data)],{type:'application/json'});download(URL.createObjectURL(blob),'sammu-art-project.json');say('Layered project saved');}
 function openProject(){const input=$('input',{type:'file',accept:'.json,application/json'});input.onchange=()=>{const f=input.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{try{const p=JSON.parse(reader.result);if(p.format!=='sammu-art-studio-xplus'||!Array.isArray(p.layers)||p.layers.length>MAX_LAYERS)throw Error();Promise.all(p.layers.map(item=>new Promise((resolve,reject)=>{const l=makeLayer(nextId++,item.name||'Layer');l.visible=item.visible!==false;l.opacity=Number.isFinite(item.opacity)?item.opacity:1;const im=new Image();im.onload=()=>{l.ctx.drawImage(im,0,0,W,H);resolve(l)};im.onerror=reject;im.src=item.image;}))).then(ls=>{layers=ls;activeId=ls[ls.length-1].id;history=[];redo=[];renderLayers();composite();say('Layered project opened');}).catch(()=>say('Could not decode project layers'));}catch(e){say('Invalid Sammu project file');}};reader.readAsText(f);};input.click();}
 function importImage(){const input=$('input',{type:'file',accept:'image/*'});input.onchange=()=>{const f=input.files[0];if(!f)return;const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{snapshot();const s=Math.min(W/im.width,H/im.height);active().ctx.drawImage(im,(W-im.width*s)/2,(H-im.height*s)/2,im.width*s,im.height*s);URL.revokeObjectURL(url);composite();say('Image imported to active layer');};im.src=url;};input.click();}
 function close(){modal.style.display='none';modal.classList.remove('sv-art-open');document.documentElement.classList.remove('sv-art-studio-active');}
 window.SammuArtStudioOpen=window.openDrawPad=()=>{modal.style.display='flex';modal.classList.add('sv-art-open');document.documentElement.classList.add('sv-art-studio-active');composite();say('SAMMU ART STUDIO X+ · READY');};
 window.closeDrawPad=close;
 const closeBtn=header&&header.querySelector('button');if(closeBtn)closeBtn.onclick=close;
 window.addEventListener('keydown',e=>{if(!modal.classList.contains('sv-art-open'))return;if(e.code==='Space'){space=true;e.preventDefault();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redoAction();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveProject();}if(e.key==='['){size=Math.max(1,size-2);sizeInput.value=size;sizeLabel.textContent='Brush size · '+size+' px';}if(e.key===']'){size=Math.min(180,size+2);sizeInput.value=size;sizeLabel.textContent='Brush size · '+size+' px';}if(e.key==='Escape')close();});
 window.addEventListener('keyup',e=>{if(e.code==='Space')space=false;});
 syncTools();composite();
})();