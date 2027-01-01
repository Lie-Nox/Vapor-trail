import * as THREE from 'three';
import {AIRCRAFT,buildPlane} from './aircraftData.js';
import {instructor,fly} from './flightPhysics.js';
import {newHp,damage,isDead,PARTS} from './damageModel.js';
import {createWeapons} from './weapons.js';
import * as snd from './audio.js';
import {createMatch} from './match.js';
import {link} from './db.js';
import {createNet} from './net.js';
import {createOrdnance} from './ordnance.js';
import * as tech from './techTree.js';
import {createBases,ENEMY_Z} from './worldBases.js';
import {drawRadar} from './radar.js';
import {drawCockpit} from './cockpit.js';
import {showEnd,hideEnd,silhouette} from './ui.js';
import {ripples} from './pbrMaterials.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {SimplexNoise} from 'three/addons/math/SimplexNoise.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {AMMO} from './aircraftData.js';
import {buildAirfield,service,surface,CARRIER} from './airfield.js';
import {water} from './pbrMaterials.js';
const $=s=>document.querySelector(s),V=THREE.Vector3,clamp=THREE.MathUtils.clamp;
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,1,60000);
scene.fog=new THREE.FogExp2(0xc9a98c,.00007);
Object.assign(renderer,{toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.15,outputColorSpace:THREE.SRGBColorSpace});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const sunDir=new V().setFromSphericalCoords(1,THREE.MathUtils.degToRad(80),.8);
const sky=new Sky();sky.scale.setScalar(50000);const su=sky.material.uniforms;
su.turbidity.value=5;su.rayleigh.value=2;su.mieCoefficient.value=.005;su.mieDirectionalG.value=.8;su.sunPosition.value.copy(sunDir);
const envScene=new THREE.Scene();envScene.add(sky);scene.environment=new THREE.PMREMGenerator(renderer).fromScene(envScene,0,1,100000).texture;scene.add(sky);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,cam));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.4,.4,.92);composer.addPass(bloom);composer.addPass(new OutputPass());
addEventListener('resize',()=>composer.setSize(innerWidth,innerHeight));composer.setSize(innerWidth,innerHeight);
const resize=()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',resize);resize();
scene.add(new THREE.HemisphereLight(0xbcd4ff,0x443828,.5));const sun=new THREE.DirectionalLight(0xffd2a0,2.5);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:500});sun.shadow.bias=-.001;scene.add(sun,sun.target);
const noise=new SimplexNoise();
function height(x,z){if(Math.hypot(x,z-ENEMY_Z)<900)return 12;if(Math.hypot(x-1850,z-ENEMY_Z+1200)<600)return -40;if(Math.hypot(x,z)<1200)return 12;if(Math.hypot(x-CARRIER,z)<900)return -40;
  let n=0,a=1,f=1/3500;for(let i=0;i<5;i++){n+=a*noise.noise(x*f,z*f);a*=.5;f*=2.1}return Math.max(-40,(n-.25)*600)}
// world: islands rising from the sea, runway island at the origin
const land=new THREE.PlaneGeometry(40000,40000,180,180);land.rotateX(-Math.PI/2);
const lp=land.attributes.position,cols=[],C=new THREE.Color();
for(let i=0;i<lp.count;i++)lp.setY(i,height(lp.getX(i),lp.getZ(i)));
land.computeVertexNormals();
for(let i=0;i<lp.count;i++){const h=lp.getY(i),flatness=land.attributes.normal.getY(i);
  C.set(h<25?0xd8c58f:h>500&&flatness>.7?0xf2f5f7:flatness<.82?0x6d6258:h<220?0x4f8a3e:0x3d6138);cols.push(C.r,C.g,C.b)}
