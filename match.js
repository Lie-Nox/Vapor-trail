import * as THREE from 'three';
export function createMatch(scene,g){
  const V=THREE.Vector3,el=document.querySelector('#match'),feed=document.querySelector('#feed');
  const zones=[[-2500,6000],[0,4500],[2500,6500]].map(([x,z],i)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(700,700,2000,32,1,true),
    new THREE.MeshBasicMaterial({transparent:true,opacity:.07,side:2,depthWrite:false}));m.position.set(x,1000,z);scene.add(m);return{m,n:'ABC'[i],v:0,owner:null}});
  const M={on:false,ally:1000,time:600,
    start(on){M.on=on;M.ally=1000;M.time=600;feed.textContent='';el.hidden=!on;zones.forEach(z=>{z.v=0;z.owner=null;z.m.visible=on})},
    died(p){if(!M.on)return;const me=g.me();if(!p.team)M.ally-=100;else if(p.last!==me)g.bases.tickets-=100;
      const who=q=>q===me?'You':q?.data.name||'Terrain';
      const line=document.createElement('div');line.textContent=`${who(p.last)} ▸ ${who(p)}`;feed.prepend(line);setTimeout(()=>line.remove(),6000)},
    update(dt){if(!M.on)return;M.time-=dt;
      for(const z of zones){let n=0;for(const p of g.planes()){const q=p.obj.position;if(!p.dead&&q.y<2000&&Math.hypot(q.x-z.m.position.x,q.z-z.m.position.z)<700)n+=p.team?-1:1}
        z.v=THREE.MathUtils.clamp(z.v+Math.sign(n)*dt*.12,-1,1);if(Math.abs(z.v)===1)z.owner=z.v>0?0:1;else if(z.owner!==null&&(z.owner?z.v>0:z.v<0))z.owner=null;
        z.m.material.color.set(z.owner===null?0xffffff:z.owner?0xff4433:0x33aaff);
        if(z.owner===0)g.bases.tickets-=3*dt;if(z.owner===1)M.ally-=3*dt}
      for(const p of [...g.planes()])if(p.dead&&p!==g.me()&&(p.rt=(p.rt??8)-dt)<=0){g.remove(p);
        g.spawn(p.data,p.team,new V((Math.random()-.5)*2000,1400,p.team?9500:-1500),p.team?Math.PI:0)}
      const s=Math.max(0,M.time|0);
      el.innerHTML=`<b class="us">${Math.max(0,M.ally|0)}</b>${zones.map(z=>`<i class="z${z.owner}">${z.n}</i>`).join('')}<span>${s/60|0}:${String(s%60).padStart(2,'0')}</span><b class="them">${Math.max(0,g.bases.tickets|0)}</b>`},
    result(){if(!M.on)return null;const e=g.bases.tickets;if(e<=0)return'win';if(M.ally<=0)return'loss';if(M.time<=0)return M.ally>=e?'win':'loss';return null}};
  M.start(false);return M;
}
