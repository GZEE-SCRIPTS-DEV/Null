window.addEventListener("error",e=>{const m=document.getElementById("saveInfo");if(m)m.textContent="ERRO AO INICIAR: "+(e.message||"falha no jogo");});
(() => {
"use strict";
const $=id=>document.getElementById(id);
const world=$("world"),ctx=world.getContext("2d"),ascii=$("ascii"),ac=ascii.getContext("2d");
const mini=$("minimap"),mc=mini.getContext("2d");
let W=innerWidth,H=innerHeight,dpr=1,quality="medium",asciiOn=true,scanOn=true,running=false,paused=false,last=0,elapsed=0;
const player={x:0,z:5,hp:100,energy:100,attack:0,dash:0,invul:0};
const camera={x:0,z:5};let enemies=[],particles=[],kills=0,bossSpawned=false;
const keys={},joy={x:0,y:0};let joyActive=false;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let rocks=[],pillars=[],trees=[],glyphs=[];
function resize(){dpr=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;for(const c of [world,ascii]){c.width=Math.floor(W*dpr);c.height=Math.floor(H*dpr);c.style.width=W+"px";c.style.height=H+"px";c.getContext("2d").setTransform(dpr,0,0,dpr,0,0)}}
addEventListener("resize",resize);resize();
function buildWorld(){rocks=[];pillars=[];trees=[];glyphs=[];
 for(let i=0;i<48;i++){let x=rand(-24,24),z=rand(-38,18);if(Math.abs(x)<5&&z<1&&z>-20)continue;if(i%3===0)pillars.push({x,z,h:rand(2.5,7),w:rand(.8,1.6)});else rocks.push({x,z,r:rand(.5,1.8)})}
 for(let i=0;i<32;i++){let x=rand(-26,26),z=rand(-40,16);if(Math.abs(x)<6&&z>-20)continue;trees.push({x,z,h:rand(3,8),lean:rand(-.5,.5)})}
 for(let i=0;i<120;i++)glyphs.push({x:rand(-32,32),z:rand(-40,20),ch:["0","1","×","+","∴","╳","░"][i%7],phase:rand(0,6)});
}
function spawn(x,z,big=false){enemies.push({x,z,hp:big?28:7,big,phase:rand(0,6),hit:0})}
function resetWorld(){player.x=0;player.z=5;player.hp=100;player.energy=100;kills=0;bossSpawned=false;enemies=[];particles=[];for(let i=0;i<8;i++)spawn(rand(-13,13),rand(-25,-7));updateHUD();saveGame()}
function project(x,y,z){let dx=x-camera.x,dz=z-camera.z,depth=dz+15,scale=Math.min(W,H)*1.12/(depth+7);return{x:W/2+dx*scale*.86,y:H*.55+(y-1.8)*scale+dz*scale*.30,scale}}
function line(p,q,color,width=1){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function polygon(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function drawBox(x,z,w,d,h){let p=[project(x-w/2,0,z-d/2),project(x+w/2,0,z-d/2),project(x+w/2,0,z+d/2),project(x-w/2,0,z+d/2)],t=p.map(q=>({x:q.x,y:q.y-h*q.scale}));polygon([p[0],p[1],t[1],t[0]],"#252c29","#8c655355");polygon([p[1],p[2],t[2],t[1]],"#171e1d","#8c655355");polygon(t,"#44443b","#c4a28b88")}
function drawActor(x,z,big=false,isPlayer=false,hit=false){let p=project(x,0,z),k=big?1.8:1,sc=p.scale*k,bh=68*sc,w=17*sc;if(p.y>H+200||p.y<-300)return;
 ctx.save();ctx.translate(p.x,p.y);ctx.shadowBlur=big?22:12;ctx.shadowColor=hit?"#fff":"#d85e42";ctx.fillStyle=hit?"#fff":isPlayer?"#555e5c":big?"#5b2525":"#303637";ctx.strokeStyle=isPlayer?"#c7c6b6":"#b36c54";ctx.lineWidth=Math.max(1,1.5*sc);
 ctx.beginPath();ctx.moveTo(-w*.65,-bh*.55);ctx.lineTo(-w*.8,-bh*.9);ctx.lineTo(0,-bh-14*sc);ctx.lineTo(w*.8,-bh*.9);ctx.lineTo(w*.65,-bh*.55);ctx.lineTo(w*.55,-bh*.08);ctx.lineTo(-w*.55,-bh*.08);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle="#8e9388";ctx.fillRect(-w*.42,-bh*.51,w*.84,bh*.27);ctx.fillStyle="#e78a62";ctx.fillRect(-w*.35,-bh*.83,w*.22,Math.max(1,2*sc));ctx.fillRect(w*.12,-bh*.83,w*.22,Math.max(1,2*sc));
 line({x:-w*.65,y:-bh*.48},{x:-w*1.15,y:-bh*.12},"#a36c59",Math.max(1,3*sc));line({x:w*.65,y:-bh*.48},{x:w*1.15,y:-bh*.12},"#a36c59",Math.max(1,3*sc));line({x:-w*.32,y:-bh*.1},{x:-w*.45,y:0},"#92938a",Math.max(1,4*sc));line({x:w*.32,y:-bh*.1},{x:w*.45,y:0},"#92938a",Math.max(1,4*sc));
 if(isPlayer&&player.attack>0){ctx.strokeStyle="#e6a276";ctx.lineWidth=3*sc;ctx.beginPath();ctx.arc(0,-bh*.45,48*sc,-1.3,1.1);ctx.stroke()}ctx.restore();
 if(!isPlayer){let m=enemies.find(e=>e.x===x&&e.z===z),bw=(big?62:34)*sc;ctx.fillStyle="#211719";ctx.fillRect(p.x-bw/2,p.y-bh-24*sc,bw,3*sc);ctx.fillStyle="#d45a45";ctx.fillRect(p.x-bw/2,p.y-bh-24*sc,bw*clamp((m?.hp||0)/(big?28:7),0,1),3*sc)}
}
function notify(t){const el=$("message");el.textContent=t;el.style.opacity=1;clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.style.opacity=0,1700)}
function burst(x,y,color,count=12){for(let i=0;i<count;i++)particles.push({x,y,vx:rand(-2.5,2.5),vy:rand(-3,1),life:rand(15,35),color})}
function attack(){if(!running||paused||player.attack>0)return;player.attack=.35;player.energy=Math.max(0,player.energy-5);let hit=false;
 enemies.forEach(e=>{if(Math.hypot(e.x-player.x,e.z-player.z)<3.6){e.hp-=e.big?3:7;e.hit=.2;hit=true;let p=project(e.x,0,e.z);burst(p.x,p.y-30,"#e98a62",12)}});
 enemies=enemies.filter(e=>{if(e.hp<=0){kills++;let p=project(e.x,0,e.z);burst(p.x,p.y-35,"#e5a36c",22);return false}return true});
 if(kills>=5&&!bossSpawned){bossSpawned=true;spawn(player.x+5,player.z-7,true);notify("THE WARDEN HAS AWAKENED")}else if(hit)notify("ENTITY DISCONNECTED");updateHUD();saveGame()}
function dash(){if(!running||paused||player.energy<20||player.dash>0)return;player.energy-=20;player.dash=.23;player.invul=.4}
function updateHUD(){$("hpValue").textContent=Math.ceil(player.hp);$("hpBar").style.width=player.hp+"%";$("energyValue").textContent=Math.floor(player.energy);$("energyBar").style.width=player.energy+"%";$("fragmentValue").textContent=Math.min(kills,5)+" / 5"}
function update(dt){elapsed+=dt;let mx=(keys.a||keys.arrowleft?-1:0)+(keys.d||keys.arrowright?1:0)+joy.x,my=(keys.w||keys.arrowup?-1:0)+(keys.s||keys.arrowdown?1:0)+joy.y,l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}
 const speed=player.dash>0?12:4.3;player.x=clamp(player.x+mx*speed*dt,-27,27);player.z=clamp(player.z+my*speed*dt,-39,19);
 if(player.dash>0)player.dash-=dt;if(player.attack>0)player.attack-=dt;if(player.invul>0)player.invul-=dt;player.energy=clamp(player.energy+7*dt,0,100);
 enemies.forEach(e=>{let dx=player.x-e.x,dz=player.z-e.z,d=Math.hypot(dx,dz)||1;if(d<18){e.x+=dx/d*(e.big?1.1:.8)*dt;e.z+=dz/d*(e.big?1.1:.8)*dt}if(d<1.45&&player.invul<=0){player.hp-=13*dt;player.invul=.12}});
 camera.x+=(player.x-camera.x)*.08;camera.z+=(player.z-camera.z)*.08;
 if(player.hp<=0){player.hp=100;player.x=0;player.z=5;notify("CONNECTION RESTORED")}
 updateHUD()}
function renderWorld(){ctx.fillStyle="#080a09";ctx.fillRect(0,0,W,H);let g=ctx.createRadialGradient(W*.52,H*.45,10,W*.52,H*.45,Math.max(W,H)*.75);g.addColorStop(0,"#24201a");g.addColorStop(.5,"#101312");g.addColorStop(1,"#020304");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let z=-42;z<25;z+=2)line(project(-34,0,z),project(34,0,z),"#6c655322");for(let x=-32;x<=32;x+=2)line(project(x,0,-42),project(x,0,25),"#6c655322");
 let skull=project(12,6,-27);ctx.globalAlpha=.25;ctx.strokeStyle="#b7654f";ctx.beginPath();ctx.ellipse(skull.x,skull.y,40*skull.scale,54*skull.scale,.1,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(skull.x-24*skull.scale,skull.y+10*skull.scale);ctx.lineTo(skull.x+24*skull.scale,skull.y+10*skull.scale);ctx.stroke();ctx.globalAlpha=1;
 const objects=[...pillars.map(o=>({...o,type:"p"})),...rocks.map(o=>({...o,type:"r"})),...trees.map(o=>({...o,type:"t"}))].sort((a,b)=>a.z-b.z);
 objects.forEach(o=>{let p=project(o.x,0,o.z);if(p.x<-150||p.x>W+150||p.y<-250||p.y>H+150)return;if(o.type==="p")drawBox(o.x,o.z,o.w,o.w,o.h);else if(o.type==="r"){ctx.fillStyle="#2d3430";ctx.strokeStyle="#71695b";ctx.beginPath();ctx.moveTo(p.x-o.r*p.scale,p.y);ctx.lineTo(p.x-o.r*.5*p.scale,p.y-o.r*1.1*p.scale);ctx.lineTo(p.x+o.r*.7*p.scale,p.y-o.r*.8*p.scale);ctx.lineTo(p.x+o.r*p.scale,p.y);ctx.closePath();ctx.fill();ctx.stroke()}else{let h=o.h*p.scale;ctx.strokeStyle="#303b34";ctx.lineWidth=Math.max(2,4*p.scale);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+o.lean*h*.4,p.y-h);ctx.stroke();for(let b=0;b<3;b++){ctx.beginPath();ctx.moveTo(p.x+o.lean*h*.2,p.y-h*(.45+b*.12));ctx.lineTo(p.x+(b-1)*h*.22,p.y-h*(.7+b*.1));ctx.stroke()}}});
 glyphs.forEach(b=>{let p=project(b.x,1.4+Math.sin(elapsed*1.3+b.phase)*.5,b.z);if(p.x<0||p.x>W||p.y<0||p.y>H)return;ctx.globalAlpha=.14;ctx.fillStyle="#c66c50";ctx.font=Math.max(7,8*p.scale)+"px monospace";ctx.fillText(b.ch,p.x,p.y);ctx.globalAlpha=1});
 for(let i=0;i<7;i++)drawBox(0,-23+i*.72,7-i*.45,1,.25);
 let bp=project(0,2,-27);ctx.globalAlpha=.7;ctx.shadowColor="#df794c";ctx.shadowBlur=22;ctx.fillStyle="#e58b51";ctx.beginPath();ctx.ellipse(bp.x,bp.y,9*bp.scale,18*bp.scale,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1;
 const actors=enemies.map(e=>({x:e.x,z:e.z,e}));actors.push({x:player.x,z:player.z,player:true});actors.sort((a,b)=>a.z-b.z);actors.forEach(o=>drawActor(o.x,o.z,o.e?.big||false,!!o.player,o.e?.hit>0))}
function renderASCII(){const step=quality==="low"?9:quality==="high"?4:6,sw=Math.ceil(W/step),sh=Math.ceil(H/step);const small=document.createElement("canvas");small.width=sw;small.height=sh;const sc=small.getContext("2d",{willReadFrequently:true});sc.drawImage(world,0,0,sw,sh);const data=sc.getImageData(0,0,sw,sh).data;ac.clearRect(0,0,W,H);if(!asciiOn){ac.drawImage(world,0,0,W,H);return}const chars=" .,:;+=xX$#@";for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const i=(y*sw+x)*4,r=data[i],gg=data[i+1],b=data[i+2],lum=(r*.3+gg*.55+b*.15)/255;if(lum<.055)continue;ac.globalAlpha=.36+lum*.62;ac.fillStyle=r>gg*1.25?"#d18a69":lum>.62?"#c0c5b8":"#77837a";ac.font=(step+1)+"px monospace";ac.fillText(chars[Math.min(chars.length-1,Math.floor(lum*(chars.length-1)))],x*step,y*step)}ac.globalAlpha=1}
function renderMini(){mc.fillStyle="#070a09";mc.fillRect(0,0,128,128);mc.strokeStyle="#7d7668";mc.strokeRect(1,1,126,126);mc.fillStyle="#d6a078";mc.fillRect(62+player.x*1.2,62+player.z*1.2,5,5);enemies.forEach(e=>{mc.fillStyle=e.big?"#fa493b":"#bd7760";mc.fillRect(62+e.x*1.2,62+e.z*1.2,4,4)})}
function loop(now){if(!running||paused)return;const dt=Math.min(.04,(now-last)/1000||.016);last=now;update(dt);renderWorld();renderASCII();renderMini();requestAnimationFrame(loop)}
function saveGame(){try{localStorage.setItem("null-sector-save",JSON.stringify({x:player.x,z:player.z,hp:player.hp,energy:player.energy,kills,bossSpawned}))}catch(e){}}
function loadGame(){try{const d=JSON.parse(localStorage.getItem("null-sector-save")||"null");if(!d)return false;player.x=clamp(Number(d.x)||0,-27,27);player.z=clamp(Number(d.z)||5,-39,19);player.hp=clamp(Number(d.hp)||100,1,100);player.energy=clamp(Number(d.energy)||100,0,100);kills=Number(d.kills)||0;bossSpawned=!!d.bossSpawned;enemies=[];for(let i=0;i<Math.max(2,8-kills);i++)spawn(rand(-13,13),rand(-25,-7));if(bossSpawned)spawn(player.x+5,player.z-7,true);updateHUD();return true}catch(e){return false}}
function start(continuing){if(continuing){if(!loadGame())resetWorld()}else resetWorld();$("menu").classList.add("hidden");$("settings").classList.add("hidden");$("pause").classList.add("hidden");$("hud").classList.remove("hidden");$("mobileControls").classList.remove("hidden");running=true;paused=false;last=performance.now();requestAnimationFrame(loop)}
function pause(){if(!running||paused)return;paused=true;saveGame();$("pause").classList.remove("hidden")}
function resume(){if(!running)return;paused=false;$("pause").classList.add("hidden");last=performance.now();requestAnimationFrame(loop)}
addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;if(e.code==="Space"){e.preventDefault();attack()}if(e.key==="Shift")dash();if(e.key==="Escape"){if(paused)resume();else pause()}});addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
const pad=$("joystick"),nub=$("joystickNub");pad.onpointerdown=e=>{joyActive=true;pad.setPointerCapture(e.pointerId);moveJoy(e)};pad.onpointermove=e=>{if(joyActive)moveJoy(e)};pad.onpointerup=pad.onpointercancel=()=>{joyActive=false;joy.x=joy.y=0;nub.style.transform="translate(0,0)"};
function moveJoy(e){const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy),v=Math.min(1,l/42);joy.x=dx/(l||1)*v;joy.y=dy/(l||1)*v;nub.style.transform=`translate(${joy.x*34}px,${joy.y*34}px)`}