land.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
const ground3d=new THREE.Mesh(land,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,normalMap:ripples(300)}));ground3d.receiveShadow=true;scene.add(ground3d);
const sea=water(sunDir);sea.rotation.x=-Math.PI/2;scene.add(sea);buildAirfield(scene);
const cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d'),gr=cx.createRadialGradient(64,64,5,64,64,64);
gr.addColorStop(0,'#fff');gr.addColorStop(1,'#fff0');cx.fillStyle=gr;cx.fillRect(0,0,128,128);const tex=new THREE.CanvasTexture(cv);
const sprite=(p,s,o,c=0xffffff)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:c,opacity:o,depthWrite:false,fog:true}));m.position.copy(p);m.scale.set(s,s*.55,1);scene.add(m)};
for(let i=0;i<50;i++){const c=new V((Math.random()-.5)*24000,1600+Math.random()*900,(Math.random()-.5)*24000);
  for(let j=0;j<9;j++)sprite(c.clone().add(new V(Math.random()*500,Math.random()*100,Math.random()*500)),500,.55)}

let planes=[],me,target,state='menu',sel=0,score=0,lock=0,beepT=0,msgT=0,lead=true,cockpit=false;
const keys={},aim={y:0,p:0},look={x:0,y:0},stick={x:0,y:0};
const msg=t=>{$('#msg').textContent=t;msgT=2};
const W=createWeapons(scene,(p,by,k,missile,n)=>{p.hitT=2;if(p.remote&&by===me)net.hit(p,k,n||75);if(!p.dead){p.last=by;if(by===me){p.byMe=true;if(!missile)st.hit++}}
  if(by===me&&!p.dead){msg(p.hp[k]<40?'Critical hit: '+PARTS[k][0]:'Hit');score+=10}});
const bases=createBases(scene,W,t=>{score+=300;tech.earn(100,200);msg(t.name+' destroyed +300')});
const net=createNet({playing:()=>state==='play',me:()=>me,planes:()=>planes,firing:()=>!!keys.fire&&!me.dead,
  spawn:(id,at)=>spawn(AIRCRAFT.find(a=>a.id===id),1,at,0),remove:p=>{drop(p);planes.splice(planes.indexOf(p),1)},
  killed:()=>{st.k++;score+=500;tech.earn(150,300);msg('Pilot shot down +500')}});
const match=createMatch(scene,{me:()=>me,planes:()=>planes,bases,spawn,remove:p=>{drop(p);planes.splice(planes.indexOf(p),1)}});
const flatSea=new THREE.Mesh(new THREE.PlaneGeometry(80000,80000),new THREE.MeshStandardMaterial({color:0x1b5f7a,roughness:.35}));flatSea.rotation.x=-Math.PI/2;scene.add(flatSea);
function graphics(v){const hi=v==='high',ratio=v==='low'?1:Math.min(devicePixelRatio,hi?2:1.25);
  renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);bloom.enabled=v!=='low';sun.castShadow=hi;sea.visible=hi;flatSea.visible=!hi;
  document.querySelectorAll('.gfx').forEach(s=>s.value=v);try{localStorage.setItem('vt-gfx',v)}catch{}}
document.querySelectorAll('.gfx').forEach(s=>s.onchange=()=>graphics(s.value));
{let v;try{v=localStorage.getItem('vt-gfx')}catch{}graphics(v||(matchMedia('(pointer:coarse)').matches?'med':'high'))}
let paused=false;
function pause(on){if(state!=='play'||ended)on=false;paused=on;$('#pause').hidden=!on;for(const k in keys)keys[k]=0;if(on)document.exitPointerLock?.();else if(!mobile&&state==='play'&&!ended)renderer.domElement.requestPointerLock?.()?.catch?.(()=>{})}
$('#pbtn').onclick=()=>pause(!paused);$('#resume').onclick=()=>pause(false);$('#quit').onclick=()=>{paused=false;$('#pause').hidden=true;toHangar()};
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!paused&&state==='play'&&!ended&&!me.dead)pause(true)});
$('#pilot').onclick=link;
// only show controls this aircraft actually has
function fit(){const set=(k,on)=>$(`#btns [data-k="${k}"]`).hidden=!on,fixed=me.data.id==='ju87';
  set('Space',me.msl>0);set('KeyR',me.rk>0);set('KeyB',me.bombs>0);set('KeyN',me.bombs>0);set('KeyX',me.flares>0);set('KeyG',!fixed);if(fixed)me.gear=true}
