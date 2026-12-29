const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,dpr,zoom=1,camX=0,camY=0,selected='human',paused=false,speed=1,day=1,frame=0;
let resources={wood:240,stone:180,food:160,pop:12};
const buildings=[],humans=[],particles=[];
const rng=(s=>()=>{s=Math.imul(s^s>>>15,225307);s^=s>>>13;return((s=(s+2020025)>>>0)/4294967296)})(12345);
const size=13,tiles=[];
function noise(i,j){return rng();}
for(let i=-size;i<=size;i++)for(let j=-size;j<=size;j++){const d=Math.sqrt(i*i+j*j);if(d<12.2)tiles.push({i,j,h:Math.min(1,Math.max(0,(d-8)/4)),type:d>10.4?'sand':d>9.7?'grass':(noise(i,j)>.88?'grove':'grass')});}
function resize(){dpr=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();
function iso(i,j,h=0){return {x:W/2+(i-j)*35*zoom+camX,y:H*.51+(i+j)*18*zoom+camY-h*8*zoom}}
function poly(p,fill,stroke){ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);for(let k=1;k<p.length;k++)ctx.lineTo(p[k].x,p[k].y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function diamond(i,j,h=0,color='#78a85f'){const p=[iso(i,j,h),iso(i+1,j,h),iso(i+1,j+1,h),iso(i,j+1,h)];poly(p,color,'rgba(38,80,51,.15)');return p}
const seed=[{i:-2,j:-1,type:'house',level:1},{i:-3,j:0,type:'house',level:1},{i:0,j:-2,type:'house',level:1},{i:1,j:-2,type:'farm',level:1},{i:-4,j:-2,type:'farm',level:1},{i:-5,j:1,type:'forest',level:2},{i:3,j:0,type:'forest',level:2},{i:-1,j:3,type:'forest',level:2},{i:3,j:-4,type:'stone',level:1}];buildings.push(...seed);
for(let k=0;k<12;k++)humans.push({i:(rng()-.5)*5,j:(rng()-.5)*5,dx:rng()*4,dy:rng()*4,phase:rng()*6});
function drawRoad(i,j){const p=iso(i+.5,j+.5);ctx.fillStyle='#9d9277';ctx.beginPath();ctx.ellipse(p.x,p.y+2,18*zoom,9*zoom,.7,0,7);ctx.fill();}
function tree(i,j,scale=1){const p=iso(i+.5,j+.5);ctx.fillStyle='#66543c';ctx.fillRect(p.x-2*zoom,p.y-10*zoom,4*zoom,12*zoom);ctx.fillStyle='#315f43';ctx.beginPath();ctx.arc(p.x,p.y-18*zoom,10*scale*zoom,0,7);ctx.fill();ctx.fillStyle='#527e50';ctx.beginPath();ctx.arc(p.x-5*zoom,p.y-22*zoom,7*scale*zoom,0,7);ctx.fill()}
function house(i,j){const p=iso(i+.5,j+.5);ctx.fillStyle='#6f5a43';ctx.fillRect(p.x-11*zoom,p.y-17*zoom,22*zoom,17*zoom);ctx.fillStyle='#9e7449';ctx.fillRect(p.x-9*zoom,p.y-14*zoom,18*zoom,14*zoom);ctx.fillStyle='#493d31';ctx.fillRect(p.x-3*zoom,p.y-8*zoom,6*zoom,8*zoom);ctx.fillStyle='#c69a69';ctx.beginPath();ctx.moveTo(p.x-15*zoom,p.y-16*zoom);ctx.lineTo(p.x,p.y-29*zoom);ctx.lineTo(p.x+15*zoom,p.y-16*zoom);ctx.closePath();ctx.fill();ctx.strokeStyle='#7f6042';ctx.stroke()}
function farm(i,j){const p=iso(i+.5,j+.5);ctx.fillStyle='#b9a84f';ctx.beginPath();ctx.ellipse(p.x,p.y-2*zoom,17*zoom,8*zoom,0,0,7);ctx.fill();ctx.strokeStyle='#788d3e';ctx.lineWidth=2*zoom;for(let k=-12;k<=12;k+=6){ctx.beginPath();ctx.moveTo(p.x+k*zoom,p.y-7*zoom);ctx.lineTo(p.x+k*zoom,p.y+5*zoom);ctx.stroke()}}
function quarry(i,j){const p=iso(i+.5,j+.5);ctx.fillStyle='#71817e';ctx.beginPath();ctx.moveTo(p.x-14*zoom,p.y);ctx.lineTo(p.x-7*zoom,p.y-13*zoom);ctx.lineTo(p.x+7*zoom,p.y-10*zoom);ctx.lineTo(p.x+14*zoom,p.y);ctx.closePath();ctx.fill();ctx.fillStyle='#9aa49e';ctx.fillRect(p.x-3*zoom,p.y-7*zoom,7*zoom,5*zoom)}
function human(h){const p=iso(h.i,h.j);p.y-=5*zoom;ctx.fillStyle='#ddad7a';ctx.beginPath();ctx.arc(p.x,p.y-11*zoom,3*zoom,0,7);ctx.fill();ctx.fillStyle='#6f8da1';ctx.fillRect(p.x-3*zoom,p.y-8*zoom,6*zoom,8*zoom)}
let mouse={x:0,y:0,down:false,px:0,py:0,hover:null};
canvas.onpointerdown=e=>{mouse.down=true;mouse.px=e.clientX;mouse.py=e.clientY;if(!movePan(e)){place(e)}};
function movePan(e){return e.button===1||e.shiftKey}
canvas.onpointermove=e=>{if(mouse.down&&!movePan(e)&&mouse.px){const dx=e.clientX-mouse.px,dy=e.clientY-mouse.py;if(Math.abs(dx)+Math.abs(dy)>4){camX+=dx;camY+=dy;mouse.px=e.clientX;mouse.py=e.clientY}} mouse.x=e.clientX;mouse.y=e.clientY;mouse.hover=fromScreen(e.clientX,e.clientY)};
addEventListener('pointerup',()=>mouse.down=false);
canvas.onwheel=e=>{e.prevent.preventDefault();zoom=Math.max(.55,Math.min(1.8,zoom*(e.deltaY>0?.9:1.1)))};
function fromScreen(x,y){const sx=(x-W/2-camX)/(35*zoom),sy=(y-H*.51-camY)/(18*zoom);const i=Math.round((sx+sy)/2),j=Math.round((sy-sx)/2);return{i,j}}
function place(e){const t=fromScreen(e.clientX,e.clientY);if(Math.sqrt(t.i*t.i+t.j*t.j)>12)return;const exists=buildings.find(b=>b.i===t.i&&b.j===t.j);if(selected==='human'){humans.push({i:t.i,j:t.j,phase:rng()*6,dx:rng()*3,dy:rng()*3});toast('A new villager has arrived');return}if(exists)return toast('This tile is already occupied');const costs={house:40,farm:25,forest:15,stone:50,road:5};const cost=costs[selected];if(resources.wood<cost)return toast('Not enough wood');resources.wood-=cost;if(selected==='road'){buildings.push({i:t.i,j:t.j,type:'road'})}else buildings.push({i:t.i,j:t.j,type:selected,level:1});toast(selected==='house'?'House built':selected+' placed')}
function toast(s){const e=document.getElementById('toast');e.textContent=s;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1400)}
document.querySelectorAll('.tool').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tool').forEach(x=>x.classList.remove('active'));b.classList.add('active');selected=b.dataset.tool});
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-speed]').forEach(x=>x.classList.remove('active'));b.classList.add('active');speed=+b.dataset.speed});
document.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>{const p=b.dataset.power;if(p==='rain'){particles.push(...Array.from({length:50},()=>({x:rng()*W,y:rng()*H-100,v:4+rng()*5,rain:true})));toast('Rain falls across the realm')}else if(p==='blessing'){humans.forEach(h=>h.phase+=.5);toast('A golden blessing strengthens the people')}else{toast('The storm reshapes the island')}});
document.getElementById('pause').onclick=()=>{paused=!paused;document.getElementById('pause').textContent=paused?'▶':'Ⅱ'};
function update(){if(paused||speed===0)return;frame+=speed*.018;if(Math.floor(frame)>day-1&&frame>day){day=Math.floor(frame)+1;document.getElementById('day').textContent=day;resources.wood+=buildings.filter(b=>b.type==='forest').length*2;resources.food+=buildings.filter(b=>b.type==='farm').length*3;resources.stone+=buildings.filter(b=>b.type==='stone').length*2;resources.pop=12+buildings.filter(b=>b.type==='house').length*5;updateStats()}}
function updateStats(){document.getElementById('pop').textContent=resources.pop;document.getElementById('wood').textContent=Math.max(0,resources.wood);document.getElementById('stone').textContent=Math.max(0,resources.stone);document.getElementById('food').textContent=Math.max(0,resources.food)}
function render(){ctx.clearRect(0,0,W,H);const grd=ctx.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#86c4ad');grd.addColorStop(1,'#66a4a1');ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(224,244,225,.12)';for(let y=0;y<H;y+=4)ctx.fillRect(0,y,W,1);
  const water=[iso(-12,-12),iso(12,-12),iso(12,12),iso(-12,12)];poly(water,'#76aaa1',null);
  tiles.slice().sort((a,b)=>(a.i+a.j)-(b.i+b.j)).forEach(t=>{let c=t.type==='sand'?'#c9bc85':t.type==='grove'?'#88ad66':'#79a85f';diamond(t.i,t.j,t.h,c)});
  buildings.slice().sort((a,b)=>(a.i+a.j)-(b.i+b.j)).forEach(b=>{if(b.type==='house')house(b.i,b.j);else if(b.type==='farm')farm(b.i,b.j);else if(b.type==='forest')tree(b.i,b.j,1.1);else if(b.type==='stone')quarry(b.i,b.j);else drawRoad(b.i,b.j)});
  humans.forEach(h=>{if(!paused&&speed){h.phase+=.012*speed;h.i+=Math.sin(h.phase*.7)*.001*speed;h.j+=Math.cos(h.phase*.5)*.001*speed}human(h)});
  if(mouse.hover){const {i,j}=mouse.hover;diamond(i,j,0,'rgba(232,220,157,.28)')}
  particles.forEach(p=>{ctx.fillStyle='#d9ebec';ctx.fillRect(p.x,p.y,1,8);p.y+=p.v;if(p.y>H)p.y=-20});particles.splice(0,particles.length>150?50:0);
  update();requestAnimationFrame(render)}
render();