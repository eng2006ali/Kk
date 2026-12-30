// Load Three.js from more than one CDN so the experience still works when one host is blocked.
let THREE;
const THREE_SOURCES = [
  'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
  'https://unpkg.com/three@0.160.0/build/three.module.js',
  'https://esm.sh/three@0.160.0'
];
let threeLoadError = null;
for (const source of THREE_SOURCES) {
  try { THREE = await import(source); break; }
  catch (error) { threeLoadError = error; }
}
if (!THREE) {
  // Keep the page usable even when a CDN is blocked: the built-in 2D renderer is activated below.
  console.warn('Three.js unavailable; a compatible canvas renderer will be used.', threeLoadError);
}

const canvas=document.querySelector('#scene');
const statusEl=document.querySelector('#status');
const welcome=document.querySelector('#welcome');
const music=document.querySelector('#music');
const words=[
 'I love you','Te amo','Je t’aime','Ti amo','愛してる','사랑해','Я тебя люблю','أحبك',
 'Seni seviyorum','Eu te amo','Ich liebe dich','我爱你','Ik hou van jou','Kocham cię',
 'Te iubesc','Σ’ αγαπώ','Mahal kita','Nakupenda','Volim te','אני אוהב אותך','ฉันรักคุณ',
 'Aš tave myliu','Jeg elsker dig','Mo ni fe','Ngiyakuthanda','Mon amour','Forever yours',
 'Te quiero','আমি তোমাকে ভালোবাসি','Я люблю тебя','愛してるよ','My heart is yours'
];
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const phrase=i=>words[(i%words.length+words.length)%words.length];

let renderer,scene,camera,clock;
let fallbackMode=false,fallbackCanvas=null,fallbackCtx=null,fallbackStart=0;
let dust=null, dustSeed=[];
let petalGroups=[],leafGroups=[],stemGroup,particleSystem,halo,flowerRoot,bloomGroup;
let playing=false,muted=false,startTime=0,raf=0,coreGroup;
let pointer=null,pinchStart=null,zoom=1,panX=0,panY=0,sceneYaw=0;
let initialCameraZ=12.6, cameraZoom=1, audioDriven=false, particleBase=null, particleTargets=null, touchPoints=new Map(), lastPinch=0;