const ord=createOrdnance(scene,W,bases,(x,z)=>surface({x,z})??Math.max(0,height(x,z)));
let bombView=false;
function place(p){p.isMe=true;const s=$('#spawn').value;if(s==='air')return;const sea=s==='sea';
  p.obj.position.set(sea?CARRIER:0,sea?22:16,sea?-130:-520);
  Object.assign(p,{speed:0,throttle:0,gear:true,flaps:true,wow:true,serviced:true,cat:sea});$('#thr').value=0}
function spawn(data,team,pos,yaw){
  const p={data,team,obj:buildPlane(data),hp:newHp(),speed:data.top*.65,vel:new V(),in:{},throttle:.9,heat:0,cool:data.guns.map(()=>0),msl:data.msl,flares:(data.msl?20:0)+(data.extraFlares||0),ammo:[...AMMO[data.id]],fuel:100,gear:false,flaps:false,ft:0,mt:3,hitT:0,g:1};
  p.obj.position.copy(pos);p.obj.rotation.y=yaw;scene.add(p.obj);planes.push(p);
  p.obj.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true});
  p.trails=[5.4,-5.4].map(x=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(240),3));
    const ix=[];for(let i=0;i<39;i++){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}geo.setIndex(ix);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false,side:2}));m.frustumCulled=false;m.visible=false;scene.add(m);return{m,x,pts:[]}});return p;
}
const drop=p=>{scene.remove(p.obj);p.trails.forEach(t=>scene.remove(t.m))};
const reset=()=>{planes.forEach(drop);planes=[];hideEnd();ord.clear();bombView=false;W.clear();target=null};
function hangar(i){sel=i;reset();state='menu';const d=AIRCRAFT[i];spawn(d,0,new V(0,800,0),0);
  tech.render($('#list'),hangar,i);
  $('#info').textContent=`Top ${Math.round(d.top*3.6)} km/h, turn ${d.turn}, roll ${d.roll}, ${d.msl?d.msl+' IR missiles and flares':'guns only'}`}
$('#go').onclick=()=>{
  snd.initAudio();reset();state='play';paused=false;match.start($('#mode').value==='battle'&&!net.room());score=0;ended='';st={k:0,a:0,sh:0,hit:0};cockpit=false;aim.y=aim.p=0;$('#menu').hidden=true;$('#hud').hidden=false;
  const d=AIRCRAFT[sel],n=net.room()?0:$('#mode').value==='battle'?6:+$('#mode').value,era=AIRCRAFT.filter(a=>a.jet===d.jet&&!a.strike);
  bases.reset();me=spawn(tech.loadout(d),0,new V(0,1500,-1500),0);place(me);ord.arm(me);fit();if(net.room())me.obj.position.x+=Math.random()*1500-750;
  for(let i=1;i<n;i++)spawn(era[i%era.length],0,new V(i*120,1200,-i*60),0);
  for(let i=0;i<n;i++)spawn(era[(i+1)%era.length],1,new V(i*150-200,1300,d.jet?4500:2500),Math.PI);
  if(!mobile)renderer.domElement.requestPointerLock?.();
};
let ended='',st={};
const toHangar=()=>{$('#menu').hidden=false;$('#hud').hidden=true;hangar(sel)};
function respawn(){st.sh+=me.shots||0;drop(me);planes.splice(planes.indexOf(me),1);hideEnd();ended='';
  me=spawn(tech.loadout(AIRCRAFT[sel]),0,new V(0,1500,-1500),0);aim.y=aim.p=0;$('#thr').value=90;place(me);ord.arm(me);fit();
  if(!mobile)renderer.domElement.requestPointerLock?.()}
function finish(win){ended=win?'win':'lost';if(win)tech.earn(300,600);for(const k in keys)keys[k]=0;document.exitPointerLock?.();
  const sh=st.sh+(me.shots||0);
  showEnd(win,`Kills ${st.k}, assists ${st.a}, accuracy ${sh?Math.round(st.hit/sh*100):0}%, score ${score} SL`,win?()=>$('#go').onclick():respawn,toHangar)}
