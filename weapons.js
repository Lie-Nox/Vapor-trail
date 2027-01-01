import * as THREE from 'three';
import {hitTest,damage} from './damageModel.js';
const V=THREE.Vector3,M=new THREE.Object3D(),col=new THREE.Color(),Z=new V(0,0,1);
function pool(scene,geo,n){
  const mesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial(),n);mesh.frustumCulled=false;scene.add(mesh);if(n===700)mesh.material.color.setScalar(3);
  const items=Array.from({length:n},()=>({life:0,p:new V(),v:new V(),s:1,c:0}));let i=0;
  return{mesh,items,get(){return items[i=(i+1)%n]},
    draw(){items.forEach((b,j)=>{M.position.copy(b.p);if(b.v.lengthSq())M.quaternion.setFromUnitVectors(Z,M.scale.copy(b.v).normalize());
      M.scale.setScalar(b.life>0?b.s:0);M.updateMatrix();mesh.setMatrixAt(j,M.matrix);mesh.setColorAt(j,col.set(b.c))});
      mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}};
}
export function createWeapons(scene,onHit){
  const shots=pool(scene,new THREE.BoxGeometry(.25,.25,7),700), fx=pool(scene,new THREE.IcosahedronGeometry(1,0),900);
  let missiles=[],flares=[];
  const puff=(p,c,s,life,spread=2)=>{const f=fx.get();f.g=0;f.p.copy(p);f.v.set(0,0,0);f.c=c;f.s=s;f.life=life;f.p.x+=(Math.random()-.5)*spread;f.p.y+=(Math.random()-.5)*spread};
  return{puff,get missiles(){return missiles},
  boom(p){for(let i=0;i<40;i++)puff(p,i%3?0xff8a30:0x333333,2+Math.random()*3,.5+Math.random(),18);
    for(let i=0;i<24;i++){const f=fx.get();f.g=1;f.p.copy(p);f.v.set(Math.random()-.5,Math.random()*.8,Math.random()-.5).multiplyScalar(70);f.c=i%4?0x222222:0xffa040;f.s=.7;f.life=3}},
  clear(){missiles=[];flares=[];[...shots.items,...fx.items].forEach(b=>b.life=0)},
  fire(pl,dt){
    const q=pl.obj.quaternion;let fired=0;
    pl.data.guns.forEach(([n,rpm,mv,dmg],g)=>{
      if((pl.cool[g]-=dt)>0||pl.ammo[g]<=0)return;pl.ammo[g]-=n;pl.cool[g]=60/rpm;fired=Math.max(fired,dmg);
      for(let i=0;i<Math.min(n,2);i++){pl.shots=(pl.shots||0)+1;const b=shots.get(), x=(n>1?(i?-2:2):0)*(g+1)*.8;
        pl.obj.localToWorld(b.p.set(x,0,x?2:6));
        b.v.set((-x/300)+(Math.random()-.5)*.008,(Math.random()-.5)*.008,1).applyQuaternion(q).multiplyScalar(mv).add(pl.vel);
        b.life=2;b.c=pl.team?0xff6a4a:0xffe27a;b.s=1;b.own=pl;b.d=dmg*Math.max(1,n/2)}
    });return fired;
  },
  shot(pl,at,dir,mv,dmg){const b=shots.get();b.p.copy(at);b.v.copy(dir).multiplyScalar(mv).add(pl.vel);b.life=1.2;b.c=0xffe27a;b.s=1;b.own=pl;b.d=dmg;pl.shots=(pl.shots||0)+1},
  missile(pl,t){const m={p:pl.obj.position.clone(),v:pl.vel.clone(),t,own:pl,life:10};missiles.push(m)},
  flare(pl){const f={p:pl.obj.position.clone(),v:pl.vel.clone().multiplyScalar(.5),life:3};flares.push(f);
    for(const m of missiles)if(m.t===pl&&Math.random()<.65)m.t={obj:{position:f.p},decoy:1}},
  update(dt,planes){
    for(const b of shots.items){if(b.life<=0)continue;b.life-=dt;const a=b.p.clone();
      b.v.y-=9.8*dt;b.v.multiplyScalar(1-.18*dt);b.p.addScaledVector(b.v,dt);
      for(const p of planes){if(p.dead||p.team===b.own.team)continue;const k=hitTest(p,a,b.p);
        if(k){if(!b.own.remote)damage(p,k,b.d);b.life=0;puff(b.p,0xffdd88,1.5,.15);if(!b.own.remote)onHit(p,b.own,k,false,b.d);break}}
      if(b.life>0&&this.ground?.(b,a))b.life=0}
    for(const f of flares){f.life-=dt;f.v.y-=30*dt;f.p.addScaledVector(f.v,dt);puff(f.p,0xfff3b0,1.2,.5)}
    for(const m of missiles){m.life-=dt;const want=m.t.obj.position.clone().sub(m.p),d=want.length();
      const s=Math.min(750,m.v.length()+250*dt);
      m.v.normalize().lerp(want.normalize(),Math.min(1,2.2*dt)).normalize().multiplyScalar(s);m.p.addScaledVector(m.v,dt);
      puff(m.p,0xdddddd,1.3,1.2,.5);
      if(d<18){m.life=0;this.boom(m.p);if(!m.t.decoy&&!m.t.dead){['engine','tail','fuel'].forEach(k=>damage(m.t,k,75));onHit(m.t,m.own,'engine',true)}}}
    missiles=missiles.filter(m=>m.life>0);flares=flares.filter(f=>f.life>0);
    for(const f of fx.items)if(f.life>0){f.life-=dt;if(f.g){f.v.y-=30*dt;f.p.addScaledVector(f.v,dt)}else f.s*=1+.4*dt}
    fx.draw();shots.draw();
  }};
}
