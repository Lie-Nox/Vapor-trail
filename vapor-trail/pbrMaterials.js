import * as THREE from 'three';
import {Water} from 'three/addons/objects/Water.js';
function canvasTex(draw,rep){const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);return t}
export function skin(color,camo,metal,rep){
  const map=canvasTex(x=>{x.fillStyle='#'+new THREE.Color(color).getHexString();x.fillRect(0,0,256,256);
    if(camo){x.fillStyle='#2f3a2699';for(let i=0;i<9;i++){x.beginPath();x.ellipse(Math.random()*256,Math.random()*256,45,22,Math.random()*3,0,7);x.fill()}}
    for(let i=0;i<500;i++){x.fillStyle=`rgba(0,0,0,${Math.random()*.08})`;x.fillRect(Math.random()*256,Math.random()*256,3,9)}
    x.fillStyle=x.strokeStyle='#0006';for(let v=0;v<256;v+=64){x.strokeRect(v,-1,64,258);x.strokeRect(-1,v,258,64);
      for(let u=4;u<256;u+=9){x.fillRect(u,v+3,2,2);x.fillRect(v+3,u,2,2)}}},rep);
  map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.6,metalness:.75,roughness:.3,side:2});
}
export const ripples=rep=>canvasTex(x=>{for(let i=0;i<256;i++)for(let j=0;j<256;j+=2){const a=Math.sin(i*.196+j*.098),b=Math.cos(j*.245-i*.049);
  x.fillStyle=`rgb(${128+a*40},${128+b*40},255)`;x.fillRect(i,j,1,2)}},rep);
export const water=sunDirection=>new Water(new THREE.PlaneGeometry(80000,80000),{textureWidth:512,textureHeight:512,waterNormals:ripples(1),sunDirection,sunColor:0xffd9a0,waterColor:0x0b3a4a,distortionScale:3,fog:true});