function makeWordCanvas(kind,index=0){
 const c=document.createElement('canvas');
 c.width=512;c.height=768;
 const g=c.getContext('2d');
 g.clearRect(0,0,c.width,c.height);
 if(kind==='petal'){
  const grad=g.createLinearGradient(0,0,512,768);
  grad.addColorStop(0,'rgba(90,0,16,.8)');grad.addColorStop(.25,'rgba(190,0,28,.48)');
  grad.addColorStop(.53,'rgba(255,45,70,.36)');grad.addColorStop(.8,'rgba(145,0,23,.55)');grad.addColorStop(1,'rgba(50,0,10,.8)');
  g.fillStyle=grad;g.fillRect(0,0,512,768);
  for(let r=0;r<34;r++){
   const v=(r+.5)/34,half=24+222*Math.sin(Math.PI*v*.91);
   const count=Math.max(2,Math.floor(half/29));
   for(let col=-count;col<=count;col++){
    const u=col/count,x=256+u*half,y=34+v*700;
    const light=48+Math.max(0,1-Math.abs(u))*30+Math.sin(r*.65+col)*3;
    g.save();g.translate(x,y);g.rotate(u*.055);
    g.font=`600 ${index%3===0?17:16}px Georgia,serif`;g.textAlign='center';g.textBaseline='middle';
    g.shadowColor='#ff5570';g.shadowBlur=7;g.fillStyle=`hsl(${index%2?354:2},100%,${light}%)`;
    g.fillText(phrase(index*41+r*19+col),0,0);g.restore();
   }
  }
  // Thin satin-like vein strokes are subtle, so lettering remains dominant.
  for(let k=-8;k<=8;k++){let u=k/9;g.beginPath();g.moveTo(256+u*15,45);g.bezierCurveTo(256+u*55,260,256+u*150,510,256+u*55,730);g.strokeStyle='rgba(255,190,195,.11)';g.lineWidth=1;g.stroke()}
 }else{
  const grad=g.createLinearGradient(0,0,512,768);grad.addColorStop(0,'rgba(8,40,7,.8)');grad.addColorStop(.5,'rgba(35,112,15,.5)');grad.addColorStop(1,'rgba(5,35,7,.8)');g.fillStyle=grad;g.fillRect(0,0,512,768);
  for(let r=0;r<35;r++)for(let col=-5;col<=5;col++){
   let u=col/5,v=(r+.5)/35,half=210*Math.sin(Math.PI*v);
   g.save();g.translate(256+u*half,30+v*700);g.rotate(u*.12);g.font='600 15px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=`hsl(${105+v*15},75%,${30+Math.abs(u)*18}%)`;g.shadowColor='#7cff3d';g.shadowBlur=4;g.fillText(phrase(500+index*31+r*11+col),0,0);g.restore();
  }
  g.beginPath();g.moveTo(256,20);g.quadraticCurveTo(300,390,256,748);g.strokeStyle='rgba(190,255,135,.5)';g.lineWidth=4;g.stroke();
 }
 return c;
}
function makePetalGeometry(width,height,cup=0.25){
 const verts=[],uv=[],indices=[];
 const nx=28,ny=42;
 for(let j=0;j<=ny;j++){
  const v=j/ny;
  const half=(.12+.88*Math.pow(Math.sin(Math.PI*v*.83),.72))*width*.5;
  for(let i=0;i<=nx;i++){
   const u=i/nx*2-1;
   const x=u*half;
   const y=v*height;
   const z=cup*(1-u*u)*Math.sin(Math.PI*v)+.10*Math.sin(v*Math.PI*1.2);
   verts.push(x,y,z);uv.push(i/nx,1-v);
  }
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const a=j*(nx+1)+i,b=a+nx+1;
  indices.push(a,b,a+1,b,b+1,a+1);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function makeLeafGeometry(width,length){
 const verts=[],uv=[],indices=[],nx=20,ny=36;
 for(let j=0;j<=ny;j++){
  const v=j/ny,half=width*Math.pow(Math.sin(Math.PI*v),.8)*.5;
  for(let i=0;i<=nx;i++){
   const u=i/nx*2-1,x=u*half,y=v*length,z=.10*Math.sin(v*Math.PI)+.08*(1-u*u);
   verts.push(x,y,z);uv.push(i/nx,1-v);
  }
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,b,b+1,a+1)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function textureFromCanvas(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function createFlower(){
 flowerRoot=new THREE.Group();scene.add(flowerRoot);
 const stemMat=new THREE.MeshStandardMaterial({color:0x3e8b20,roughness:.72,metalness:0});
 const stemGeo=new THREE.CylinderGeometry(.075,.12,4.6,24,1);
 stemGroup=new THREE.Group();stemGroup.position.y=.18;flowerRoot.add(stemGroup);
 const stem=new THREE.Mesh(stemGeo,stemMat);stem.position.y=2.3;stemGroup.add(stem);
 // Text ribbon texture on a slim transparent cylindrical overlay.
 const stemCanvas=document.createElement('canvas');stemCanvas.width=512;stemCanvas.height=1024;const sg=stemCanvas.getContext('2d');
 const stemGrad=sg.createLinearGradient(0,0,512,0);stemGrad.addColorStop(0,'#16440e');stemGrad.addColorStop(.5,'#7acb35');stemGrad.addColorStop(1,'#153e0d');sg.fillStyle=stemGrad;sg.fillRect(0,0,512,1024);
 for(let y=18;y<1024;y+=24){sg.font='600 19px Georgia';sg.fillStyle='rgba(190,255,130,.85)';sg.textAlign='center';sg.fillText(phrase(800+y),256,y)}
 const stemTexture=textureFromCanvas(stemCanvas);
 const stemSkin=new THREE.Mesh(new THREE.CylinderGeometry(.078,.123,4.62,32,1,true),new THREE.MeshStandardMaterial({map:stemTexture,transparent:true,roughness:.7,side:THREE.DoubleSide}));
 stemSkin.position.y=2.3;stemGroup.add(stemSkin);
 // Leaves rise from the lower stem and sweep outward.
 for(let i=0;i<2;i++){
  const group=new THREE.Group();group.position.set(0,.48+i*.16,0);group.rotation.z=i===0?-.48:.50;group.rotation.x=i===0?-.08:.08;flowerRoot.add(group);
  const geo=makeLeafGeometry(1.05,3.15);
  const tex=textureFromCanvas(makeWordCanvas('leaf',i));
  const mat=new THREE.MeshPhysicalMaterial({map:tex,color:0x9bd45b,roughness:.55,clearcoat:.28,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geo,mat);mesh.position.y=0;group.add(mesh);
  group.scale.setScalar(.001);leafGroups.push({group,target:1,delay:i*.55});
 }
 // Layered tulip cup. Each petal is a curved, physically lit mesh carrying word texture.
 const layers=[
  {count:6,radius:.28,width:1.16,height:2.42,tilt:.02,delay:0,open:.88},
  {count:6,radius:.17,width:1.08,height:2.30,tilt:.01,delay:.28,open:.62},
  {count:5,radius:.06,width:.94,height:2.12,tilt:0,delay:.56,open:.38}
 ];
 bloomGroup=new THREE.Group(); bloomGroup.position.set(0,4.78,0); flowerRoot.add(bloomGroup);
 let id=0;
 layers.forEach((layer,li)=>{
  for(let k=0;k<layer.count;k++){
   const group=new THREE.Group();
   const a=(k/layer.count)*Math.PI*2+(li===1 ? .30 : li===2 ? .08 : 0);
   group.position.set(Math.sin(a)*layer.radius,0,Math.cos(a)*layer.radius);
   group.rotation.y=a;
   const geo=makePetalGeometry(layer.width,layer.height,.30);
   const tex=textureFromCanvas(makeWordCanvas('petal',id));
   const mat=new THREE.MeshPhysicalMaterial({map:tex,color:li===0?0xffb0b9:0xff9aa8,roughness:.38,metalness:.02,clearcoat:.42,clearcoatRoughness:.25,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(geo,mat);mesh.position.y=0;group.add(mesh);
   // Fine edge piping follows the petal rim.
   const edgePts=[];for(let n=0;n<=40;n++){let v=n/40,half=(.12+.88*Math.pow(Math.sin(Math.PI*v*.83),.72))*layer.width*.5;edgePts.push(new THREE.Vector3(half,v*layer.height,.015))}
   const edgeGeo=new THREE.BufferGeometry().setFromPoints(edgePts);
   const edge=new THREE.Line(edgeGeo,new THREE.LineBasicMaterial({color:0xff8395,transparent:true,opacity:.34}));
   mesh.add(edge);
   group.userData={open:layer.open,target:1,delay:layer.delay+k*.075,baseTilt:layer.tilt,front:li===2,baseYaw:a,layer:li};
   group.rotation.x=0.02;group.scale.setScalar(.02);bloomGroup.add(group);petalGroups.push(group);id++;
  }
 });
 // Golden flower heart and delicate pollen filaments, revealed as the petals open.
 coreGroup=new THREE.Group();coreGroup.position.set(0,.72,0);coreGroup.scale.setScalar(.001);bloomGroup.add(coreGroup);
 const heartMat=new THREE.MeshPhysicalMaterial({color:0x8b3b12,roughness:.42,metalness:.08,clearcoat:.35});
 const heart=new THREE.Mesh(new THREE.SphereGeometry(.22,24,18),heartMat);heart.position.set(0,.13,0);heart.scale.set(.9,.7,.9);coreGroup.add(heart);
 const pollenMat=new THREE.MeshStandardMaterial({color:0xf6c85e,roughness:.48,emissive:0x4a2300,emissiveIntensity:.22});
 for(let n=0;n<6;n++){
  const a=n/6*Math.PI*2,h=.48+(.08*Math.sin(n*3));
  const filament=new THREE.Mesh(new THREE.CylinderGeometry(.018,.025,h,8),new THREE.MeshStandardMaterial({color:0xb66a25,roughness:.55}));
  filament.position.set(Math.cos(a)*.20,.30+h*.32,Math.sin(a)*.20);filament.rotation.z=Math.cos(a)*-.28;filament.rotation.x=Math.sin(a)*.28;coreGroup.add(filament);
  const pollen=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),pollenMat);
  pollen.position.set(Math.cos(a)*.27,.30+h*.62,Math.sin(a)*.27);coreGroup.add(pollen);
 }
 // Sepal collar under the bloom.
 const collar=new THREE.Mesh(new THREE.ConeGeometry(.42,.48,32),new THREE.MeshStandardMaterial({color:0x387c1c,roughness:.7}));
 collar.position.y=-.12;collar.rotation.x=Math.PI;bloomGroup.add(collar);
}
function createParticles(){
 const count=1900,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
 particleBase=new Float32Array(count*3);particleTargets=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const x=rand(-9,9),y=rand(-2,10),z=rand(-5,5);
  positions.set([x,y,z],i*3);particleBase.set([x,y,z],i*3);
  const angle=i*2.399963,rad=.22+Math.sqrt(i/count)*1.35;
  particleTargets.set([Math.cos(angle)*rad,4.9+rand(-.9,1.6),Math.sin(angle)*rad],i*3);
  const c=new THREE.Color().setHSL(rand(.95,1),rand(.5,.9),rand(.55,.8));colors.set([c.r,c.g,c.b],i*3);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
 const mat=new THREE.PointsMaterial({size:.022,vertexColors:true,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true});
 particleSystem=new THREE.Points(geo,mat);scene.add(particleSystem);
}
function createHalo(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
 const gr=g.createRadialGradient(128,128,2,128,128,126);gr.addColorStop(0,'rgba(255,35,55,.48)');gr.addColorStop(.25,'rgba(220,12,42,.22)');gr.addColorStop(1,'rgba(130,0,30,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);
 const tex=textureFromCanvas(c);const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 halo=new THREE.Mesh(new THREE.PlaneGeometry(7,7),mat);halo.position.set(0,5.2,-1.8);scene.add(halo);
}

function createDust(){
 const n=260, a=new Float32Array(n*3), c=new Float32Array(n*3);
 for(let i=0;i<n;i++){a[i*3]=rand(-7,7);a[i*3+1]=rand(-1,10);a[i*3+2]=rand(-4,3);c[i*3]=.9;c[i*3+1]=.45+Math.random()*.25;c[i*3+2]=.55+Math.random()*.2;dustSeed.push(rand(0,Math.PI*2));}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
 dust=new THREE.Points(g,new THREE.PointsMaterial({size:.018,vertexColors:true,transparent:true,opacity:.42,depthWrite:false}));scene.add(dust);
}

function init(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.setSize(innerWidth,innerHeight,false);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x030204);scene.fog=new THREE.FogExp2(0x080308,.025);
 camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.1,100);camera.position.set(0,3.5,initialCameraZ);camera.lookAt(0,3.3,0);
 scene.add(new THREE.AmbientLight(0x5d3340,1.25));
 const key=new THREE.DirectionalLight(0xffc2c8,3.0);key.position.set(-3,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
 const red=new THREE.PointLight(0xff173d,95,13,2);red.position.set(0,6.3,-2.4);scene.add(red);
 const rim=new THREE.PointLight(0xff5d70,42,9,2);rim.position.set(3,5,2);scene.add(rim);
 const green=new THREE.PointLight(0x65ff32,34,8,2);green.position.set(-2,2,-1);scene.add(green);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x070408,roughness:.9,metalness:.05}));floor.rotation.x=-Math.PI/2;floor.position.y=-.05;floor.receiveShadow=true;scene.add(floor);
 createFlower();createParticles();createHalo();createDust();clock=new THREE.Clock();
}
function update(t,dt){
 const stemProgress=ease((t-1.2)/6.1);
 stemGroup.scale.y=Math.max(.001,stemProgress);
 stemGroup.rotation.z=.009*Math.sin(t*.62)*stemProgress;
 // The bloom is physically attached to the growing stem, rather than floating at a fixed height.
 const bud=ease((t-3.0)/5.0);
 bloomGroup.position.y=.18+4.60*stemProgress;
 bloomGroup.scale.setScalar(Math.max(.001,bud));
 coreGroup.scale.setScalar(Math.max(.001,ease((t-15.2)/3.2)));
 leafGroups.forEach((o,i)=>{
  const p=ease((t-4.0-o.delay)/4.8);
  o.group.scale.setScalar(Math.max(.001,p));
  o.group.rotation.z=(i===0?-.48:.50)*(1+.025*Math.sin(t*.72+i));
  o.group.rotation.x=(i===0?-.08:.08)+.018*Math.sin(t*.58+i);
 });
 petalGroups.forEach((p,i)=>{
  const delay=p.userData.delay;
  const open=ease((t-(9.0+delay))/9.0)*p.userData.open;
  const settle=.018*Math.sin(t*.68+i*.71)*open;
  p.rotation.x=p.userData.baseTilt+open+settle;
  p.rotation.z=.018*Math.sin(t*.52+i*.8)*open;
  p.rotation.y=p.userData.baseYaw+.012*Math.sin(t*.38+i*1.4)*open;
  p.position.y=.012*Math.sin(t*.7+i)*open;
  p.scale.setScalar(Math.max(.001,ease((t-4.2-delay*.3)/4.0)));
 });
 const pos=particleSystem.geometry.attributes.position,gather=ease((t-.35)/7.8);
 for(let i=0;i<pos.count;i++){
  const k=i*3,bx=particleBase[k],by=particleBase[k+1],bz=particleBase[k+2],tx=particleTargets[k],ty=particleTargets[k+1],tz=particleTargets[k+2];
  const flutter=Math.sin(t*1.05+i*.37)*.032;
  pos.setXYZ(i,bx+(tx-bx)*gather+flutter*gather,by+(ty-by)*gather+Math.sin(t*.75+i*.21)*.04*gather,bz+(tz-bz)*gather);
 }
 pos.needsUpdate=true;particleSystem.material.opacity=t<8.5?.78:.12;
 halo.material.opacity=.48+.08*Math.sin(t*.9);
 if(dust){const d=dust.geometry.attributes.position;for(let i=0;i<d.count;i++){const k=i*3;d.array[k+1]+=.0012+Math.sin(t*.7+dustSeed[i])*.0005;if(d.array[k+1]>10)d.array[k+1]=-1;}d.needsUpdate=true;}
 const push=t>19&&t<27?ease((t-19)/8):t>=27?1-ease((t-27)/5):0;
 camera.position.z=(14.0-2.7*push)/cameraZoom;
 camera.position.y=4.05-.42*push+panY;
 camera.lookAt(panX,4.05+panY*.3,0);
 if(flowerRoot)flowerRoot.rotation.y=sceneYaw;
}
function render(){
 if(!playing)return;
 const elapsed=clock.getElapsedTime();
 const t=audioDriven && !music.paused && Number.isFinite(music.currentTime) ? music.currentTime : elapsed;
 update(t,clock.getDelta());
 renderer.render(scene,camera);
 if(t<4.5)statusEl.textContent='تتجمع الكلمات من الظلام...';
 else if(t<9)statusEl.textContent='ينمو الساق وتتكون الأوراق...';
 else if(t<19)statusEl.textContent='تتفتح البتلات تدريجياً...';
 else if(t<29)statusEl.textContent='اقترب لقراءة كلمات الحب...';
 else statusEl.textContent='الزهرة مكتملة';
 if(audioDriven&&music.ended){playing=false;return;}
 raf=requestAnimationFrame(render);
}
function start(){
 if(fallbackMode){startFallback();return;}
 if(!renderer || !scene || !camera){statusEl.textContent='المشهد لم يجهز بعد؛ تحقق من اتصال الإنترنت ثم أعد تحميل الصفحة.';return;}
 welcome.classList.add('hidden');
 cameraZoom=1;panX=0;panY=0;sceneYaw=0;
 cancelAnimationFrame(raf);
 playing=true;audioDriven=false;
 clock.stop();clock.start();
 // Start the visual timeline immediately; audio failure must never leave the button appearing broken.
 music.pause();
 try{music.currentTime=0;}catch(e){}
 music.muted=muted;
 const playPromise=music.play();
 if(playPromise&&typeof playPromise.then==='function'){
  playPromise.then(()=>{if(playing)audioDriven=true;}).catch(()=>{
   audioDriven=false;
   statusEl.textContent='العرض يعمل بدون موسيقى؛ تعذر تحميل ملف الصوت.';
  });
 }
 raf=requestAnimationFrame(render);
}
function initFallback(){
 fallbackMode=true;
 const old=document.querySelector('#scene');
 fallbackCanvas=document.createElement('canvas');fallbackCanvas.id='scene';fallbackCanvas.setAttribute('aria-label','زهرة من كلمات الحب');
 old.replaceWith(fallbackCanvas);canvasFallbackResize();
 fallbackCtx=fallbackCanvas.getContext('2d');
}
function canvasFallbackResize(){
 if(!fallbackCanvas)return;
 const dpr=Math.min(window.devicePixelRatio||1,1.5);
 fallbackCanvas.width=Math.round(innerWidth*dpr);fallbackCanvas.height=Math.round(innerHeight*dpr);
 fallbackCanvas.style.width='100%';fallbackCanvas.style.height='100%';
 if(fallbackCtx)fallbackCtx.setTransform(dpr,0,0,dpr,0,0);
}
function drawWordPetal(ctx,x,y,w,h,angle,open,idx){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(1,Math.max(.12,open));
 const path=()=>{ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-w*.68,-h*.25,-w*.62,-h*.88,0,-h);ctx.bezierCurveTo(w*.62,-h*.88,w*.68,-h*.25,0,0);ctx.closePath();};
 path();ctx.save();ctx.shadowColor='rgba(255,20,60,.45)';ctx.shadowBlur=22;
 const grad=ctx.createLinearGradient(-w*.5,-h, w*.5,0);grad.addColorStop(0,'#510015');grad.addColorStop(.28,'#b5082d');grad.addColorStop(.55,'#f13b59');grad.addColorStop(.82,'#a40028');grad.addColorStop(1,'#410012');ctx.fillStyle=grad;ctx.fill();ctx.restore();
 ctx.save();path();ctx.clip();
 for(let row=0;row<19;row++){
  const yy=-h+22+row* h/20;
  for(let col=-3;col<=3;col++){
   ctx.save();ctx.translate(col*w*.135+(row%2)*5,yy);ctx.rotate(col*.035);
   ctx.font=`600 ${Math.max(8,w*.075)}px Georgia,serif`;ctx.textAlign='center';ctx.fillStyle=`rgba(255,${150+((row+idx)%80)},${165+((col+3)*8)},.9)`;ctx.shadowColor='#ff5570';ctx.shadowBlur=5;
   ctx.fillText(words[(idx+row*7+col+words.length)%words.length],0,0);ctx.restore();
  }
 }
 ctx.restore();ctx.save();path();ctx.strokeStyle='rgba(255,190,205,.42)';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();ctx.restore();
}
function fallbackRender(){
 if(!playing)return;
 const t=audioDriven&&!music.paused&&Number.isFinite(music.currentTime)?music.currentTime:(performance.now()-fallbackStart)/1000;
 const ctx=fallbackCtx,w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,1.5);
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const bg=ctx.createRadialGradient(w*.5,h*.43,10,w*.5,h*.43,Math.max(w,h)*.7);bg.addColorStop(0,'#25030d');bg.addColorStop(.55,'#090309');bg.addColorStop(1,'#010102');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 for(let i=0;i<95;i++){const x=(i*97.31%w),y=(i*173.7+t*5)%h;ctx.fillStyle=`rgba(255,${90+i%90},150,${.12+(i%4)*.05})`;ctx.beginPath();ctx.arc(x,y,1+(i%3)*.35,0,Math.PI*2);ctx.fill();}
 const grow=ease((t-1.5)/7),open=ease((t-9)/11),cx=w*.5,base=h*.79,headY=base-grow*h*.32,scale=Math.min(w/430,h/760)*1.05;
 ctx.save();ctx.translate(cx,0);ctx.scale(scale,scale);
 // Stem and leaves grow from the same attachment point as the bloom.
 ctx.save();ctx.globalAlpha=grow;ctx.strokeStyle='#347d26';ctx.lineWidth=13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,base/scale);ctx.quadraticCurveTo(-5,base/scale-95,0,headY/scale+25);ctx.stroke();
 ctx.strokeStyle='#a4d96a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-2,base/scale);ctx.quadraticCurveTo(-7,base/scale-95,-1,headY/scale+25);ctx.stroke();
 for(let i=0;i<2;i++){ctx.save();ctx.translate(0,base/scale-80-i*18);ctx.rotate(i?-.55:.55);ctx.fillStyle='#286b22';ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(75,-75,155,-145);ctx.quadraticCurveTo(120,-28,0,0);ctx.fill();ctx.save();ctx.clip();ctx.fillStyle='rgba(190,255,140,.85)';ctx.font='10px Georgia';for(let y=-110;y<0;y+=16)ctx.fillText(words[(i*9+y+120)%words.length],18,y);ctx.restore();ctx.restore();}
 ctx.restore();
 const flowerY=headY/scale;
 // Inner petals remain upright, outer petals open gradually into a layered tulip cup.
 for(let layer=0;layer<3;layer++){
  const count=layer===0?5:layer===1?5:4;
  for(let i=0;i<count;i++){
   const a=(i/count)*Math.PI*2+(layer*.38),spread=layer===0?open*.75:layer===1?open*.48:open*.24;
   const x=Math.sin(a)*layer*8,y=flowerY+Math.cos(a)*layer*3;
   drawWordPetal(ctx,x,y,layer===0?82:layer===1?76:68,layer===0?175:layer===1?165:150,a+Math.sin(a)*spread,Math.max(.2,1-spread*.32),i+layer*7);
  }
 }
 ctx.restore();
 if(t<4.5)statusEl.textContent='تتجمع الكلمات من الظلام...';else if(t<9)statusEl.textContent='ينمو الساق وتتكون الأوراق...';else if(t<20)statusEl.textContent='تتفتح البتلات تدريجياً...';else statusEl.textContent='الزهرة مكتملة';
 if(audioDriven&&music.ended){playing=false;return;}fallbackRAF=requestAnimationFrame(fallbackRender);
}
let fallbackRAF=0;
function startFallback(){
 welcome.classList.add('hidden');cancelAnimationFrame(fallbackRAF);playing=true;audioDriven=false;fallbackStart=performance.now();
 music.pause();try{music.currentTime=0;}catch(e){}music.muted=muted;
 const p=music.play();if(p&&p.then)p.then(()=>{if(playing)audioDriven=true}).catch(()=>{statusEl.textContent='العرض يعمل بدون موسيقى؛ تعذر تحميل ملف الصوت.'});
 fallbackRAF=requestAnimationFrame(fallbackRender);
}

