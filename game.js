(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const ui = {
    overlay: $('overlay'), title: $('overlay-title'), copy: $('overlay-copy'), play: $('play-btn'),
    hp: $('hp-fill'), hpText: $('hp-text'), combo: $('combo-fill'), comboText: $('combo-text'),
    form: $('form-name'), wave: $('wave-number'), total: $('wave-total'), enemies: $('enemy-count'),
    center: $('center-message'), toast: $('toast'), deck: $('move-deck'), boss: $('boss-hud'),
    bossHp: $('boss-fill'), bossText: $('boss-hp-text'), mission: $('mission-label'), caption: $('raid-caption'),
    sound: $('sound-btn'), pause: $('pause-btn')
  };
  const W = 1280, H = 720;
  const KEY = {q:'move_1',e:'move_2',r:'move_3',f:'move_4',z:'move_5',x:'move_6',c:'move_7',v:'move_8'};
  const forms = [
    {name:'Base', label:'BASE', hue:'#f6c875', scale:1, moves:[['Gomu Pistol','PUNCH',20,.48,'punch'],['Gomu Whip','WHIP',24,.68,'kick'],['Gomu Bazooka','IMPACT',35,1.08,'impact'],['Gatling','RAPID',40,1.38,'rapid'],['Rocket','STRETCH',30,.9,'stretch'],['Balloon','GUARD',15,1.8,'bubble'],['Stamp','IMPACT',32,.9,'impact'],['Ono','FINISHER',45,1.55,'ultimate']]},
    {name:'Gear 2',label:'GEAR TWO',hue:'#ff625a',scale:1.04,moves:[['Jet Pistol','STEAM',30,.38,'steam'],['Jet Whip','STEAM',34,.55,'steam'],['Jet Bazooka','IMPACT',45,.9,'impact'],['Jet Gatling','RAPID',55,1.15,'rapid'],['Jet Rocket','STEAM',40,.72,'steam'],['Jet Spear','STEAM',42,.92,'steam'],['Jet Bullet','STEAM',38,.7,'steam'],['Red Hawk','FIRE',65,1.8,'fire']]},
    {name:'Gear 3',label:'GEAR THREE',hue:'#e99a5c',scale:1.2,moves:[['Giant Pistol','GIANT',55,.9,'giant'],['Giant Axe','GIANT',65,1.15,'giant'],['Giant Bazooka','IMPACT',70,1.3,'impact'],['Elephant Gun','GIANT',80,1.55,'giant'],['Elephant Gatling','RAPID',90,1.8,'rapid'],['Grizzly Magnum','GIANT',95,1.9,'giant'],['Thor Elephant','LIGHTNING',110,2.2,'lightning'],['Gigant Stamp','GIANT',85,1.75,'giant']]},
    {name:'Boundman',label:'BOUNDMAN',hue:'#72b4ff',scale:1.13,moves:[['Kong Gun','AURA',75,.9,'aura'],['Double Kong','AURA',100,1.3,'aura'],['Leo Bazooka','IMPACT',110,1.55,'impact'],['Culverin','STRETCH',85,1.05,'stretch'],['King Kong','FINISHER',150,3.2,'ultimate'],['Rhino Schneider','KICK',90,1.3,'kick'],['Kong Organ','RAPID',120,1.7,'rapid'],['Over Kong','FINISHER',160,3.7,'ultimate']]},
    {name:'Snakeman',label:'SNAKEMAN',hue:'#96d8ff',scale:1.02,moves:[['Jet Culverin','STRETCH',70,.72,'stretch'],['Black Mamba','RAPID',105,1.4,'rapid'],['King Cobra','STRETCH',115,1.6,'stretch'],['Python','STRETCH',75,.9,'stretch'],['Hydra','RAPID',125,1.8,'rapid'],['Jet Whip','STRETCH',80,1.05,'stretch'],['Dragon Cobra','AURA',130,2,'aura'],['Mamba Finale','FINISHER',150,3,'ultimate']]},
    {name:'Tankman',label:'TANKMAN',hue:'#f8b86b',scale:1.25,moves:[['Screw Pistol','GIANT',70,.9,'giant'],['Screw Rifle','GIANT',85,1.1,'giant'],['Cannonball','IMPACT',95,1.3,'impact'],['Tank Counter','GUARD',100,1.25,'bubble'],['Full Tank','FINISHER',140,3,'ultimate'],['Iron Body','SHIELD',0,1.8,'shield'],['Heavy Bounce','IMPACT',110,1.7,'impact'],['Tank Burst','GIANT',125,2.2,'giant']]},
    {name:'Gear 5',label:'GEAR FIVE',hue:'#fff3df',scale:1.1,moves:[['Dawn Whip','LIGHTNING',90,.9,'lightning'],['Dawn Rocket','STRETCH',100,1.05,'stretch'],['Dawn Gatling','RAPID',120,1.3,'rapid'],['Dawn Bazooka','IMPACT',130,1.55,'impact'],['Giant Luffy','GIANT',160,2.6,'giant'],['Lightning Throw','LIGHTNING',140,1.8,'lightning'],['Molecule Fist','AURA',150,2.2,'aura'],['Bajrang Gun','FINISHER',250,4.2,'ultimate']]}
  ];
  const state = {running:false,paused:false,over:false,won:false,player:null,enemies:[],particles:[],slashes:[],floaters:[],decor:[],keys:new Set(),mouse:{x:0,y:0},form:0,gear4:3,wave:0,combo:0,comboTimer:0,score:0,shake:0,toastTimer:0,centerTimer:0,spawnTimer:0,audio:true,audioCtx:null,last:0,elapsed:0,levelComplete:false};
  const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
  const rand = (a,b)=>a+Math.random()*(b-a);
  const dist = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function resize(){const dpr=Math.min(window.devicePixelRatio||1,2),r=canvas.getBoundingClientRect();canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)}
  window.addEventListener('resize',resize); resize();
  function initDecor(){state.decor=[];for(let i=0;i<42;i++)state.decor.push({x:rand(0,W),y:rand(355,710),r:rand(1,3),a:rand(.06,.27),c:Math.random()>.5?'#ffce87':'#dce4dd'});}
  initDecor();

  function createPlayer(){return {x:370,y:505,vx:0,vy:0,face:1,hp:100,max:100,r:18,inv:0,attack:0,dodge:0,jump:0,jumpV:0,anim:0,flash:0,guard:0};}
  function startGame(){
    state.running=true;state.paused=false;state.over=false;state.won=false;state.wave=0;state.combo=0;state.score=0;state.form=0;state.gear4=3;state.elapsed=0;state.enemies=[];state.particles=[];state.slashes=[];state.floaters=[];state.player=createPlayer();
    ui.overlay.classList.add('hidden');ui.pause.classList.remove('active');state.paused=false;nextWave();syncForm();say('THE RAID BEGINS',1.8);updateHud();
  }
  function nextWave(){state.wave++;state.spawnTimer=0;state.levelComplete=false;ui.wave.textContent=String(state.wave).padStart(2,'0');
    if(state.wave===1){spawnEnemy('soldier',850,440);spawnEnemy('soldier',970,545);ui.mission.textContent='THE DOCKS · SURVIVE THE RAID';ui.caption.textContent='BREAK THROUGH THE RAID';}
    else if(state.wave===2){spawnEnemy('soldier',850,435);spawnEnemy('soldier',1010,530);spawnEnemy('brute',940,610);ui.mission.textContent='THE DOCKS · REINFORCEMENTS';ui.caption.textContent='THEY BROUGHT BACKUP';say('REINFORCEMENTS',1.6);}
    else {spawnEnemy('soldier',850,430);spawnEnemy('brute',1010,540);spawnEnemy('soldier',910,620);spawnEnemy('captain',1120,485);ui.mission.textContent='THE DOCKS · RAID CAPTAIN';ui.caption.textContent='TAKE DOWN THE CAPTAIN';ui.boss.classList.add('show');say('THE CAPTAIN ARRIVES',2);}
    ui.total.textContent='03';updateHud();
  }
  function spawnEnemy(type,x,y){const data={soldier:{hp:48,speed:57,damage:8,r:19,color:'#d5d5c9'},brute:{hp:108,speed:34,damage:14,r:27,color:'#b9ad9b'},captain:{hp:360,speed:43,damage:18,r:33,color:'#d6c6a9'}}[type];state.enemies.push({type,x,y,hp:data.hp,max:data.hp,speed:data.speed,damage:data.damage,r:data.r,color:data.color,attack:rand(.3,1),hit:0,flash:0,dead:false,face:-1,anim:rand(0,5),stun:0});}
  function syncForm(){const form=forms[state.form];ui.form.textContent=form.label;ui.form.style.color=form.hue;ui.deck.innerHTML='';form.moves.forEach((move,i)=>{const card=document.createElement('button');card.className='move-card ready';card.type='button';card.dataset.index=i;card.innerHTML=`<span class="move-index">${String(i+1).padStart(2,'0')}</span><span class="move-key">${'QERFZXCV'[i]}</span><span class="move-type">${move[1]}</span><span class="move-name">${move[0]}</span><i class="cooldown-mask"></i>`;card.addEventListener('click',()=>attack(i));ui.deck.appendChild(card);});}
  function setForm(index){if(!state.running||state.over||index===state.form)return;state.form=index;syncForm();state.player.flash=.25;burst(state.player.x,state.player.y-27,forms[index].hue,18,150);playTone(360+index*55,.15,'sine',.045);say(forms[index].label+' FORM',1.25);}
  function setGear4(){const modes=[3,4,5];let current=modes.indexOf(state.form);setForm(modes[(current+1)%3]);}
  function say(text,seconds=1.2){ui.toast.textContent=text;ui.toast.classList.add('show');state.toastTimer=seconds;}
  function center(text,seconds=1.5){ui.center.innerHTML=text;ui.center.classList.add('show');state.centerTimer=seconds;}

  function audioInit(){if(!state.audio||state.audioCtx)return;try{state.audioCtx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}
  function playTone(freq,duration=.12,type='triangle',volume=.035){if(!state.audio)return;audioInit();if(!state.audioCtx)return;const ac=state.audioCtx;if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,ac.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(45,freq*.55),ac.currentTime+duration);g.gain.setValueAtTime(volume,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+duration);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+duration);}
  function soundHit(big=false){playTone(big?118:190,big?.24:.12,big?'sawtooth':'triangle',big?.055:.035)}
  function updateHud(){const p=state.player;if(!p)return;ui.hp.style.width=(p.hp/p.max*100)+'%';ui.hpText.innerHTML=`${Math.ceil(p.hp)} <small>/ ${p.max}</small>`;ui.combo.style.width=Math.min(100,state.combo*7)+'%';ui.comboText.innerHTML=`${state.combo} <small>HITS</small>`;ui.enemies.textContent=state.enemies.filter(e=>!e.dead).length;const boss=state.enemies.find(e=>e.type==='captain'&&!e.dead);if(boss){ui.bossHp.style.width=(boss.hp/boss.max*100)+'%';ui.bossText.textContent=Math.ceil(boss.hp/boss.max*100)+'%';}}
  function attack(index){if(!state.running||state.paused||state.over)return;const p=state.player,move=forms[state.form].moves[index];if(!move||p.attack>0||p.dodge>0)return;p.attack=move[3];p.anim=0;const key='qerfzxcv'[index];const card=ui.deck.querySelector(`[data-index="${index}"]`);if(card){card.classList.remove('ready');card.classList.add('cooling');card.querySelector('.cooldown-mask').style.height='100%';setTimeout(()=>{if(card.isConnected){card.classList.remove('cooling');card.classList.add('ready');card.querySelector('.cooldown-mask').style.height='0%'}},move[3]*1000)}
    state.slashes.push({x:p.x+p.face*22,y:p.y-35,face:p.face,t:0,duration:.32,type:move[4],color:forms[state.form].hue,power:move[2]});playTone(move[4]==='ultimate'?95:210,.18,move[4]==='ultimate'?'sawtooth':'triangle',.04);
    if(move[4]==='shield'){p.guard=1.1;burst(p.x,p.y-25,'#88dcff',15,90);say('IRON BODY',.8);return;}
    const reach=move[4]==='stretch'||move[4]==='lightning'?180:move[4]==='ultimate'?195:125;
    const targets=state.enemies.filter(e=>!e.dead&&Math.abs(e.y-p.y)<76&&((e.x-p.x)*p.face>-36)&&Math.abs(e.x-p.x)<reach).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
    let hitCount=0;for(const enemy of targets.slice(0,move[4]==='rapid'?4:move[4]==='ultimate'?7:3)){const damage=move[2]*(state.form===1?1.12:1)*(move[4]==='rapid'?.56:1);enemy.hp-=damage;enemy.hit=.22;enemy.flash=.12;enemy.stun=move[4]==='ultimate'?.65:.25;enemy.x+=p.face*(move[4]==='ultimate'?54:move[4]==='giant'?36:18);enemy.y+=rand(-7,7);hitCount++;state.combo++;state.comboTimer=3;state.score+=Math.round(damage*10);floater(enemy.x,enemy.y-enemy.r-13,Math.round(damage),move[4]==='ultimate'?'#ffda88':'#fff3df');burst(enemy.x,enemy.y-23,move[4]==='fire'?'#ff754c':forms[state.form].hue,move[4]==='ultimate'?24:10,move[4]==='ultimate'?230:150);soundHit(move[4]==='ultimate');if(enemy.hp<=0){enemy.dead=true;state.score+=200;if(enemy.type==='captain'){state.won=true;state.over=true;setTimeout(()=>endGame(true),850)}}}
    if(hitCount){state.shake=move[4]==='ultimate'?12:4;}
    updateHud();}
  function floater(x,y,n,color){state.floaters.push({x,y,text:`-${n}`,color,t:0});}
  function burst(x,y,color,count,speed){for(let i=0;i<count;i++){const a=rand(0,Math.PI*2),v=rand(speed*.28,speed);state.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-rand(10,55),life:rand(.25,.68),max:.68,size:rand(2,5),color,gravity:150});}}
  function dodge(){const p=state.player;if(!state.running||state.paused||state.over||p.dodge>0)return;p.dodge=.32;p.inv=.43;let dx=(state.keys.has('d')?1:0)-(state.keys.has('a')?1:0),dy=(state.keys.has('s')?1:0)-(state.keys.has('w')?1:0);if(!dx&&!dy)dx=p.face;p.vx=dx*510;p.vy=dy*365;burst(p.x,p.y-15,'#c7e9fa',10,95);playTone(460,.1,'sine',.025);}
  function jump(){const p=state.player;if(state.running&&!state.paused&&!state.over&&p.jump<=0){p.jumpV=410;p.jump=.62;playTone(290,.1,'sine',.02)}}
  function takeDamage(enemy){const p=state.player;if(p.inv>0||p.guard>0)return;p.hp=Math.max(0,p.hp-enemy.damage);p.inv=.65;p.flash=.25;p.vx+=(p.x<enemy.x?-1:1)*180;state.shake=7;state.combo=0;state.comboTimer=0;burst(p.x,p.y-24,'#ff7468',11,130);playTone(92,.2,'sawtooth',.055);updateHud();if(p.hp<=0){state.over=true;setTimeout(()=>endGame(false),600)}}
  function endGame(won){state.running=false;state.over=true;ui.overlay.classList.remove('hidden');ui.title.innerHTML=won?'RAID<br><em>BROKEN</em>':'NOT<br><em>YET.</em>';ui.copy.textContent=won?`The harbor is yours again. You landed ${state.combo} hits and earned ${state.score.toLocaleString()} raid points. The Grandline remembers.`:'The Navy held the docks this time. Take a breath, switch forms, and hit them harder.';ui.play.innerHTML=`<span>${won?'SAIL AGAIN':'FIGHT AGAIN'}</span><b>↗</b>`;ui.boss.classList.remove('show');}

  function update(dt){
    if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)ui.toast.classList.remove('show')}
    if(state.centerTimer>0){state.centerTimer-=dt;if(state.centerTimer<=0)ui.center.classList.remove('show')}
    if(!state.running||state.paused||state.over)return;
    state.elapsed+=dt;const p=state.player;p.anim+=dt*8;p.attack=Math.max(0,p.attack-dt);p.inv=Math.max(0,p.inv-dt);p.dodge=Math.max(0,p.dodge-dt);p.guard=Math.max(0,p.guard-dt);p.flash=Math.max(0,p.flash-dt);p.jump=Math.max(0,p.jump-dt);
    if(state.comboTimer>0){state.comboTimer-=dt;if(state.comboTimer<=0){state.combo=0;updateHud()}}
    let ix=(state.keys.has('d')?1:0)-(state.keys.has('a')?1:0),iy=(state.keys.has('s')?1:0)-(state.keys.has('w')?1:0);const mag=Math.hypot(ix,iy)||1;if(ix||iy){ix/=mag;iy/=mag;if(Math.abs(ix)>.1)p.face=Math.sign(ix)}
    if(p.dodge>0){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.08,dt);p.vy*=Math.pow(.08,dt)}else{const speed=state.keys.has('shift')?282:200;p.vx=ix*speed;p.vy=iy*speed;p.x+=p.vx*dt;p.y+=p.vy*dt}
    if(p.jump>0){p.jumpV-=900*dt;p.jump=Math.max(0,p.jump-dt);if(p.jump===0)p.jumpV=0;}else p.jumpV=0;
    p.x=clamp(p.x,100,1160);p.y=clamp(p.y,365,635);
    for(const e of state.enemies){if(e.dead)continue;e.anim+=dt*5;e.hit=Math.max(0,e.hit-dt);e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);e.attack-=dt;
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.face=dx<0?-1:1;
      if(e.stun<=0&&d>e.r+p.r*.45+22){e.x+=dx/d*e.speed*dt;e.y+=dy/d*e.speed*.58*dt}else if(d<e.r+p.r+31&&e.attack<=0){e.attack=e.type==='captain'?1.05:1.35;e.hit=.22;setTimeout(()=>{if(state.running&&state.player&&dist(state.player,e)<e.r+45)takeDamage(e)},170)}
      e.x=clamp(e.x,100,1180);e.y=clamp(e.y,365,635);
    }
    const alive=state.enemies.some(e=>!e.dead);if(!alive&&!state.levelComplete){state.levelComplete=true;if(state.wave<3){center('WAVE <em>CLEARED</em>',1.35);state.spawnTimer=1.8}else {endGame(true)}}
    if(state.levelComplete&&state.wave<3){state.spawnTimer-=dt;if(state.spawnTimer<=0)nextWave()}
    for(const b of state.particles){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=b.gravity*dt;b.vx*=Math.pow(.15,dt);b.life-=dt}state.particles=state.particles.filter(b=>b.life>0);
    for(const s of state.slashes)s.t+=dt;state.slashes=state.slashes.filter(s=>s.t<s.duration);
    for(const f of state.floaters){f.y-=30*dt;f.t+=dt}state.floaters=state.floaters.filter(f=>f.t<.75);
    state.shake=Math.max(0,state.shake-dt*28);updateHud();
  }

  function draw(){ctx.clearRect(0,0,W,H);ctx.save();if(state.shake>0)ctx.translate(rand(-state.shake,state.shake),rand(-state.shake*.5,state.shake*.5));drawSky();drawTown();drawHarbor();drawGround();drawDecor();drawObjects();drawFx();ctx.restore();requestAnimationFrame(frame);}
  function drawSky(){const g=ctx.createLinearGradient(0,0,0,500);g.addColorStop(0,'#506c80');g.addColorStop(.42,'#d79870');g.addColorStop(.7,'#e5a56e');g.addColorStop(1,'#816252');ctx.fillStyle=g;ctx.fillRect(0,0,W,510);
    const sun=ctx.createRadialGradient(910,235,8,910,235,190);sun.addColorStop(0,'rgba(255,221,157,.72)');sun.addColorStop(.25,'rgba(255,192,132,.3)');sun.addColorStop(1,'rgba(255,181,125,0)');ctx.fillStyle=sun;ctx.fillRect(660,25,500,420);
    ctx.fillStyle='rgba(255,214,162,.73)';ctx.beginPath();ctx.arc(910,235,38,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(255,236,198,.27)';ctx.beginPath();ctx.arc(910,235,55,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#304d59';ctx.beginPath();ctx.moveTo(0,340);for(let x=0;x<=W;x+=110)ctx.lineTo(x,300+((Math.sin(x*.027)+1)*.5)*65);ctx.lineTo(W,430);ctx.lineTo(0,430);ctx.closePath();ctx.fill();ctx.fillStyle='#263f4c';ctx.beginPath();ctx.moveTo(0,385);for(let x=0;x<=W;x+=130)ctx.lineTo(x,352+((Math.sin(x*.019+2)+1)*.5)*53);ctx.lineTo(W,445);ctx.lineTo(0,445);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,192,129,.28)';for(let i=0;i<30;i++){const x=810+i*7,y=396+Math.sin(i*.8)*4;ctx.fillRect(x,y,rand(2,7),1)}
  }
  function drawTown(){ctx.fillStyle='#26333a';ctx.fillRect(0,316,W,105);const buildings=[[-20,289,124,145,'#39444a'],[103,315,120,110,'#51524d'],[223,272,151,154,'#39474c'],[370,309,121,118,'#505048'],[493,279,153,149,'#36454b'],[646,305,135,123,'#4e4b45'],[781,261,175,169,'#37474b'],[951,300,127,130,'#4d4a43'],[1078,267,230,164,'#34444a']];
    for(const [x,y,w,h,c] of buildings){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);ctx.fillStyle='rgba(231,188,132,.15)';ctx.fillRect(x,y,w,4);for(let xx=x+12;xx<x+w-9;xx+=23){for(let yy=y+17;yy<y+h-14;yy+=24){ctx.fillStyle=((Math.floor(xx/23)*7+Math.floor(yy/24)*13+Math.floor(x))%11===0)?'#ffd89c':'rgba(226,190,144,.29)';ctx.fillRect(xx,yy,7,10)}}ctx.fillStyle='rgba(13,25,33,.35)';ctx.fillRect(x,y+h-7,w,7)}
    // Masts, rigging and dock cranes
    ctx.strokeStyle='rgba(25,34,40,.75)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(165,365);ctx.lineTo(177,95);ctx.lineTo(188,365);ctx.moveTo(133,160);ctx.lineTo(224,167);ctx.moveTo(881,350);ctx.lineTo(900,118);ctx.lineTo(917,350);ctx.moveTo(850,176);ctx.lineTo(951,174);ctx.stroke();ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(177,95);ctx.lineTo(230,337);ctx.moveTo(177,95);ctx.lineTo(118,336);ctx.moveTo(900,118);ctx.lineTo(976,324);ctx.moveTo(900,118);ctx.lineTo(833,335);ctx.stroke();
  }
  function drawHarbor(){const g=ctx.createLinearGradient(0,390,0,530);g.addColorStop(0,'#52696a');g.addColorStop(.5,'#354f58');g.addColorStop(1,'#263b45');ctx.fillStyle=g;ctx.fillRect(0,390,W,150);ctx.strokeStyle='rgba(234,194,147,.16)';ctx.lineWidth=1;for(let i=0;i<20;i++){const y=399+i*7;ctx.beginPath();ctx.moveTo(rand(0,350),y);ctx.lineTo(rand(730,1280),y+rand(-2,3));ctx.stroke()}
    ctx.fillStyle='rgba(245,193,128,.4)';for(let i=0;i<12;i++){let x=860+rand(-45,40),y=398+i*6;ctx.fillRect(x,y,rand(18,70),1)}
  }
  function drawGround(){ctx.beginPath();ctx.moveTo(0,472);ctx.lineTo(W,452);ctx.lineTo(W,720);ctx.lineTo(0,720);ctx.closePath();const g=ctx.createLinearGradient(0,470,0,720);g.addColorStop(0,'#746354');g.addColorStop(.25,'#635346');g.addColorStop(1,'#413b36');ctx.fillStyle=g;ctx.fill();
    // perspective planks
    ctx.strokeStyle='rgba(24,28,29,.28)';ctx.lineWidth=2;for(let y=484;y<735;y+=28){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y-18);ctx.stroke()}
    for(let x=-100;x<1400;x+=130){ctx.beginPath();ctx.moveTo(640+(x-640)*.22,474);ctx.lineTo(x,720);ctx.stroke()}
    // pools of sunset on worn boards
    ctx.fillStyle='rgba(241,177,115,.055)';for(let i=0;i<10;i++){ctx.beginPath();ctx.ellipse(80+i*147,515+Math.sin(i)*16,55,9,-.08,0,Math.PI*2);ctx.fill()}
    ctx.fillStyle='rgba(17,21,24,.25)';ctx.fillRect(0,465,W,8);
  }
  function drawDecor(){for(const d of state.decor){ctx.globalAlpha=d.a;ctx.fillStyle=d.c;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
    // scattered rope coils / crates along the dock edges
    for(const x of [65,1190]){ctx.fillStyle='#483c31';ctx.fillRect(x,488,39,42);ctx.fillStyle='#8c6b4c';ctx.fillRect(x+4,492,31,34);ctx.strokeStyle='rgba(31,28,24,.5)';ctx.lineWidth=2;ctx.strokeRect(x+4,492,31,34);ctx.beginPath();ctx.moveTo(x+4,508);ctx.lineTo(x+35,508);ctx.moveTo(x+19,492);ctx.lineTo(x+19,526);ctx.stroke()}
    ctx.strokeStyle='rgba(31,26,23,.5)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(170,621,35,10,-.15,0,Math.PI*2);ctx.ellipse(170,621,27,6,-.15,0,Math.PI*2);ctx.stroke();}
  function drawObjects(){const objects=[];if(state.player)objects.push({kind:'player',obj:state.player});for(const e of state.enemies)if(!e.dead)objects.push({kind:'enemy',obj:e});objects.sort((a,b)=>a.obj.y-b.obj.y);for(const item of objects){if(item.kind==='player')drawPlayer(item.obj);else drawEnemy(item.obj)}}
  function drawShadow(x,y,r,alpha=.27){ctx.fillStyle=`rgba(12,15,17,${alpha})`;ctx.beginPath();ctx.ellipse(x,y,r*1.35,r*.42,0,0,Math.PI*2);ctx.fill()}
  function drawPlayer(p){const jumpHeight=p.jump>0?Math.sin((.62-p.jump)/.62*Math.PI)*39:0;const y=p.y-jumpHeight;drawShadow(p.x,p.y+5,22,.35);
    ctx.save();ctx.translate(p.x,y);ctx.scale(p.face,1);const bob=Math.sin(p.anim)*1.6;ctx.translate(0,bob);
    if(p.flash>0&&Math.floor(p.flash*35)%2===0)ctx.globalAlpha=.5;
    // dynamic aura
    if(state.form!==0){ctx.strokeStyle=forms[state.form].hue;ctx.globalAlpha=.16+Math.sin(state.elapsed*8)*.07;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-29,24+Math.sin(state.elapsed*9)*3,37,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}
    // legs + sandals
    ctx.fillStyle='#252b30';roundRect(-12,-19,10,24,4);roundRect(3,-19,10,24,4);ctx.fillStyle='#b48a63';roundRect(-14,1,14,5,2);roundRect(2,1,14,5,2);
    // shorts
    ctx.fillStyle=state.form===2?'#b84235':'#6b4b37';roundRect(-15,-29,30,17,4);
    // torso, red open jacket
    ctx.fillStyle=state.form===1?'#bd4140':state.form===6?'#f3eee1':'#c94b3e';roundRect(-16,-57,32,31,7);
    ctx.fillStyle='#f0d7ae';ctx.beginPath();ctx.moveTo(-2,-56);ctx.lineTo(-8,-44);ctx.lineTo(-1,-30);ctx.lineTo(2,-45);ctx.lineTo(6,-56);ctx.fill();
    // arms, fist pose and wrist band
    ctx.strokeStyle='#e7ae83';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-14,-51);ctx.lineTo(-21,-37);ctx.moveTo(14,-51);ctx.lineTo(18,-39);ctx.stroke();ctx.fillStyle='#e6ac81';ctx.beginPath();ctx.arc(18,-37,5,0,Math.PI*2);ctx.fill();
    // neck and face
    ctx.fillStyle='#dca27a';roundRect(-5,-66,10,12,3);ctx.fillStyle='#eab58b';ctx.beginPath();ctx.ellipse(0,-72,13,14,0,0,Math.PI*2);ctx.fill();
    // hair
    ctx.fillStyle='#261e1b';ctx.beginPath();ctx.arc(-2,-81,12,Math.PI,Math.PI*2);ctx.lineTo(12,-72);ctx.lineTo(7,-75);ctx.lineTo(5,-69);ctx.lineTo(0,-75);ctx.lineTo(-5,-70);ctx.lineTo(-10,-77);ctx.closePath();ctx.fill();
    ctx.fillStyle='#2c2520';ctx.fillRect(5,-73,2,2);
    // straw hat, silhouette brim
    ctx.fillStyle='#d6a64f';ctx.beginPath();ctx.ellipse(0,-84,22,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e0b75d';ctx.beginPath();ctx.ellipse(-1,-88,13,7,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#ab4d37';ctx.fillRect(-13,-85,25,2);
    // extra form visuals
    if(state.form===1){ctx.globalAlpha=.46;ctx.fillStyle='#ef5e52';ctx.beginPath();ctx.ellipse(-17,-31,5,20,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
    if(state.form===2){ctx.strokeStyle='#ffae73';ctx.globalAlpha=.75;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,-38,30,-2.8,-.4);ctx.stroke();ctx.globalAlpha=1}
    if(state.form===6){ctx.strokeStyle='#fff9eb';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-30,29,Math.sin(state.elapsed*6),2.6+Math.sin(state.elapsed*6));ctx.stroke()}
    ctx.restore();}
  function drawEnemy(e){drawShadow(e.x,e.y+5,e.r,.34);ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.face,1);ctx.translate(0,Math.sin(e.anim)*1.1);if(e.flash>0&&Math.floor(e.flash*50)%2===0)ctx.globalAlpha=.5;
    if(e.type==='captain'){ctx.fillStyle='rgba(229,78,67,.18)';ctx.beginPath();ctx.ellipse(0,-31,39,48,0,0,Math.PI*2);ctx.fill()}
    const scale=e.type==='brute'?1.22:e.type==='captain'?1.48:1;ctx.scale(scale,scale);
    // boots and navy trousers
    ctx.fillStyle=e.type==='captain'?'#392d33':'#293841';roundRect(-12,-19,10,23,3);roundRect(3,-19,10,23,3);ctx.fillStyle='#25262a';roundRect(-14,1,14,5,2);roundRect(2,1,14,5,2);
    // uniform jacket
    ctx.fillStyle=e.type==='captain'?'#82483b':e.type==='brute'?'#564a48':'#53646a';roundRect(-16,-57,32,31,5);ctx.fillStyle=e.type==='captain'?'#cfaf71':'#ded6bd';ctx.fillRect(-2,-55,4,24);ctx.fillStyle='#dfc475';ctx.beginPath();ctx.arc(0,-45,3,0,Math.PI*2);ctx.fill();
    // arms and head
    ctx.strokeStyle='#c39879';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-14,-49);ctx.lineTo(-20,-35);ctx.moveTo(14,-49);ctx.lineTo(20,-35);ctx.stroke();ctx.fillStyle='#d5ad8a';ctx.beginPath();ctx.ellipse(0,-70,13,14,0,0,Math.PI*2);ctx.fill();
    // cap
    ctx.fillStyle=e.type==='captain'?'#eee0c2':'#343e42';ctx.beginPath();ctx.ellipse(0,-81,15,7,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-15,-81,30,4);ctx.fillStyle=e.type==='captain'?'#bd6150':'#c6b88c';ctx.fillRect(-5,-83,10,3);
    ctx.fillStyle='#211e1d';ctx.fillRect(4,-71,2,2);
    if(e.type==='brute'){ctx.strokeStyle='#ded2c0';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-19,-56);ctx.lineTo(-12,-48);ctx.moveTo(19,-56);ctx.lineTo(12,-48);ctx.stroke()}
    ctx.restore();
    if(e.hp<e.max&&e.type!=='captain'){ctx.fillStyle='rgba(13,20,25,.68)';ctx.fillRect(e.x-18,e.y-e.r-12,36,3);ctx.fillStyle='#f37868';ctx.fillRect(e.x-18,e.y-e.r-12,36*clamp(e.hp/e.max,0,1),3)}
  }
  function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
  function drawFx(){for(const s of state.slashes){const t=s.t/s.duration,a=(1-t)*.9;ctx.save();ctx.globalAlpha=a;ctx.translate(s.x,s.y);ctx.scale(s.face,1);const wide=s.type==='ultimate'?180:s.type==='stretch'||s.type==='lightning'?130:88;ctx.strokeStyle=s.color;ctx.lineWidth=s.type==='ultimate'?11:6;ctx.shadowColor=s.color;ctx.shadowBlur=18;ctx.beginPath();ctx.ellipse(wide*.34,0,wide*.54,22+Math.sin(t*Math.PI)*15,-.15,-1.15+t*.4,1.15+t*.4);ctx.stroke();ctx.globalAlpha=a*.55;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(wide*.35,0,wide*.58,34,-.15,-1.1+t*.3,1.1+t*.3);ctx.stroke();ctx.restore()}
    for(const b of state.particles){ctx.globalAlpha=clamp(b.life/b.max,0,1);ctx.fillStyle=b.color;ctx.shadowColor=b.color;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(b.x,b.y,b.size*clamp(b.life/b.max,.25,1),0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;
    for(const f of state.floaters){ctx.globalAlpha=1-f.t/.75;ctx.fillStyle=f.color;ctx.font='800 16px Barlow Condensed';ctx.textAlign='center';ctx.shadowColor='#17202a';ctx.shadowBlur=5;ctx.fillText(f.text,f.x,f.y);ctx.shadowBlur=0}ctx.globalAlpha=1;
    if(state.player&&state.player.guard>0){ctx.strokeStyle='rgba(132,220,255,.82)';ctx.lineWidth=3;ctx.shadowColor='#7edfff';ctx.shadowBlur=18;ctx.beginPath();ctx.ellipse(state.player.x,state.player.y-27,32,46,0,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0}
  }

  function frame(time){const dt=Math.min(.033,(time-state.last)/1000||0);state.last=time;update(dt);draw();}
  function togglePause(){if(!state.running||state.over)return;state.paused=!state.paused;ui.pause.classList.toggle('active',state.paused);if(state.paused){center('PAUSED',99)}else{ui.center.classList.remove('show');state.centerTimer=0}}
  function handleKey(e,down){const key=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(key))e.preventDefault();if(down){if(state.keys.has(key))return;state.keys.add(key);if(key===' '||key==='spacebar')jump();if(key==='control'||key==='controlleft')dodge();if(key==='escape'||key==='p')togglePause();if(key>='1'&&key<='5')setForm([0,1,2,3,6][Number(key)-1]);if(key==='g')setGear4();if(KEY[key])attack('qerfzxcv'.indexOf(key));}else state.keys.delete(key)}
  window.addEventListener('keydown',e=>handleKey(e,true));window.addEventListener('keyup',e=>handleKey(e,false));window.addEventListener('blur',()=>state.keys.clear());
  ui.play.addEventListener('click',()=>{audioInit();startGame()});ui.pause.addEventListener('click',togglePause);ui.sound.addEventListener('click',()=>{state.audio=!state.audio;ui.sound.classList.toggle('active',!state.audio);if(state.audio)audioInit()});
  canvas.addEventListener('pointerdown',e=>{if(!state.running||state.paused)return;const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*W,y=(e.clientY-rect.top)/rect.height*H;if(x>W*.58)state.player.face=1;else state.player.face=-1;});
  let touchMove=null;canvas.addEventListener('touchstart',e=>{if(!state.running)return;const t=e.changedTouches[0];touchMove={x:t.clientX,y:t.clientY,id:t.identifier};},{passive:true});canvas.addEventListener('touchmove',e=>{if(!touchMove)return;const t=[...e.changedTouches].find(a=>a.identifier===touchMove.id);if(!t)return;const dx=t.clientX-touchMove.x,dy=t.clientY-touchMove.y;if(Math.abs(dx)>9)state.keys[dx>0?'add':'delete'](dx>0?'d':'a');if(Math.abs(dy)>9)state.keys[dy>0?'add':'delete'](dy>0?'s':'w');},{passive:true});canvas.addEventListener('touchend',()=>{if(touchMove){state.keys.delete('w');state.keys.delete('a');state.keys.delete('s');state.keys.delete('d');touchMove=null}},{passive:true});
  syncForm();requestAnimationFrame(frame);
})();
