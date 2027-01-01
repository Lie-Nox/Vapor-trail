import * as THREE from 'three';
import {touchdown} from './airfield.js';
const c=v=>Math.max(-1,Math.min(1,v)), V=THREE.Vector3, inv=new THREE.Quaternion();
// Instructor: turn a wanted world direction into pitch / yaw / roll
export function instructor(p,dir){
  inv.copy(p.obj.quaternion).invert();
  const l=dir.clone().applyQuaternion(inv), u=new V(0,1,0).applyQuaternion(inv);
  const off=Math.acos(c(l.z));
  p.in.pitch=c(l.y*4+(l.z<0&&l.y>=0?1:0));p.in.yaw=c(l.x*3);
  p.in.roll=c(2*(off>.15?Math.atan2(-l.x,l.y):-Math.atan2(u.x,u.y)));
}
export function fly(p,dt){
  const a=p.data,h=p.hp,o=p.obj,alt=o.position.y;
  const rho=Math.exp(-alt/14000), stall=(a.jet?75:45)*(p.flaps?.75:1);
  const s=o.userData.surf;o.userData.gear.visible=p.gear;
  s.al[0].rotation.x=-p.in.roll*.4;s.al[1].rotation.x=p.in.roll*.4;s.el.forEach(e=>e.rotation.x=p.in.pitch*.4);s.rud.rotation.y=-p.in.yaw*.4;
  p.fuel=Math.max(0,p.fuel-(p.throttle*.12+(h.fuel<60?1:0))*dt);
  const auth=Math.min(1,(p.speed/(a.top*.45))**2)*(h.pilot<50?.6:1);
  const turn=a.turn*auth;
  o.rotateX(-p.in.pitch*turn*(.25+.75*h.tail/100)*dt);
  o.rotateY(p.in.yaw*turn*.25*dt);
  const imbalance=((100-h.rw)-(100-h.lw))/100; // + rolls right
  o.rotateZ((p.in.roll*a.roll*auth+imbalance*.9)*dt);
  const f=new V(0,0,1).applyQuaternion(o.quaternion);
  const wep=p.throttle>1;
  p.heat=Math.max(0,p.heat+(wep?7:-5)*dt);
  if(p.heat>100){h.engine-=4*dt;}
  const load=(p.bombs||0)*.05+(p.rk||0)*.01;
  const thrust=1/(1+load)*(p.fuel>0?1:0)*a.acc*p.throttle*(h.engine>0?.25+.75*h.engine/100:0)*(a.jet?.4+.6*rho:rho);
  const parasite=a.acc*rho*(p.speed/a.top)**2*(1+(p.gear?.4:0)+(p.flaps?(a.id==='ju87'?3:.6):0)+load);
  const induced=Math.abs(p.in.pitch)*turn*p.speed*.04;
  p.speed=Math.max(p.wow?0:25,p.speed+(thrust-parasite-induced-9.8*f.y)*dt);
  const y0=o.position.y;
  o.position.addScaledVector(f,p.speed*dt);
  const lift=Math.min(1,(p.speed/stall)**2)*(h.lw+h.rw)/200;
  if(!p.wow)o.position.y-=(1-lift)*40*dt;
  if(!p.wow&&p.speed<stall)o.rotateZ(.6*dt);
  if(!p.wow&&p.speed<stall)o.rotateX((1-p.speed/stall)*.8*dt*Math.sign(new V(0,1,0).applyQuaternion(o.quaternion).y||1));
  p.vel.copy(f).multiplyScalar(p.speed);
  p.g=1+Math.abs(p.in.pitch)*turn*p.speed/9.8;
  p.stalled=!p.wow&&p.speed<stall*1.1;
  touchdown(p,dt,y0,stall);
}
