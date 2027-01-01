import * as THREE from 'three';
import {skin} from './pbrMaterials.js';
export const AMMO={p51:[1880],spit:[240,1400],bf109:[65,600],zero:[200,1000],f86:[1800],mig15:[40,160],f16:[511],mig29:[150],ju87:[500],b25:[1600],a1:[800],a10:[1174]};
// gun: [count, rounds/min, muzzle m/s, damage]
const mg50=[6,800,880,6], h20=[2,650,860,16];
const P=(id,name,jet,top,acc,turn,roll,armor,guns,color,msl=0)=>({id,name,jet,top,acc,turn,roll,armor,guns,color,msl});
export const AIRCRAFT=[
P('p51','P-51D Mustang',0,195,11,.75,2.6,1,[mg50],0xb9c3c9),
P('spit','Spitfire Mk IX',0,185,12,.95,2.2,.9,[h20,[4,1100,740,3]],0x6d7b55),
P('bf109','Bf 109 G-6',0,180,14,.8,2,.9,[[1,600,540,45],[2,900,750,6]],0x808a8f),
P('zero','A6M5 Zero',0,158,11,1.15,2,.55,[h20,[2,900,745,4]],0xcfd6c4),
P('f86','F-86F Sabre',1,305,16,.7,3,1.1,[[6,1100,870,7]],0xd5dde2),
P('mig15','MiG-15bis',1,300,19,.72,2.6,1.15,[[1,400,690,55],[2,600,690,24]],0xaab0ba),
P('f16','F-16C Fighting Falcon',1,480,30,.95,3.6,1.1,[[1,3000,1030,11]],0x8995a3,4),
P('mig29','MiG-29 Fulcrum',1,470,33,.9,3.2,1.25,[[1,1500,870,22]],0x7890a0,4)];
const S=(id,name,jet,top,acc,turn,roll,armor,gun,color,ord,more)=>({...P(id,name,jet,top,acc,turn,roll,armor,[gun],color),strike:true,ord,...more});
AIRCRAFT.push(S('ju87','Ju 87 D-5 Stuka',0,115,9,.8,1.6,1.3,h20,0x5f6b58,[3,0]),S('b25','B-25J Mitchell',0,140,9,.45,1,2,[4,800,880,6],0x5d6142,[4,0]),
  S('a1','A-1H Skyraider',0,155,11,.65,1.7,1.6,[4,650,860,16],0x8b97a3,[3,12]),S('a10','A-10A Thunderbolt II',1,200,14,.7,2,2.2,[1,2400,1000,18],0x737b80,[6,14],{extraFlares:30}));