function resize(){
 if(fallbackMode){canvasFallbackResize();return;}
 if(!renderer)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.setSize(innerWidth,innerHeight,false);
 camera.aspect=innerWidth/innerHeight;camera.fov=innerHeight>innerWidth?38:34;camera.updateProjectionMatrix();
}
document.querySelector('#start').addEventListener('click',start);
document.querySelector('#replay').addEventListener('click',start);
document.querySelector('#sound').addEventListener('click',()=>{muted=!muted;music.muted=muted;document.querySelector('#sound').textContent=muted?'♫ كتم الصوت':'♫ الصوت'});
document.querySelector('#full').addEventListener('click',()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.()});
canvas.addEventListener('pointerdown',e=>{
 canvas.setPointerCapture?.(e.pointerId);touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touchPoints.size===1)pointer={x:e.clientX,y:e.clientY};
 if(touchPoints.size===2){const a=[...touchPoints.values()];lastPinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);pointer=null}
});
canvas.addEventListener('pointermove',e=>{
 if(!touchPoints.has(e.pointerId))return;
 const old=touchPoints.get(e.pointerId);touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touchPoints.size===2){
  const a=[...touchPoints.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);
  if(lastPinch>0)cameraZoom=clamp(cameraZoom*(d/lastPinch),.72,1.75);
  lastPinch=d;pointer=null;
 }else if(pointer){
  sceneYaw+= (e.clientX-old.x)*.006;panY=clamp(panY-(e.clientY-old.y)*.0022,-.38,.38);
  pointer={x:e.clientX,y:e.clientY};
 }
});
function releasePointer(e){touchPoints.delete(e.pointerId);if(touchPoints.size<2)lastPinch=0;pointer=touchPoints.size===1?[...touchPoints.values()][0]:null}
canvas.addEventListener('pointerup',releasePointer);canvas.addEventListener('pointercancel',releasePointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();cameraZoom=clamp(cameraZoom*(e.deltaY<0?1.07:.93),.72,1.75)},{passive:false});

// Initialize only after all UI controls have handlers, so a graphics error is reported instead of a dead button.
try {
  init();
  resize();
  addEventListener('resize', resize, {passive:true});
  renderer.render(scene,camera);
} catch (error) {
  console.error('Flower scene initialization failed:', error);
  statusEl.textContent = 'تم تفعيل وضع العرض المتوافق مع هاتفك.';
  initFallback();
  addEventListener('resize', resize, {passive:true});
}
