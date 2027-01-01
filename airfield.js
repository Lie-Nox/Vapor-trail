import * as THREE from 'three';
import {newHp} from './damageModel.js';
import {AMMO} from './aircraftData.js';
export const CARRIER=2600;
export const surface=p=>Math.abs(p.x)<30&&Math.abs(p.z)<560?14:Math.abs(p.x-CARRIER)<22&&Math.abs(p.z)<150?20:null;
export function buildAirfield(scene){
  const box=(w,h,d,c,x,y,z,glow)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),glow?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshStandardMaterial({color:c}));m.position.set(x,y,z);scene.add(m)};
  box(60,2,1120,0x3d4248,0,13,0);
  for(let z=-500;z<=500;z+=60)box(1.5,.1,25,0xffffff,0,14.1,z,1);
  for(let z=-800;z<=800;z+=50)for(const x of Math.abs(z)>560?[0]:[-30,30])box(1.5,1.5,1.5,Math.abs(z)>560?0xff4433:0xffd166,x,14.8,z,1);
  for(let z=-200;z<=200;z+=100)box(50,22,60,0x7d8a80,90,23,z);
  box(46,14,310,0x59636b,CARRIER,13,0);box(8,26,30,0x737e86,CARRIER-27,33,20);
  for(const z of [-80,-60,-40,-20])box(42,.3,.6,0x111111,CARRIER,20.1,z);
  box(1,.1,280,0xffd166,CARRIER,20.1,0,1);
}
export function touchdown(p,dt,y0,stall){
  const o=p.obj,pos=o.position,s=surface(pos);
  if(s===null||pos.y>s+2.3||y0<s-1){p.wow=false;return}
  const f=new THREE.Vector3(0,0,1).applyQuaternion(o.quaternion);
  if(!p.wow){
    if(pos.y>s+2)return;
    const up=new THREE.Vector3(0,1,0).applyQuaternion(o.quaternion).y;
    if(!p.gear||(y0-pos.y)/dt>15||up<.85){p.crash=true;return}
    p.wow=p.screech=true;p.wire=pos.x>1000&&pos.z<0;
  }
  if(f.y>.02&&p.speed>stall*1.05){p.wow=false;pos.y=s+2.5;return}
  pos.y=s+2;o.rotation.set(0,Math.atan2(f.x,f.z),0,'YXZ');
  if(f.y>0&&p.speed>stall)o.rotateX(-Math.asin(f.y));
  p.speed=Math.max(0,p.speed-(1.5+(p.throttle<.05?10:0)+(p.wire?45:0))*dt);
  if(p.speed<1)p.wire=false;
}
export function service(p,dt){
  if(!p.wow){p.serviced=false;p.timer=15;return ''}
  if(p.serviced)return 'Ready for takeoff';
  if(p.speed>4.2||p.throttle>.05){p.timer=15;return ''}
  if((p.timer-=dt)>0)return `Repairing & rearming (${Math.ceil(p.timer)}s)`;
  const sea=p.obj.position.x>1000;
  Object.assign(p,{hp:newHp(),ammo:[...AMMO[p.data.id]],msl:p.data.msl,flares:(p.data.msl?20:0)+(p.data.extraFlares||0),fuel:100,heat:0,speed:0,serviced:true,gear:true,flaps:true,wire:false});
  p.obj.position.set(sea?CARRIER:0,sea?22:16,sea?-130:-520);p.obj.rotation.set(0,0,0);
  return 'done';
}
