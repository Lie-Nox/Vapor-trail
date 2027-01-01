import * as THREE from 'three';
import {damage,PARTS} from './damageModel.js';
export const ENEMY_Z=12000;
export function createBases(scene,W,onKill){
  const V=THREE.Vector3,targets=[],line=new THREE.Line3(),near=new V(),Z=ENEMY_Z;
  const box=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c}));m.position.set(x,y,z);scene.add(m);return m};
  box(60,2,900,0x3d4248,0,13,Z);
  const target=(name,w,h,d,c,x,y,z,hp=300,value=100)=>{const mesh=box(w,h,d,c,x,y,z);
    const dot=new THREE.Points(new THREE.BufferGeometry().setFromPoints([new V(0,h/2+15,0)]),new THREE.PointsMaterial({color:0xff4030,size:8,sizeAttenuation:false,depthTest:false}));
    mesh.add(dot);const t={name,mesh,dot,c,r:Math.max(w,d)*.6,max:hp,hp,value,z};targets.push(t);return t};
  for(const z of [-150,0,150])target('Reinforced hangar',50,22,60,0x8a5a50,90,23,Z+z,600);
  target('Radar tower',14,70,14,0xb04a40,-90,47,Z);
  for(const z of [250,300])target('Fuel depot',26,18,26,0xc9b458,-120,21,Z+z,150).fuel=true;
  for(const z of [-300,0,300])target('Runway',60,1,120,0x55504a,0,14.2,Z+z,400).hard=true;
  const trucks=[0,1,2,3,4].map(i=>target('Convoy truck',6,5,11,0x5c6b3c,-350,15,Z-400+i*40,80,40));
  target('Destroyer',18,16,130,0x6a4c4c,1700,8,Z-1200,500);target('Cargo ship',30,18,150,0x7a5a42,2000,9,Z-1200,400);
  target('Enemy carrier',46,16,300,0x50545c,1850,8,Z-900,1500,200);
  for(const x of [-40,0,40])box(9,1,8,0x9fb0b8,x-110,17,300);
  const guns=[[0,150,0],[0,-100,300],[1,160,Z-250],[1,1850,Z-1350]].map(([team,x,z])=>({team,p:new V(x,20,z),t:0,site:team?target('Flak emplacement',14,8,14,0x44503a,x,16,z,200):null}));
  function hurt(t,n,by){if(t.hp<=0)return;t.hp-=n;if(t.hp>0)return;
    W.boom(t.mesh.position);t.mesh.material.color.set(0x181818);t.mesh.scale.y=.4;t.dot.visible=false;B.tickets-=t.value;if(by.isMe)onKill(t);
    if(t.fuel){for(let i=0;i<5;i++)W.boom(t.mesh.position.clone().add(new V().randomDirection().multiplyScalar(25)));B.splash(t.mesh.position,60,400,by)}}
  let time=0;
  const B={tickets:1000,targets,hurt,
    splash(q,R,n,by){if(by.team)return;for(const t of targets){const d=t.mesh.position.distanceTo(q)-t.r*.6;if(d<R)hurt(t,d<R/2?n:n/2,by)}},
    reset(){B.tickets=1000;targets.forEach(t=>{t.hp=t.max;t.mesh.material.color.set(t.c);t.mesh.scale.y=1;t.dot.visible=true})},
    update(dt,planes){time+=dt;
      trucks.forEach(t=>{if(t.hp>0)t.mesh.position.z=Z-450+(t.z-Z+450+time*8)%700});
      for(const g of guns){if((g.t-=dt)>0||g.site?.hp<=0)continue;g.t=.8;
        const p=planes.find(p=>!p.dead&&p.team!==g.team&&p.obj.position.distanceTo(g.p)<2500);if(!p)continue;
        const at=p.obj.position.clone().add(new V().randomDirection().multiplyScalar(Math.random()*60));
        for(let i=0;i<6;i++)W.puff(at,i?0x222222:0xffb050,3,1,10);
        if(at.distanceTo(p.obj.position)<22)damage(p,Object.keys(PARTS)[Math.random()*6|0],20)}}};
  W.ground=(b,a)=>{if(b.own.team)return false;line.set(a,b.p);
    for(const t of targets){if(t.hp<=0||t.hard)continue;line.closestPointToPoint(t.mesh.position,true,near);
      if(near.distanceTo(t.mesh.position)<t.r){W.puff(near,0xffaa44,2,.2);hurt(t,b.d,b.own);return true}}
    return false};
  return B;
}
