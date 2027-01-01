import * as THREE from 'three';
export const PARTS={engine:['Engine',0,0,3],lw:['Left wing',3.2,0,.2],pilot:['Pilot',0,.6,1],rw:['Right wing',-3.2,0,.2],fuel:['Fuel',0,0,-1],tail:['Tail',0,.3,-4.3]};
export const newHp=()=>Object.fromEntries(Object.keys(PARTS).map(k=>[k,100]));
const tmp=new THREE.Vector3(),line=new THREE.Line3(),near=new THREE.Vector3();
// which module does the segment a->b pass through?
export function hitTest(p,a,b){
  line.set(a,b);
  line.closestPointToPoint(p.obj.position,true,near);
  if(near.distanceToSquared(p.obj.position)>80)return null;
  let best=null,bd=9;
  for(const k in PARTS){const[,x,y,z]=PARTS[k];
    p.obj.localToWorld(tmp.set(x,y,z));line.closestPointToPoint(tmp,true,near);
    const d=near.distanceToSquared(tmp);if(d<bd){bd=d;best=k}}
  return best;
}
export function damage(p,k,n){p.hp[k]=Math.max(0,p.hp[k]-n/p.data.armor)}
export const isDead=h=>h.pilot<=0||h.fuel<=0||h.lw<=0||h.rw<=0||h.tail<=0;