// Bind menu actions through delegation so taps work even if individual controls are recreated.
document.addEventListener("click",e=>{
 const button=e.target.closest("button"); if(!button)return;
 switch(button.id){
  case "newGame": start(false); break;
  case "continueGame": start(true); break;
  case "openSettings": $("settings").classList.remove("hidden"); break;
  case "backSettings": $("settings").classList.add("hidden"); break;
  case "resume": resume(); break;
  case "saveQuit":
   saveGame();running=false;paused=false;
   $("pause").classList.add("hidden");$("hud").classList.add("hidden");
   $("mobileControls").classList.add("hidden");$("menu").classList.remove("hidden");
   $("saveInfo").textContent="PROGRESSO SALVO LOCALMENTE";break;
  case "pauseButton": pause(); break;
 }
},true);
$("attackButton").addEventListener("pointerdown",e=>{e.preventDefault();attack()});
$("dashButton").addEventListener("pointerdown",e=>{e.preventDefault();dash()});
$("quality").addEventListener("change",e=>quality=e.target.value);
$("asciiToggle").addEventListener("change",e=>asciiOn=e.target.checked);
$("scanToggle").addEventListener("change",e=>document.querySelector(".scanlines").style.display=e.target.checked?"block":"none");
let hasSave=false;try{hasSave=!!localStorage.getItem("null-sector-save")}catch(e){}
$("saveInfo").textContent=hasSave?"PROGRESSO LOCAL ENCONTRADO":"NENHUM PROGRESSO SALVO";
$("continueGame").disabled=!hasSave;if(!hasSave)$("continueGame").style.opacity=".4";
buildWorld();renderWorld();renderASCII();
})();