const mobile=matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('mobile',mobile);
const press=k=>{keys[k]=1;if(state!=='play')return;
  if(k==='KeyP'||k==='Escape'){pause(!paused);return}if(paused||(k==='KeyG'&&me.data.id==='ju87'))return;
  if(k==='Tab'||k==='KeyT'){const o=me.obj.position,all=planes.filter(p=>p.team&&!p.dead).sort((a,b)=>o.distanceTo(a.obj.position)-o.distanceTo(b.obj.position));
    const cone=all.filter(p=>fwd(me).dot(p.obj.position.clone().sub(o).normalize())>.5),e=cone.length?cone:all;target=e[(e.indexOf(target)+1)%e.length];lock=0}
  if(k==='KeyV')cockpit=!cockpit;if(k==='KeyL')lead=!lead;
  if(!me.dead){if(k==='KeyB'||(k==='Space'&&!me.msl))ord.bomb(me);if(k==='KeyR')ord.rocket(me);if(k==='KeyN')bombView=!bombView}
  if(k==='KeyX'&&me.flares>0){me.flares--;W.flare(me)}
  if(k==='KeyG'&&!me.wow)me.gear=!me.gear;if(k==='KeyF')me.flaps=!me.flaps;
  if(k==='Space'&&me.msl>0){if(lock>1.2){me.msl--;W.missile(me,target)}else msg('No lock')}};
addEventListener('keydown',e=>{if(['Tab','Space'].includes(e.code))e.preventDefault();if(!e.repeat)press(e.code)});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const el=renderer.domElement;
el.addEventListener('mousedown',e=>{if(mobile||state!=='play'||paused)return;if(!document.pointerLockElement)el.requestPointerLock?.();else if(e.button===2)press('Space');else keys.fire=1});
addEventListener('mouseup',()=>keys.fire=0);addEventListener('contextmenu',e=>e.preventDefault());
const turnAim=(dx,dy)=>{aim.y-=dx;aim.p=clamp(aim.p-dy,-1.3,1.3)};
addEventListener('mousemove',e=>{if(!document.pointerLockElement)return;
  if(keys.KeyC){look.x-=e.movementX*.005;look.y+=e.movementY*.004}else turnAim(e.movementX*.0025,e.movementY*.0025)});
// touch: stick steers, dragging the sky looks around
const S=$('#stick'),knob=S.firstChild;
const move=e=>{if(!S.hasPointerCapture(e.pointerId))return;const r=S.getBoundingClientRect();
  stick.x=clamp((e.clientX-r.x-65)/55,-1,1);stick.y=clamp((e.clientY-r.y-65)/55,-1,1);knob.style.transform=`translate(${stick.x*40}px,${stick.y*40}px)`};
S.onpointerdown=e=>{S.setPointerCapture(e.pointerId);move(e)};S.onpointermove=move;
S.onpointerup=S.onpointercancel=()=>{stick.x=stick.y=0;knob.style.transform=''};
const touches={};
el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){el.setPointerCapture(e.pointerId);touches[e.pointerId]=[e.clientX,e.clientY]}});
el.addEventListener('pointermove',e=>{const t=touches[e.pointerId];if(!t)return;const dx=e.clientX-t[0],dy=e.clientY-t[1],k=+$('#sens').value;t[0]=e.clientX;t[1]=e.clientY;
  if(keys.KeyC){look.x-=dx*.008;look.y+=dy*.006}else turnAim(dx*.005*k,dy*.005*k)});
el.addEventListener('lostpointercapture',e=>delete touches[e.pointerId]);
$('#joy').onchange=e=>$('#stick').hidden=!e.target.checked;
document.querySelectorAll('#btns button').forEach(b=>{const k=b.dataset.k;b.onpointerdown=()=>press(k);b.onpointerup=b.onpointercancel=b.onpointerleave=()=>keys[k]=0});
$('#thr').oninput=e=>{if(me)me.throttle=e.target.value/100};