export function buildPlane(a){
  const g=new THREE.Group(), m=c=>new THREE.MeshStandardMaterial({color:c,metalness:a.jet?.5:.2,roughness:.5,side:2});
  const camo=!a.jet&&a.id!=='zero'&&a.id!=='p51', body=skin(a.color,camo,a.jet?.6:.3,.3), hull=skin(a.color,camo,a.jet?.6:.3,2), dark=m(0x20282e);
  const add=(geo,mat,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o};
  const pts=(a.jet?[[.45,-5],[.8,-2],[.9,1],[.65,4],[.45,6]]:[[.1,-5],[.45,-2.5],[.85,1],[.75,3.5],[.3,4.5]]).map(p=>new THREE.Vector2(...p));
  add(new THREE.LatheGeometry(pts,24),hull).rotation.x=Math.PI/2;
  // flat planform: x = span, y = chord (+ forward)
  const wing=(span,root,tip,sweep,z,y=0)=>{const s=new THREE.Shape();
    [[0,root/2],[span,root/2-sweep],[span,root/2-sweep-tip],[0,-root/2],[-span,root/2-sweep-tip],[-span,root/2-sweep]].forEach(([x,v],i)=>i?s.lineTo(x,v):s.moveTo(x,v));
    const geo=new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false});geo.rotateX(Math.PI/2);return add(geo,body,0,y,z)};
  const swept=a.id==='a10'?.4:a.jet?3:.5, elliptical=a.id==='spit';
  wing(a.id==='zero'?6:5.5,elliptical?3:2.5,elliptical?.6:1.1,swept,.5);
  wing(2.4,1.3,.7,a.jet?1.4:.3,-4.3);
  const fin=s=>{const f=wing(1.1,1.5,.7,a.jet?1.1:.4,-4.4,.6);f.geometry.translate(0,0,0);f.scale.x=.9;f.rotation.z=Math.PI/2;f.position.set(s,1,-4.3)};
  const twin={mig29:1,a10:2.3,b25:2.3}[a.id];twin?(fin(-twin),fin(twin)):fin(0);
  add(new THREE.SphereGeometry(.55,12,8),new THREE.MeshPhysicalMaterial({color:0x66c7e8,metalness:.3,roughness:.05,clearcoat:1,transparent:true,opacity:.6}),0,.7,a.jet?2:.4).scale.z=2.2;
  if(a.jet){
    for(const x of a.id==='a10'?[]:a.id==='mig29'?[-.6,.6]:[0]){
      add(new THREE.ConeGeometry(.38,2,12,1,true),new THREE.MeshBasicMaterial({color:0xff9a3c,transparent:true,opacity:.75}),x,0,-6).rotation.x=-Math.PI/2;
      for(let i=0;i<4;i++)(g.userData.ab??=[]).push(add(new THREE.OctahedronGeometry(.28-i*.05),new THREE.MeshBasicMaterial({color:new THREE.Color(4,2.4,1.5)}),x,0,-6-i*.7))}
    if(a.id==='f16')add(new THREE.BoxGeometry(.9,.6,2.5),dark,0,-.8,1.5);
    else if(a.id!=='mig29')add(new THREE.CircleGeometry(.44,16),dark,0,0,6.02);
  }else{
    const prop=g.userData.prop=new THREE.Group();prop.position.z=4.7;g.add(prop);
    for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.18,1.9,.05),dark);b.rotation.z=i*2.094;b.translateY(.95);prop.add(b)}
    add(new THREE.ConeGeometry(.32,.8,10),dark,0,0,4.8).rotation.x=Math.PI/2;
  }
  const flap=(w,x,y,z,parent=g)=>{const h=new THREE.Group();h.position.set(x,y,z);
    const s=new THREE.Mesh(new THREE.BoxGeometry(w,.1,.5),body);s.position.z=-.25;h.add(s);parent.add(h);return h};
  const span=a.id==='zero'?6:5.5, tz=.5-(elliptical?1.5:1.25)+.72*((elliptical?3:2.5)-swept-(elliptical?.6:1.1));
  const tail=-4.95+.5*(.6-(a.jet?1.4:.3));
  const rud=flap(.9,0,1.2,-5);rud.rotation.order='ZYX';rud.children[0].scale.set(1,14,1);rud.children[0].scale.x=.1;
  g.userData.surf={al:[flap(2,span*.72,-.06,tz),flap(2,-span*.72,-.06,tz)],el:[flap(1.6,1.2,-.06,tail),flap(1.6,-1.2,-.06,tail)],rud};
  const gear=g.userData.gear=new THREE.Group();g.add(gear);gear.visible=false;
  for(const [x,z] of [[1.6,.8],[-1.6,.8],[0,-3.8]]){
    const leg=new THREE.Mesh(new THREE.BoxGeometry(.15,1.5,.15),dark);leg.position.set(x,-1,z);
    const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.3,12),dark);w.rotation.z=Math.PI/2;w.position.set(x,-1.65,z);gear.add(leg,w)}
  if(!a.jet)g.userData.prop.add(new THREE.Mesh(new THREE.CircleGeometry(1.95,24),new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:.18,side:2})));
  const pod=(r,l,x,y,z,mat)=>add(new THREE.CylinderGeometry(r,r*.75,l,14),mat,x,y,z).rotation.x=Math.PI/2;
  const glass=new THREE.MeshPhysicalMaterial({color:0x9fd8ee,transparent:true,opacity:.5,roughness:.05});
  if(a.id==='a10')for(const x of [-1.3,1.3]){pod(.65,2.6,x,.9,-2.6,hull);add(new THREE.CircleGeometry(.5,16),dark,x,.9,-1.29)}
  if(a.id==='b25'){g.userData.prop.visible=false;g.userData.props=[-2.4,2.4].map(x=>{pod(.6,3.2,x,0,1.2,hull);
      const q=g.userData.prop.clone();q.visible=true;q.position.set(x,0,2.95);g.add(q);return q});
    add(new THREE.SphereGeometry(.6,14,10),glass,0,0,4.4).scale.z=1.6;
    g.userData.doors=[-.35,.35].map(x=>add(new THREE.BoxGeometry(.65,.08,2.4),dark,x,-.86,.4))}
  if(a.id==='b25'||a.id==='ju87')for(const [y,z] of a.id==='b25'?[[1,-.5],[.2,-5.2]]:[[.9,-1.2]]){
    add(new THREE.SphereGeometry(.45,12,8),glass,0,y,z);add(new THREE.BoxGeometry(.12,.12,1.4),dark,0,y+.15,z-.8)}
  return g;
}
