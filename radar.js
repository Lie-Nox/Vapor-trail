const c=document.querySelector('#radar'),x=c.getContext('2d');c.width=c.height=200;
export function drawRadar(me,planes,bases,missiles,target,carrier){
  const q=me.obj.quaternion,h=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y)),s=Math.sin(h),co=Math.cos(h);
  const dot=(p,color,size=7)=>{const dx=p.x-me.obj.position.x,dz=p.z-me.obj.position.z;let u=(-dx*co+dz*s)/80,v=-(dx*s+dz*co)/80;
    const k=Math.min(1,94/Math.hypot(u,v));x.fillStyle=color;x.fillRect(100+u*k-size/2,100+v*k-size/2,size,size)};
  x.clearRect(0,0,200,200);x.fillStyle='#08181fb0';x.strokeStyle='#9fd8c4';x.beginPath();x.arc(100,100,98,0,7);x.fill();x.stroke();
  x.fillStyle='#9fd8c422';x.beginPath();x.moveTo(100,100);x.arc(100,100,98,-2.09,-1.05);x.fill();
  dot({x:0,z:0},'#4ac0ff',12);dot({x:carrier,z:0},'#4ac0ff',9);
  bases.targets.forEach(t=>t.hp>0&&dot(t.mesh.position,'#a4453d',9));
  planes.forEach(p=>p!==me&&!p.dead&&dot(p.obj.position,p.team?'#ff5d5d':'#4ac0ff'));
  if(target&&!target.dead)dot(target.obj.position,'#ffd166',11);
  missiles.forEach(m=>m.t===me&&dot(m.p,Date.now()%300<150?'#fff':'#ff0',10));
  dot(me.obj.position,'#fff',6);
}
