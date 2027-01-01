import * as THREE from 'three';
import {damage} from './damageModel.js';
const V=THREE.Vector3,fw=p=>new V(0,0,1).applyQuaternion(p.obj.quaternion);
const TUR={ju87:[[0,1.2,-1.5]],b25:[[0,1.4,-.5],[0,.3,-5.4]]};
export function createOrdnance(scene,W,bases,level){
  let live=[],rings=[];
  const mesh=(g,c)=>new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c}));
  const marker=mesh(new THREE.RingGeometry(12,16,24),0xff3322);marker.rotation.x=-Math.PI/2;marker.material.emissive.set(0xff3322);scene.add(marker);
  const launch=(p,rocket)=>rocket?p.vel.clone().addScaledVector(fw(p),450):p.vel.clone();
  function predict(p,rocket){const q=p.obj.position.clone(),v=launch(p,rocket);
    for(let t=0;t<(rocket?3:40);t+=.05){v.y-=(rocket?3:9.8)*.05;q.addScaledVector(v,.05);if(q.y<=level(q.x,q.z))break}return q}
  function explode(b,planes){const R=b.rocket?20:60,q=b.m.position;
    W.boom(q);if(level(q.x,q.z)<=0)for(let i=0;i<30;i++)W.puff(q.clone().add(new V(0,i,0)),0xeaf6ff,3,1.5,8);
    bases.splash(q,R,b.rocket?160:500,b.own);
    for(const p of planes){const d=p.obj.position.distanceTo(q);if(!p.dead&&(p.team!==b.own.team||p===b.own)&&d<R*1.5)
      ['engine','lw','rw','tail'].forEach(k=>damage(p,k,70*(1-d/(R*1.5))))}
    const r=new THREE.Mesh(new THREE.RingGeometry(.9,1,32),new THREE.MeshBasicMaterial({color:0xffe0b0,transparent:true,side:2}));
    r.rotation.x=-Math.PI/2;r.position.copy(q);r.userData={t:0,R};scene.add(r);rings.push(r)}
  function add(p,rocket){const m=mesh(new THREE.CylinderGeometry(rocket?.12:.3,rocket?.12:.3,rocket?1.6:1.8,8).rotateX(Math.PI/2),0x2c3328);
    m.position.copy(p.obj.position);m.position.y-=1.5;m.quaternion.copy(p.obj.quaternion);scene.add(m);live.push({m,v:launch(p,rocket),rocket,own:p,life:rocket?6:60})}
  return{
    arm(p){const[b,r]=p.data.ord||[0,0],s=document.querySelector('#load').value;
      p.bombs=s==='bombs'?b:s==='mixed'?Math.ceil(b/2):0;p.rk=s==='rockets'?r:s==='mixed'?Math.ceil(r/2):0;
      p.turrets=(TUR[p.data.id]||[]).map(at=>({at,cool:0}));
      p.stores?.forEach(m=>p.obj.remove(m));p.stores=[];
      for(const [n,rocket] of [[p.bombs,0],[p.rk,1]])for(let i=0;i<n;i++){
        const m=mesh(new THREE.CylinderGeometry(rocket?.1:.22,rocket?.1:.22,1.4,8).rotateX(Math.PI/2),rocket?0x99a0a4:0x38432f);
        m.position.set((i%2?-1:1)*(1+(i>>1)*(rocket?.35:.7)),rocket?-.45:-.75,rocket?.2:.9);m.userData={i,rocket};p.obj.add(m);p.stores.push(m)}},
    bomb(p){if(p.bombs>0){p.bombs--;add(p,0);p.bay=2}},
    rocket(p){for(let i=0;i<2&&p.rk>0;i++){p.rk--;add(p,1);live.at(-1).m.position.x+=i*3}},
    clear(){[...live.map(b=>b.m),...rings].forEach(m=>scene.remove(m));live=[];rings=[];marker.visible=false},
    // returns the predicted impact point for the HUD
    aim(p,rocket){const q=predict(p,rocket);if(!rocket){marker.position.copy(q).y+=1;marker.visible=true}return q},
    hideMarker(){marker.visible=false},
    update(dt,planes,me,manual){
      for(const b of live){b.life-=dt;b.v.y-=(b.rocket?3:9.8)*dt;b.m.position.addScaledVector(b.v,dt);b.m.lookAt(b.m.position.clone().add(b.v));
        if(b.rocket)W.puff(b.m.position,0xcccccc,.9,.8,.3);
        const q=b.m.position;
        if(q.y<=level(q.x,q.z)||(b.rocket&&bases.targets.some(t=>t.hp>0&&t.mesh.position.distanceTo(q)<t.r*.7))){explode(b,planes);b.life=0}
        if(b.life<=0)scene.remove(b.m)}
      live=live.filter(b=>b.life>0);
      for(const r of rings){r.userData.t+=dt;r.scale.setScalar(1+r.userData.t*r.userData.R*3);r.material.opacity=Math.max(0,1-r.userData.t*2);if(r.userData.t>.5)scene.remove(r)}
      rings=rings.filter(r=>r.userData.t<=.5);
      for(const p of planes){p.stores?.forEach(m=>m.visible=m.userData.i<(m.userData.rocket?p.rk:p.bombs));
        p.bay=Math.max(0,(p.bay||0)-dt);p.obj.userData.doors?.forEach((d,i)=>d.rotation.z=p.bay?(i?1.4:-1.4):0);
        if(p.dead)continue;
        for(const t of p.turrets||[]){t.cool-=dt;if(t.cool>0)continue;
          const o=p.obj.localToWorld(new V(...t.at));let dir;
          if(p===me&&manual){if(!manual.fire)continue;dir=manual.dir}
          else{const e=planes.find(e=>e.team!==p.team&&!e.dead&&e.obj.position.distanceTo(o)<800&&p.obj.worldToLocal(e.obj.position.clone()).z<0);
            if(!e)continue;dir=e.obj.position.clone().addScaledVector(e.vel.clone().sub(p.vel),e.obj.position.distanceTo(o)/880).sub(o).normalize()}
          t.cool=.12;W.shot(p,o,dir,880,6)}}
    }};
}
