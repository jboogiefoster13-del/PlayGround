(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),shell=document.querySelector('.game-shell');
const ui={start:document.getElementById('start-button'),center:document.getElementById('center-message'),score:document.getElementById('score'),health:document.getElementById('health-fill'),healthText:document.getElementById('health-text'),energy:document.getElementById('energy-fill'),energyText:document.getElementById('energy-text'),form:document.getElementById('form-tag'),wave:document.getElementById('wave-label'),objective:document.getElementById('objective-text'),moves:document.getElementById('move-list'),toast:document.getElementById('toast'),flash:document.getElementById('form-flash'),pause:document.getElementById('pause-overlay')};
const forms=['Base','Gear 2','Gear 3','Boundman','Snakeman','Tankman','Gear 5'], names={Base:'BASE','Gear 2':'GEAR II','Gear 3':'GEAR III',Boundman:'BOUNDMAN',Snakeman:'SNAKEMAN',Tankman:'TANKMAN','Gear 5':'GEAR V'}, colors={Base:'#ed6040','Gear 2':'#ff7854','Gear 3':'#d99a61',Boundman:'#e86653',Snakeman:'#70c8b3',Tankman:'#d2a679','Gear 5':'#e7d77e'};
const moves={Base:[['Gomu Gomu Pistol',20],['Gomu Gomu Whip',24],['Gomu Gomu Bazooka',35],['Gomu Gomu Gatling',40],['Gomu Gomu Rocket',30],['Gomu Gomu Balloon',15],['Gomu Gomu Stamp',32],['Gomu Gomu Ono',45]],'Gear 2':[['Jet Pistol',30],['Jet Whip',34],['Jet Bazooka',45],['Jet Gatling',55],['Jet Rocket',40],['Jet Spear',42],['Jet Bullet',38],['Red Hawk',65]],'Gear 3':[['Giant Pistol',55],['Giant Axe',65],['Giant Bazooka',70],['Elephant Gun',80],['Elephant Gatling',90],['Grizzly Magnum',95],['Thor Elephant Gun',110],['Gigant Stamp',85]],Boundman:[['Kong Gun',75],['Double Kong Gun',100],['Leo Bazooka',110],['Culverin',85],['King Kong Gun',150],['Rhino Schneider',90],['Kong Organ',120],['Over Kong Gun',160]],Snakeman:[['Jet Culverin',70],['Black Mamba',105],['King Cobra',115],['Python',75],['Hydra',125],['Jet Whip',80],['Dragon Cobra',130],['Black Mamba Finale',150]],Tankman:[['Screw Pistol',70],['Screw Rifle',85],['Cannonball',95],['Tankman Counter',100],['Full Tank Impact',140],['Iron Body',0],['Heavy Bounce',110],['Tankman Burst',125]],'Gear 5':[['Dawn Whip',90],['Dawn Rocket',100],['Dawn Gatling',120],['Dawn Bazooka',130],['Giant Luffy',160],['Lightning Throw',140],['Molecule Fist',150],['Bajrang Gun',250]]};
const state={running:false,paused:false,over:false,form:'Base',p:{x:0,z:0,y:0,vx:0,vz:0,vy:0,hp:100,energy:100,face:0,inv:0,attack:0,dodge:0},enemies:[],effects:[],particles:[],score:0,wave:1,kills:0,goal:3,cd:0,toast:0,flash:0,keys:{},touch:{},time:0,last:0,shake:0};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}window.addEventListener('resize',resize);resize();
function project(x,y,z){const p=state.p,dx=x-p.x,dy=y-8.7,dz=z-(p.z+13.5),depth=dy*-.48+dz*-.877,sx=dx,sy=dy*.877-dz*.48,scale=Math.min(W,H)*.92/Math.max(3,depth);return{x:W*.5+sx*scale,y:H*.47+sy*scale,scale,depth}}
function polygon(v,fill,stroke,width=1){ctx.beginPath();v.forEach((a,i)=>{const p=project(...a);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(a,b,color,width=1){const p=project(...a),q=project(...b);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function oval(x,z,rx,rz,color,stroke=null){const a=project(x-rx,.025,z),b=project(x+rx,.025,z),c=project(x,.025,z-rz),d=project(x,.025,z+rz);ctx.beginPath();ctx.ellipse((a.x+b.x)/2,(c.y+d.y)/2,Math.max(1,Math.abs(b.x-a.x)/2),Math.max(1,Math.abs(d.y-c.y)/2),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.2;ctx.stroke()}}
function background(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1d3335');g.addColorStop(.38,'#56726c');g.addColorStop(.57,'#c38d68');g.addColorStop(1,'#182729');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);const sun=ctx.createRadialGradient(W*.73,H*.29,4,W*.73,H*.29,Math.min(W,H)*.3);sun.addColorStop(0,'rgba(249,194,128,.36)');sun.addColorStop(1,'transparent');ctx.fillStyle=sun;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(20,43,43,.42)';ctx.beginPath();ctx.moveTo(0,H*.48);for(let x=0;x<=W;x+=40)ctx.lineTo(x,H*.37+Math.sin(x*.009+1)*H*.03+Math.sin(x*.021)*H*.012);ctx.lineTo(W,H*.55);ctx.lineTo(0,H*.55);ctx.fill()}
function arena(){polygon([[-15,-.28,-17],[15,-.28,-17],[15,-.28,17],[-15,-.28,17]],'#263b3b','#b38462',3);polygon([[-15,0,-17],[15,0,-17],[15,0,17],[-15,0,17]],'#b77c58','#d4a47b',2);polygon([[-14.35,.02,-16.35],[14.35,.02,-16.35],[14.35,.02,16.35],[-14.35,.02,16.35]],'#ce9970','#e1b58a');for(let x=-14;x<=14;x+=2)line([x,.035,-16],[x,.035,16],'rgba(91,67,52,.2)');for(let z=-16;z<=16;z+=2)line([-14,.036,z],[14,.036,z],'rgba(91,67,52,.2)');oval(0,0,3.8,2.4,'rgba(120,79,56,.12)','rgba(255,230,189,.25)');oval(0,0,2.5,1.55,'rgba(0,0,0,0)','rgba(255,230,189,.18)');for(const [x,z,r] of [[-8,-7,.45],[7,-9,.35],[-9,8,.35],[9,6,.5],[-5,12,.25],[6,11,.3]])oval(x,z,r,r*.75,'#8e624b');for(let i=0;i<9;i++){const x=(i-4)*5.5+(i%2),z=-18;line([x,0,z],[x+.3,3+(i%3)*.3,z],'rgba(24,43,39,.7)',2);for(let j=0;j<5;j++){const a=j*Math.PI*.4;line([x+.3,2.2,z],[x+.3+Math.cos(a)*1.2,2.8+Math.sin(a)*.5,z],'rgba(24,43,39,.68)',3)}}}
function fighter(o,player=false){const p=project(o.x,o.y||0,o.z),s=p.scale,sc=player?1:o.size||1,h=(player?1.62:1.55)*sc*s,w=.42*sc*s,bob=player&&Math.hypot(o.vx,o.vz)>.2?Math.sin(state.time*12)*s*.035:0;if(player&&o.inv>0&&Math.floor(state.time*18)%2===0)ctx.globalAlpha=.48;oval(o.x,o.z,player?.62:.52,player?.36:.3,'rgba(15,26,25,.35)');const base=project(o.x,0,o.z),color=player?colors[state.form]:o.tint||'#60756e',sway=player&&Math.hypot(o.vx,o.vz)>.2?Math.sin(state.time*12)*w*.22:0;ctx.lineCap='round';ctx.lineWidth=Math.max(2,w*.29);ctx.strokeStyle=player?'#243234':'#293938';ctx.beginPath();ctx.moveTo(base.x-w*.24,base.y-h*.27+bob);ctx.lineTo(base.x-w*.28+sway,base.y+bob);ctx.moveTo(base.x+w*.24,base.y-h*.27+bob);ctx.lineTo(base.x+w*.27-sway,base.y+bob);ctx.stroke();ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(p.x-w*.47,p.y-h*.69+bob);ctx.quadraticCurveTo(p.x,p.y-h*.83+bob,p.x+w*.47,p.y-h*.68+bob);ctx.lineTo(p.x+w*.37,p.y-h*.27+bob);ctx.quadraticCurveTo(p.x,p.y-h*.18+bob,p.x-w*.38,p.y-h*.27+bob);ctx.closePath();ctx.fill();ctx.fillStyle=player?'#253335':'#293b39';ctx.fillRect(p.x-w*.13,p.y-h*.78+bob,w*.28,h*.47);const reach=player&&o.attack>0?Math.sin((1-o.attack/.42)*Math.PI)*s*.75:0;ctx.strokeStyle=player?'#f0c58f':'#b98965';ctx.lineWidth=Math.max(2,w*.23);ctx.beginPath();ctx.moveTo(p.x+w*.36,p.y-h*.66+bob);ctx.lineTo(p.x+w*.52+reach,p.y-h*.35+bob);ctx.moveTo(p.x-w*.36,p.y-h*.66+bob);ctx.lineTo(p.x-w*.49,p.y-h*.38+bob);ctx.stroke();ctx.fillStyle=player?'#efc697':'#b88d70';ctx.beginPath();ctx.arc(p.x,p.y-h*.83+bob,w*.26,0,Math.PI*2);ctx.fill();ctx.fillStyle=player?'#e7d6a5':'#342c29';ctx.beginPath();ctx.ellipse(p.x,p.y-h*.91+bob,w*.48,w*.15,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(p.x-w*.38,p.y-h*.91+bob,w*.76,w*.075);ctx.fillStyle=player?'#a94d39':'#d39b69';ctx.fillRect(p.x-w*.24,p.y-h*.79+bob,w*.48,w*.045);ctx.fillStyle=player?'#eee1c1':'#d39b69';ctx.fillRect(p.x-w*.34,p.y-h*.39+bob,w*.68,w*.075);if(!player){const bw=Math.max(18,w*1.35);ctx.fillStyle='rgba(15,22,22,.75)';ctx.fillRect(p.x-bw/2,p.y-h*1.08,bw,3);ctx.fillStyle='#ee6a4c';ctx.fillRect(p.x-bw/2,p.y-h*1.08,bw*clamp(o.hp/o.maxHp,0,1),3)}ctx.globalAlpha=1}

function spawnWave(){
  state.enemies=[];
  for(let i=0;i<state.goal;i++){
    const angle=(i/state.goal)*Math.PI*2+rand(-.4,.4);
    const r=rand(7,10);
    const elite=state.wave>2&&i===0;
    const maxHp=(elite?150:75)+state.wave*18;
    state.enemies.push({x:Math.cos(angle)*r,z:Math.sin(angle)*r,y:0,vx:0,vz:0,hp:maxHp,maxHp,tint:elite?'#7a513f':(i%2?'#5e6d68':'#60756e'),size:elite?1.15:.82+rand(0,.12),cool:rand(.5,2),hit:0,face:0});
  }
  state.kills=0;
  ui.objective.textContent=`DEFEAT ${state.goal} ENEMY${state.goal===1?'':'IES'} TO ADVANCE`;
}

function updateMovePanel(){
  ui.moves.innerHTML=moves[state.form].slice(0,8).map((m,i)=>`<div class="move-item ${i<4?'ready':''}"><kbd>${i<4?['Q','E','R','F'][i]:'-'}</kbd><div><strong>${m[0]}</strong><span>HKN ${m[1]}</span></div></div>`).join('');
  ui.form.textContent=names[state.form];
  document.querySelectorAll('[data-form]').forEach(b=>b.classList.toggle('active',b.dataset.form===state.form));
}

function setForm(form){
  if(!forms.includes(form)||state.form===form)return;
  state.form=form;updateMovePanel();state.flash=1;
  ui.flash.textContent=names[form];ui.flash.classList.add('show');
  setTimeout(()=>ui.flash.classList.remove('show'),520);
  toast(`${names[form]} AWAKENED`);
}

function toast(text){ui.toast.textContent=text;ui.toast.classList.add('show');state.toast=.8}

function addEffect(type,x,z,color){state.effects.push({type,x,z,t:0,life:.65,color,max:.65})}

function particles(x,z,color,count=12){
  for(let i=0;i<count;i++)state.particles.push({x,z,y:rand(.1,.8),vx:rand(-2,2),vz:rand(-2,2),vy:rand(1,4),life:rand(.35,.8),max:.8,color});
}

function enemyDamage(e,damage){
  e.hp-=damage;e.hit=.18;particles(e.x,e.z,colors[state.form],9);state.shake=.12;
  if(e.hp<=0){e.dead=true;state.kills++;state.score+=damage*state.wave*12;particles(e.x,e.z,'#f0bd74',18);addEffect('burst',e.x,e.z,'#f1cf82');}
}

function useMove(slot){
  if(!state.running||state.paused||state.over||state.p.attack>0||state.cd>0)return;
  const move=moves[state.form][slot];if(!move)return;
  const cost=move[1];
  if(state.p.energy<cost){toast('NOT ENOUGH HAKI');return}
  state.p.energy-=cost;state.p.attack=.42;state.cd=.36;
  const power=cost*(state.form==='Gear 5'?1.25:1)+18;
  let hit=false;
  for(const e of state.enemies){if(e.dead)continue;const d=dist(state.p,e);if(d<3.8){enemyDamage(e,power);hit=true}}
  addEffect('slash',state.p.x,state.p.z,colors[state.form]);particles(state.p.x,state.p.z,colors[state.form],cost>100?22:12);
  toast(hit?`${move[0].toUpperCase()}  —  HIT`:`${move[0].toUpperCase()}`);
}

function dodge(){
  if(!state.running||state.paused||state.p.dodge>0||state.p.energy<12)return;
  state.p.energy-=12;state.p.dodge=.55;state.p.inv=.7;
  const fx=(state.keys.KeyD||state.touch.right?1:0)-(state.keys.KeyA||state.touch.left?1:0);
  const fz=(state.keys.KeyS||state.touch.down?1:0)-(state.keys.KeyW||state.touch.up?1:0);
  if(!fx&&!fz){state.p.vx=Math.cos(state.p.face)*3.8;state.p.vz=Math.sin(state.p.face)*3.8}else{state.p.vx=fx*4.2;state.p.vz=fz*4.2}
  particles(state.p.x,state.p.z,'#d9d9c8',8);
}

function jump(){
  if(!state.running||state.paused||state.p.y>0)return;
  state.p.vy=7.2;
}

function enemyPlayerDamage(e){
  if(state.p.inv>0)return;
  state.p.hp-=clamp(8+state.wave*1.5,8,21);state.p.inv=1.05;state.shake=.28;
  const d=dist(e,state.p)||1;state.p.vx=(state.p.x-e.x)/d*5;state.p.vz=(state.p.z-e.z)/d*5;
  particles(state.p.x,state.p.z,'#f05b32',10);
  if(state.p.hp<=0){gameOver()}
}

function updateEnemies(dt){
  for(const e of state.enemies){
    if(e.dead)continue;e.hit=Math.max(0,e.hit-dt);e.cool-=dt;
    const dx=state.p.x-e.x,dz=state.p.z-e.z,d=Math.hypot(dx,dz)||1;
    if(d>1.45){e.vx=(dx/d)*(.9+state.wave*.08);e.vz=(dz/d)*(.9+state.wave*.08)}else{e.vx*=.7;e.vz*=.7;if(e.cool<=0){enemyPlayerDamage(e);e.cool=rand(.9,1.5)}}
    e.x=clamp(e.x+e.vx*dt,-13.4,13.4);e.z=clamp(e.z+e.vz*dt,-15,15);e.face=Math.atan2(dz,dx);
  }
  const alive=state.enemies.filter(e=>!e.dead);
  if(alive.length===0&&state.running){state.running=false;winWave()}
}

function winWave(){
  state.score+=state.wave*5000;state.wave++;state.goal=Math.min(3+(state.wave-1),7);state.running=true;
  state.p.hp=Math.min(100,state.p.hp+25);state.p.energy=100;
  toast(`ROUND ${String(state.wave).padStart(2,'0')} — SURGE`);spawnWave();
}

function gameOver(){
  state.over=true;state.running=false;
  ui.center.innerHTML=`<span class="message-kicker">THE ARENA CLAIMS ALL</span><h1>RISE<br><em>AGAIN.</em></h1><p>You held the line through ${state.wave} round${state.wave===1?'':'s'}.</p><button class="primary-button" id="restart-button">TRY AGAIN <span>↗</span></button>`;
  ui.center.style.display='block';shell.classList.remove('started');
  document.getElementById('restart-button').addEventListener('click',startGame);
}

function updatePlayer(dt){
  const p=state.p;p.inv=Math.max(0,p.inv-dt);p.attack=Math.max(0,p.attack-dt);p.dodge=Math.max(0,p.dodge-dt);state.cd=Math.max(0,state.cd-dt);p.energy=Math.min(100,p.energy+dt*(p.dodge>0?2:6));
  let mx=(state.keys.KeyD||state.touch.right?1:0)-(state.keys.KeyA||state.touch.left?1:0);
  let mz=(state.keys.KeyS||state.touch.down?1:0)-(state.keys.KeyW||state.touch.up?1:0);
  const mag=Math.hypot(mx,mz);if(mag){mx/=mag;mz/=mag;p.face=Math.atan2(mz,mx)}
  const sprint=state.keys.ShiftLeft||state.keys.ShiftRight;if(p.dodge<=0){const speed=sprint&&p.energy>0?6.2:4.1;p.vx+=(mx*speed-p.vx)*Math.min(1,dt*10);p.vz+=(mz*speed-p.vz)*Math.min(1,dt*10);if(sprint&&mag)p.energy=Math.max(0,p.energy-dt*3)}
  p.x=clamp(p.x+p.vx*dt,-13.4,13.4);p.z=clamp(p.z+p.vz*dt,-15,15);
  p.vy-=18*dt;p.y+=p.vy*dt;if(p.y<0){p.y=0;p.vy=0}
}

function updateEffects(dt){
  for(const e of state.effects)e.t+=dt;
  state.effects=state.effects.filter(e=>e.t<e.life);
  for(const p of state.particles){p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=8*dt}
  state.particles=state.particles.filter(p=>p.life>0);
  state.toast=Math.max(0,state.toast-dt);if(state.toast<=0)ui.toast.classList.remove('show');state.flash=Math.max(0,state.flash-dt);state.shake=Math.max(0,state.shake-dt);
}

function update(dt){
  state.time+=dt;if(!state.running||state.paused)return;
  updatePlayer(dt);updateEnemies(dt);updateEffects(dt);
}

function renderEffects(){
  ctx.save();
  for(const e of state.effects){const q=project(e.x,.12,e.z),a=clamp(e.t/e.life,0,1),r=(1-a)*50+8;ctx.globalAlpha=1-a;ctx.strokeStyle=e.color;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(q.x,q.y,r*.55,r*.2,0,0,Math.PI*2);ctx.stroke()}
  for(const p of state.particles){const q=project(p.x,p.y,p.z);ctx.globalAlpha=clamp(p.life/.8,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(q.x,q.y,Math.max(1,q.scale*.06),0,Math.PI*2);ctx.fill()}ctx.restore();
}

function render(){
  ctx.save();if(state.shake>0)ctx.translate(rand(-3,3)*state.shake/.28,rand(-2,2)*state.shake/.28);
  background();arena();
  const draw=[];draw.push({o:state.p,p:true});for(const e of state.enemies)if(!e.dead)draw.push({o:e,p:false});
  draw.sort((a,b)=>project(a.o.x,a.o.y||0,a.o.z).depth-project(b.o.x,b.o.y||0,b.o.z).depth);
  for(const d of draw)fighter(d.o,d.p);
  renderEffects();ctx.restore();
}

function updateUI(){
  const p=state.p;ui.health.style.width=`${clamp(p.hp,0,100)}%`;ui.healthText.textContent=Math.ceil(p.hp);ui.energy.style.width=`${clamp(p.energy,0,100)}%`;ui.energyText.textContent=Math.ceil(p.energy);ui.score.textContent=String(state.score).padStart(6,'0');ui.wave.textContent=`ROUND ${String(state.wave).padStart(2,'0')}`;
}

function startGame(){
  state.running=true;state.paused=false;state.over=false;state.score=0;state.wave=1;state.goal=3;state.kills=0;state.p={x:0,z:0,y:0,vx:0,vz:0,vy:0,hp:100,energy:100,face:0,inv:0,attack:0,dodge:0};state.effects=[];state.particles=[];state.form='Base';setForm('Base');updateMovePanel();spawnWave();ui.center.style.display='none';shell.classList.add('started');ui.pause.classList.remove('show');toast('THE ARENA IS YOURS');
}

window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();state.keys[e.code]=true;
  if(e.code==='Escape'){togglePause();return}if(e.code==='KeyG')cycleForm();
  if(e.code==='KeyQ')useMove(0);if(e.code==='KeyE')useMove(1);if(e.code==='KeyR')useMove(2);if(e.code==='KeyF')useMove(3);if(e.code==='Digit1')setForm('Base');if(e.code==='Digit2')setForm('Gear 2');if(e.code==='Digit3')setForm('Gear 3');if(e.code==='Digit4')setForm('Boundman');if(e.code==='Digit5')setForm('Gear 5');
  if(e.code==='Space')jump();if(e.ctrlKey||e.code==='ShiftRight')dodge();
});
window.addEventListener('keyup',e=>{state.keys[e.code]=false});

function togglePause(){if(!state.running&&!state.over)return;state.paused=!state.paused;ui.pause.classList.toggle('show',state.paused)}
function cycleForm(){const i=forms.indexOf(state.form);setForm(forms[(i+1)%forms.length])}

ui.start.addEventListener('click',startGame);
document.getElementById('resume-button').addEventListener('click',togglePause);
document.querySelectorAll('[data-form]').forEach(b=>b.addEventListener('click',()=>setForm(b.dataset.form)));
document.getElementById('cycle-form').addEventListener('click',cycleForm);
document.querySelectorAll('[data-move]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();useMove(Number(b.dataset.move)-1)}));
document.getElementById('mobile-dodge').addEventListener('pointerdown',e=>{e.preventDefault();dodge()});

for(const b of document.querySelectorAll('[data-dir]')){
  const dir=b.dataset.dir;
  const on=()=>{state.touch[dir]=true};const off=()=>{state.touch[dir]=false};
  b.addEventListener('pointerdown',e=>{e.preventDefault();on();b.setPointerCapture?.(e.pointerId)});b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off);
}

updateMovePanel();spawnWave();state.running=false;
function loop(now){const dt=clamp((now-(state.last||now))/1000,0,.033);state.last=now;update(dt);updateUI();render();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
})();
