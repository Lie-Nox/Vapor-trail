import * as THREE from 'three';
const c=document.querySelector('#cock'),x=c.getContext('2d');
export function drawCockpit(me,on){
  c.hidden=!on;if(!on)return;
  const W=c.width=innerWidth,H=c.height=innerHeight,r=Math.min(W/13,H/9),jet=me.data.jet;
  const f=new THREE.Vector3(0,0,1).applyQuaternion(me.obj.quaternion),e=new THREE.Euler().setFromQuaternion(me.obj.quaternion,'YXZ');
  const pitch=Math.asin(f.y),roll=e.z,head=(360-THREE.MathUtils.radToDeg(Math.atan2(f.x,f.z)))%360;
  const line=(a,b,d,g)=>{x.beginPath();x.moveTo(a,b);x.lineTo(d,g);x.stroke()};
  // canopy frame and cowl
  x.strokeStyle='#141a1d';x.lineWidth=r*.35;line(W*.12,H,W*.25,0);line(W*.88,H,W*.75,0);line(0,H*.07,W,H*.07);
  x.fillStyle=jet?'#20282d':'#2b2a22';x.beginPath();x.moveTo(0,H);x.lineTo(0,H*.8);x.quadraticCurveTo(W/2,H*.56,W,H*.8);x.lineTo(W,H);x.fill();
  // collimated sight and pitch ladder
  x.strokeStyle=x.fillStyle='#6cff8a';x.lineWidth=1.5;
  x.beginPath();x.arc(W/2,H/2,r*.55,0,7);x.stroke();line(W/2-r,H/2,W/2-r*.2,H/2);line(W/2+r*.2,H/2,W/2+r,H/2);line(W/2,H/2+r*.2,W/2,H/2+r*.6);
  if(jet){x.save();x.translate(W/2,H/2);x.rotate(-roll);
    for(let a=-60;a<=60;a+=10){const y=(pitch*57.3-a)*H/90;if(Math.abs(y)<H*.25){line(-r*2,y,-r,y);line(r,y,r*2,y);x.fillText(a,r*2+4,y)}}x.restore()}
  // gauges
  const dial=(i,label,val,max)=>{const cx=W/2+(i-2)*r*2.2,cy=H-r*1.15;x.fillStyle='#07090a';x.strokeStyle='#8a949a';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.stroke();
    x.fillStyle='#eee';x.textAlign='center';x.fillText(label,cx,cy+r*.5);x.fillText(Math.round(val),cx,cy+r*.75);
    const a=val/max*5-4;x.strokeStyle='#ffd166';x.lineWidth=2;line(cx,cy,cx+Math.cos(a)*r*.85,cy+Math.sin(a)*r*.85);return[cx,cy]};
  x.font=`${r*.24}px monospace`;
  dial(0,'KM/H',me.speed*3.6,me.data.top*4.5);dial(1,'ALT m',me.obj.position.y,6000);
  const [hx,hy]=dial(2,'',0,1);x.save();x.beginPath();x.arc(hx,hy,r*.95,0,7);x.clip();x.translate(hx,hy);x.rotate(-roll);
  const off=pitch*r*1.6;x.fillStyle='#3b84c4';x.fillRect(-2*r,-2*r,4*r,2*r+off);x.fillStyle='#7a5530';x.fillRect(-2*r,off,4*r,3*r);x.restore();
  x.strokeStyle='#ffd166';line(hx-r*.5,hy,hx+r*.5,hy);
  dial(3,'HDG',head,360);dial(4,'V/S m/s',me.vel.y,150);
  // stick and throttle follow inputs
  x.strokeStyle='#0c0f10';x.lineWidth=r*.25;line(W*.8,H,W*.8+(me.in.roll||0)*r,H-r*1.5+(me.in.pitch||0)*r*.5);
  line(W*.18,H,W*.18,H-r*(.4+me.throttle));
}