const fwd=p=>new V(0,0,1).applyQuaternion(p.obj.quaternion);
const leadPoint=(s,t)=>{const time=s.obj.position.distanceTo(t.obj.position)/(s.data.guns[0][2]*.9);
  const q=t.obj.position.clone().addScaledVector(t.vel.clone().sub(s.vel),time);q.y+=4.9*time*time;return q};
function ai(p,dt){
  const foes=planes.filter(e=>e.team!==p.team&&!e.dead),pos=p.obj.position;
  const t=foes.sort((a,b)=>a.obj.position.distanceToSquared(pos)-b.obj.position.distanceToSquared(pos))[0];
  let dir=fwd(p);dir.y*=.5;p.throttle=1;
  if(t){const d=pos.distanceTo(t.obj.position);dir=leadPoint(p,t).sub(pos).normalize();
    if(d<300&&p.speed>t.speed+30){dir.y+=.7;p.throttle=.6} // high yo-yo
    if(d<800&&fwd(p).dot(dir)>.995)W.fire(p,dt);
    p.mt-=dt;if(p.msl&&p.mt<0&&d<2500&&fwd(p).dot(dir)>.96){p.msl--;p.mt=8;W.missile(p,t)}}
  if(p.hitT>0)dir=new V(-1,.4,.3).applyQuaternion(p.obj.quaternion); // break turn
  if(p.speed<p.data.top*.35)dir.y=-.4;
  if(pos.y<700&&dir.y<.3)dir.y=.5;
  p.ft-=dt;if(p.flares&&p.ft<0&&W.missiles.some(m=>m.t===p)){p.flares--;p.ft=.7;W.flare(p)}
  instructor(p,dir.normalize());
}
const screen=(el,v)=>{const s=v.clone().project(cam);el.hidden=s.z>1;el.style.left=(s.x+1)*innerWidth/2+'px';el.style.top=(1-s.y)*innerHeight/2+'px'};
function draw(){sky.position.copy(cam.position);sea.material.uniforms.time.value+=.012;composer.render()}
const clock=new THREE.Clock();let time=0;
renderer.setAnimationLoop(()=>{
  let dt=Math.min(clock.getDelta(),.05);time+=dt;if(paused&&!net.room()){snd.engine(me.data.jet,0,false);draw();return}if(state==='play'&&me.dead&&ended!=='win')dt*=.35;
  planes.forEach(p=>(p.obj.userData.props||[p.obj.userData.prop]).forEach(q=>q&&(q.rotation.z+=dt*40)));
  if(state==='menu'){const p=planes[0].obj;p.rotation.y+=dt*.4;cam.position.set(-5,804,22);cam.lookAt(innerWidth>600?5:3,800,0);draw();return}
  const aimDir=new V(Math.sin(aim.y)*Math.cos(aim.p),Math.sin(aim.p),Math.cos(aim.y)*Math.cos(aim.p));
  if(!me.dead){
    turnAim(stick.x*dt*1.6,stick.y*dt*1.4);
    if(keys.KeyW)me.throttle=Math.min(1.1,me.throttle+dt*.5);if(keys.KeyS)me.throttle=Math.max(0,me.throttle-dt*.5);
    instructor(me,aimDir);
    if(keys.KeyA)me.in.roll=-1;if(keys.KeyD)me.in.roll=1;if(keys.KeyQ)me.in.yaw=1;if(keys.KeyE)me.in.yaw=-1;
    if(keys.fire&&!(keys.KeyC&&me.turrets?.length)){const d=W.fire(me,dt);if(d)snd.gunSound(d)}
  }
  for(const p of planes){
    if(p.remote){net.move(p,dt,W);continue}
    if(p.gone)continue;
    if(p.dead){p.speed+=20*dt;p.obj.rotateZ(3*dt);p.obj.position.addScaledVector(p.vel,dt);p.vel.y-=25*dt;W.puff(p.obj.position,0x222222,3,2)}
    else{if(p!==me)ai(p,dt);p.hitT-=dt;fly(p,dt);
      if(p.hp.fuel<60){damage(p,'fuel',3*dt);W.puff(p.obj.position,0xff7a20,1.6,.4)}
      if(p.hp.engine<60)W.puff(p.obj.position,0x333333,1.5,1.5);
      const ground=p.obj.position.y<Math.max(2,height(p.obj.position.x,p.obj.position.z))||p.crash;
      if(ground||isDead(p.hp)){p.dead=true;W.boom(p.obj.position);snd.boomSound();
        match.died(p);if(p===me)p.deadT=0;
        else if(p.team){if(p.last===me){st.k++;score+=500;bases.tickets-=100;tech.earn(150,300);msg('Aircraft destroyed +500')}else if(p.byMe){st.a++;score+=200;tech.earn(60,100);msg('Assist +200')}}}}
    if(p.dead&&p.obj.position.y<Math.max(2,height(p.obj.position.x,p.obj.position.z))){p.gone=true;p.obj.visible=false;W.boom(p.obj.position)}
  }
  net.tick(dt);W.update(dt,planes);match.update(dt);
  ord.update(dt,planes,me,keys.KeyC?{fire:keys.fire,dir:cam.getWorldDirection(new V())}:null);
  let note='';if(!me.dead){note=service(me,dt);
    if(note==='done'){tech.earn(50,100);ord.arm(me);fit();aim.y=aim.p=0;me.throttle=0;$('#thr').value=0;note=''}
    if(me.screech){me.screech=false;snd.screech()}
    if(note){$('#msg').textContent=note;msgT=.1}}
  const foes=planes.filter(p=>p.team);
  const r=match.result();
  if(r){ended='win';match.on=false;for(const k in keys)keys[k]=0;document.exitPointerLock?.();if(r==='win')tech.earn(300,600);
    showEnd(r==='win',`Kills ${st.k}, assists ${st.a}, score ${score} SL`,()=>$('#go').onclick(),toHangar,r==='win'?'Victory':'Defeat')}
  else if(!match.on&&!net.room()&&ended!=='win'&&((foes.length&&foes.every(p=>p.dead))||bases.tickets<=0))finish(true);
  else if(!ended&&me.dead&&me.deadT>.4)finish(false);
  if(!target||target.dead)target=planes.find(p=>p.team&&!p.dead);
  // missile seeker: target in front, seen from its rear
  let seeking=false;
  if(target&&me.msl&&!me.dead){const to=target.obj.position.clone().sub(me.obj.position),d=to.length();to.normalize();
    seeking=d<3500&&fwd(me).dot(to)>.9&&fwd(target).dot(to)>.2;}
  lock=seeking?lock+dt:0;
  if(seeking&&(beepT-=dt)<0){beepT=lock>1.2?.1:.35;snd.beep(lock>1.2?1300:700)}
  // camera
  if(!keys.KeyC&&!keys.look){look.x*=.85;look.y*=.85}
  const view=aimDir.clone().applyAxisAngle(new V(0,1,0),look.x);view.y=clamp(view.y+look.y,-.95,.95);view.normalize();
  me.obj.visible=(me.dead||!cockpit)&&!me.gone;
  if(cockpit){cam.position.copy(me.obj.localToWorld(new V(0,1.3,1.5)))}
  else cam.position.copy(me.obj.position).addScaledVector(view,-28).add(new V(0,7,0));
  if(me.stalled)cam.position.add(new V(Math.random()-.5,Math.random()-.5,0));
  cam.lookAt(cam.position.clone().addScaledVector(view,100));
  if(cockpit&&!me.dead){cam.quaternion.copy(me.obj.quaternion);cam.rotateY(Math.PI+look.x);cam.rotateX(look.y)}
  let hit=null;if(!me.dead&&me.bombs>0)hit=ord.aim(me,0);else ord.hideMarker();
  if(bombView&&hit){me.obj.visible=false;cam.position.copy(me.obj.position).y-=3;cam.lookAt(hit);cam.updateMatrixWorld()}
  if(me.dead){me.deadT+=dt;const f=me.deadT>2&&me.last&&!me.last.dead?me.last:me;
    cam.position.copy(f.obj.position).add(new V(Math.cos(time*.4)*45,14,Math.sin(time*.4)*45));cam.lookAt(f.obj.position)}
  sun.target.position.copy(me.obj.position);sun.position.copy(me.obj.position).addScaledVector(sunDir,200);
  for(const p of planes){p.obj.userData.ab?.forEach(m=>m.visible=!p.dead&&p.throttle>.98);
    for(const t of p.trails){const w=!p.dead&&p.g>4?.25:0;t.pts.unshift([p.obj.localToWorld(new V(t.x,0,-.8)),w]);if(t.pts.length>40)t.pts.pop();
      const a=t.m.geometry.attributes.position;for(let i=0;i<40;i++){const [q,h]=t.pts[i]||t.pts.at(-1);a.setXYZ(i*2,q.x,q.y+h,q.z);a.setXYZ(i*2+1,q.x,q.y-h,q.z)}
      a.needsUpdate=true;t.m.visible=t.pts.some(e=>e[1])}}
  cam.fov=62+me.speed/me.data.top*12+Math.min(me.g,8);if(keys.KeyZ)cam.fov=30;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  screen($('#aim'),me.obj.position.clone().addScaledVector(aimDir,600));
  screen($('#nose'),me.obj.position.clone().addScaledVector(fwd(me),600));
  const t=$('#tgt'),l=$('#lead');
  cam.updateMatrixWorld();
  if(hit)screen($('#ccip'),hit);else $('#ccip').hidden=true;
  if(!me.dead&&me.rk>0)screen($('#rsight'),ord.aim(me,1));else $('#rsight').hidden=true;
  if(target){screen(t,target.obj.position);const d=Math.round(me.obj.position.distanceTo(target.obj.position));
    const size=seeking?Math.max(28,80-lock*40):28;t.style.width=t.style.height=size+'px';
    t.textContent=`${lock>1.2?'LOCK ':''}${target.data.name} ${(d/1000).toFixed(1)} km, closing ${Math.round(me.vel.clone().sub(target.vel).dot(target.obj.position.clone().sub(me.obj.position).normalize())*3.6)} km/h`;screen(l,leadPoint(me,target));if(!lead||d>1500)l.hidden=true}
  else t.hidden=l.hidden=true;
  $('#stats').textContent=`${Math.round(me.speed*3.6)} km/h\nAlt ${Math.round(me.obj.position.y)} m\nThrottle ${me.throttle>1?'WEP':Math.round(me.throttle*100)+'%'}\nHeat ${Math.round(Math.min(me.heat,100))}%\n${me.g.toFixed(1)} G\nAmmo ${me.ammo.join(' / ')}${me.bombs?'\\nBombs '+me.bombs:''}${me.rk?'\\nRockets '+me.rk:''}${me.data.msl?'\\nMissiles '+me.msl:''}${me.flares?'\\nFlares '+me.flares:''}\nFuel ${Math.round(me.fuel)}%\nGear ${me.gear?'down':'up'}, flaps ${me.flaps?'down':'up'}\nRunway ${Math.round(Math.hypot(me.obj.position.x,me.obj.position.z))} m\nCarrier ${Math.round(Math.hypot(me.obj.position.x-CARRIER,me.obj.position.z))} m\nScore ${score}, tickets ${bases.tickets}\nEnemies ${planes.filter(p=>p.team&&!p.dead).length}${W.missiles.some(m=>m.t===me)?'\nMISSILE INBOUND':''}`;
  $('#dmg').innerHTML=silhouette(me.hp);
  if((msgT-=dt)<0&&!me.dead)$('#msg').textContent='';
  if(me.cat){if(!me.wow)me.cat=false;else if(me.throttle>.9)me.speed+=35*dt}
  bases.update(dt,planes);drawRadar(me,planes,bases,W.missiles,target,CARRIER);drawCockpit(me,cockpit&&!me.dead&&!keys.KeyC);
  snd.engine(me.data.jet,me.throttle,!me.dead);
  draw();
});
hangar(0);tech.sync(()=>{if(state==='menu')hangar(sel)});
