
const TEXT=[
"إلى حبيبتي بالعالم الماضي و العام الجديد و كل الاعوام القادمة اتمنى يكون هذا العام شاهد على نجاحج وعلى ضحكتج وعلى ايام نعيشها سوة عسى يضل هذا الدفئ بيننا، مع أن الايام الي جمعتنا احسها قليلة و مشوارنا هسه يلا بدأ اول خطواته بس والله احس هاي البداية جانت احلى شي صار الي و عوضتني عن هواي شغلات و جودج بحياتي انطى للايام طعم ثاني و صرتي انت الشخص الي اتمنى اول شخص ابدي وياه كل سنة جديدة ، صح صارت هواي شغلات و سوء فهم بيننا و خلافات و احس إن ما عشنا كل المواسم و الذكريات سوة بس احساسي يكول إن الايام الجاية احلى بهواي و نبني علاقة كلها مودة و راحة بال و ضحك و ببداية هاي السنة اتمنى من الله تعالى يبعد عنج و عني كل شي سلبي و يضرج او يضر علاقتنا عسى هاي السنة تكون بداية خير و توفيق عليج و علينا و تكون سنة ٢٠٢٦ سنة للنسيان و نبدي بداية جديدة بالسنة الجديدة و بداية عمر طويل نعيشه سوة بنفس الحب و الصفاء",
"و احب اكلج كل عام وانت بخير يارب متشوفين شر",
"وكل عام واحنا سوة و اتمنى كل عام نتقرب لبعض اكثر من الي قبله و سنة سعيدة عليج",
"احبج هواي بطتي 💞🫂"];
const $=id=>document.getElementById(id),body=$('body'),letter=$('letter'),c=$('c'),x=c.getContext('2d');
let words=[];
TEXT.forEach(t=>{const p=document.createElement('p');t.split(' ').forEach(w=>{const s=document.createElement('span');s.textContent=w;p.append(s,' ');words.push(s)});body.append(p)});
let W,H,cx,base,match;
function size(){const r=devicePixelRatio||1;W=innerWidth;H=innerHeight;c.width=W*r;c.height=H*r;x.setTransform(r,0,0,r,0,0);cx=W/2;base=H-36;if(!match||!lit)match={x:W*.78,y:H*.45}}
let lit=0,out=0,light=0,melt=0,i=0,next=0,last=0,drag=false,userScroll=0;
const hearts=[],smoke=[];
addEventListener('resize',size);size();
function move(e){if(drag&&!lit&&document.getElementById('why').classList.contains('off')){match={x:e.clientX,y:e.clientY};bits.push({x:match.x,y:match.y-10,vx:(Math.random()-.5)*.06,vy:-.03,a:.7,hue:30})}}
addEventListener('pointerdown',e=>{drag=true;move(e)});addEventListener('pointermove',move);addEventListener('pointerup',()=>drag=false);
body.addEventListener('pointerdown',()=>userScroll=performance.now()+4000);
$('seal').onclick=()=>{body.scrollTo({top:0,behavior:'smooth'});userScroll=performance.now()+8000};
function glow(px,py,r,a){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(255,140,40,${a})`);g.addColorStop(1,'rgba(255,90,20,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
function flame(px,py,s,t){const f=Math.sin(t/90)*1.5+Math.sin(t/47),h=s*(1+Math.sin(t/130)*.06);glow(px,py-h/2,s*2,.4);
 const g=x.createLinearGradient(0,py,0,py-h);g.addColorStop(0,'#2a7bff');g.addColorStop(.25,'#ff9a1f');g.addColorStop(.6,'#ffe9a8');g.addColorStop(1,'#fff');
 x.fillStyle=g;x.beginPath();x.moveTo(px,py);x.bezierCurveTo(px-s*.34,py-s*.05,px-s*.2,py-h*.5,px+f,py-h);x.bezierCurveTo(px+s*.2,py-h*.5,px+s*.34,py-s*.05,px,py);x.fill()}
const stars=Array.from({length:90},()=>({x:Math.random(),y:Math.random()*.8,p:Math.random()*7})),bits=[];
const song=new Audio('song.mp3');song.loop=true;
let started=false;
function play(){if(!started)song.play().then(()=>started=true).catch(()=>{})}
['pointerdown','pointerup','touchend','click'].forEach(n=>addEventListener(n,play));
document.addEventListener('visibilitychange',()=>{if(document.hidden)song.pause();else if(started)song.play()});
function burst(px,py,n,heart){const hue=heart?345:Math.random()*360;for(let k=0;k<n;k++){const a=k/n*6.283;let vx,vy;
 if(heart){vx=Math.pow(Math.sin(a),3)*.16;vy=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.01}
 else{const v=.05+Math.random()*.14;vx=Math.cos(a)*v;vy=Math.sin(a)*v}
 bits.push({x:px,y:py,vx,vy,a:1,hue:hue+Math.random()*30})}}
let fw=0;
let dots=[],shoot=null;
function formWords(){const o=document.createElement('canvas');o.width=W;o.height=200;const q=o.getContext('2d');q.direction='rtl';q.textAlign='center';q.textBaseline='middle';
 q.font=`700 ${Math.min(120,W*.3)}px "Aref Ruqaa",Amiri,serif`;q.fillText('أحبج',W/2,100);const d=q.getImageData(0,0,o.width,200).data;
 for(let j=0;j<200;j+=4)for(let k=0;k<o.width;k+=4)if(d[(j*o.width+k)*4+3]>128)dots.push({x:Math.random()*W,y:Math.random()*H,tx:k,ty:H*.3+j-100})}
function fx(t,dt){
 if(lit&&!shoot&&Math.random()<.006)shoot={x:W*(.3+Math.random()*.7),y:Math.random()*H*.3,a:1};
 if(shoot){shoot.x-=dt*.35;shoot.y+=dt*.18;shoot.a-=dt*.0012;x.strokeStyle=`rgba(255,235,200,${Math.max(shoot.a,0)})`;x.lineWidth=2;x.beginPath();x.moveTo(shoot.x,shoot.y);x.lineTo(shoot.x+60,shoot.y-31);x.stroke();if(shoot.a<=0)shoot=null}
 if(out&&t-out>7000){if(!dots.length){formWords();letter.classList.remove('on');$('again').style.display='block'}
  x.fillStyle='#ff8fab';dots.forEach(q=>{q.x+=(q.tx-q.x)*.03;q.y+=(q.ty-q.y)*.03;x.fillRect(q.x+Math.sin(t/300+q.ty)*1.2,q.y,3,3)})}x.globalCompositeOperation='lighter';
 bits.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=dt*.000035;b.a-=dt*.00045;if(b.a>0){x.strokeStyle=`hsla(${b.hue},100%,68%,${b.a})`;x.lineWidth=2.5;x.beginPath();x.moveTo(b.x,b.y);x.lineTo(b.x-b.vx*40,b.y-b.vy*40);x.stroke()}});
 while(bits.length&&bits[0].a<=0)bits.shift();x.globalCompositeOperation='source-over';
 if(out&&t-out>2500){$('end').style.opacity=1;if(t>fw){fw=t+800;burst(W*(.15+Math.random()*.7),H*(.12+Math.random()*.6),56,Math.random()<.45)}}}
function loop(t){const dt=Math.min(t-last,50);last=t;
 const ch=H*.2-H*.17*melt,w=Math.min(104,W*.27),top=base-ch,wick=top-14;
 light+=((lit?(out?.25:1):.08)-light)*dt/1200;
 x.fillStyle='#000';x.fillRect(0,0,W,H);
 x.globalAlpha=light;
 let g=x.createRadialGradient(cx,top,20,cx,top,H*.8);g.addColorStop(0,'#5a1c14');g.addColorStop(1,'#140405');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.fillStyle='#1c0807';x.fillRect(0,base,W,H-base);x.fillStyle='#4a1d14';x.fillRect(0,base,W,2);
 stars.forEach(q=>{x.globalAlpha=light*(.35+.35*Math.sin(t/600+q.p));x.fillStyle='#ffe9c4';x.fillRect(q.x*W,q.y*H,2,2)});
 x.globalAlpha=Math.max(light,.2);
 x.fillStyle='#b8731f';x.beginPath();x.ellipse(cx,base+4,w*.8,11,0,0,7);x.fill();
 g=x.createLinearGradient(cx-w/2,0,cx+w/2,0);g.addColorStop(0,'#5c2f05');g.addColorStop(.5,'#d98a1e');g.addColorStop(1,'#5c2f05');
 x.fillStyle=g;x.fillRect(cx-w/2,top,w,ch);x.fillStyle='#e8a33a';x.beginPath();x.ellipse(cx,top,w/2,9,0,0,7);x.fill();
 x.strokeStyle=x.fillStyle='#f2b552';x.lineWidth=4;x.lineCap='round';
 if(lit)for(let k=0;k<9;k++){const dx=cx-w/2+6+k*(w-12)/8,l=Math.min(ch-6,(12+(k*37%50))*Math.min(1,melt*4));if(l>0){x.beginPath();x.moveTo(dx,top+4);x.lineTo(dx,top+l);x.stroke();x.beginPath();x.arc(dx,top+l,3.5,0,7);x.fill()}}
 x.strokeStyle='#221008';x.lineWidth=3;x.beginPath();x.moveTo(cx,top);x.lineTo(cx+2,wick);x.stroke();
 x.globalAlpha=1;
 if(lit&&!out){x.globalCompositeOperation='lighter';glow(cx,wick-20,H*.3,.12+Math.sin(t/110)*.02);x.globalCompositeOperation='source-over';flame(cx+1,wick+4,H*.075,t);
  if(Math.random()<.08)bits.push({x:cx,y:wick-30,vx:(Math.random()-.5)*.03,vy:-.07,a:.8,hue:35})}
 if(!lit){flame(match.x,match.y,34,t);x.strokeStyle='#6b4423';x.beginPath();x.moveTo(match.x,match.y);x.lineTo(match.x-4,match.y+22);x.stroke();
  if(Math.hypot(match.x-cx,match.y-wick)<34){lit=t;$('hint').style.opacity=0;burst(cx,wick,90,true);setTimeout(()=>letter.classList.add('on'),900);next=t+2800}}
 if(lit&&!out){
  if(Math.random()<.04)hearts.push({x:Math.random()*W,y:base,s:8+Math.random()*10,a:1});
  if(i<words.length&&t>next){const s=words[i];s.classList.add('v');setTimeout(()=>s.classList.add('d'),900);
   next=t+(/[،]$/.test(s.textContent)?650:300);i++;
   if(t>userScroll){const d=s.getBoundingClientRect().bottom-body.getBoundingClientRect().bottom;if(d>-20)body.scrollBy({top:d+30,behavior:'smooth'})}}
  melt+=((i/words.length)*.95-melt)*dt/900;
  if(i>=words.length&&t>next+6000)out=t}
 if(out&&t-out<5000&&Math.random()<.5)smoke.push({x:cx,y:wick,r:4,a:.3});
 smoke.forEach(p=>{p.y-=dt*.05;p.x+=Math.sin(p.y/30)*.8;p.r+=dt*.012;p.a-=dt*.00008;if(p.a>0){x.fillStyle=`rgba(210,200,200,${p.a*.35})`;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}});
 x.fillStyle='#e0566a';x.font='14px serif';hearts.forEach(h=>{h.y-=dt*.035;h.a-=dt*.00012;if(h.a>0){x.globalAlpha=h.a*.7;x.font=h.s+'px serif';x.fillText('♥',h.x+Math.sin(h.y/40)*8,h.y)}});x.globalAlpha=1;
 while(hearts.length&&hearts[0].a<=0)hearts.shift();while(smoke.length&&smoke[0].a<=0)smoke.shift();
 fx(t,dt);
 requestAnimationFrame(loop)}
requestAnimationFrame(t=>{last=t;loop(t)});

const env=document.getElementById('env');
env.addEventListener('click',()=>env.classList.add('open'));
addEventListener('pointerdown',e=>{if(lit&&!e.target.closest('#letter,button,#env,#why'))burst(e.clientX,e.clientY,28,true)});

const start=new Date(2023,6,1),n=v=>v.toLocaleString('ar-IQ');
function count(){const s=Math.floor((Date.now()-start)/1000);$('count').textContent=`${n(Math.floor(s/86400))} يوم و ${n(Math.floor(s/3600)%24)} ساعة و ${n(Math.floor(s/60)%60)} دقيقة و ${n(s%60)} ثانية`}
count();setInterval(count,1000);
document.querySelectorAll('#hs button').forEach(b=>b.onclick=()=>{b.classList.add('seen');$('reason').textContent=b.dataset.r});
$('go').onclick=()=>$('why').classList.add('off');
