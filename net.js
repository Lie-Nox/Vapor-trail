import {Peer} from 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm';
import * as THREE from 'three';
import {damage} from './damageModel.js';
const PRE='vaportrail-room-',V=THREE.Vector3;
export function createNet(g){
  let peer,conns=[],host=false,code='',acc=0;const remotes=new Map(),say=t=>document.querySelector('#netmsg').textContent=t;
  const send=(m,skip)=>conns.forEach(c=>c!==skip&&c.open&&c.send(m));
  function wire(c){c.on('open',()=>{conns.push(c);say(host?`Room ${code}: ${conns.length+1} pilots. Take off when ready.`:`Joined ${code}. Take off when ready.`)});
    c.on('data',m=>{if(host)send(m,c);receive(m)});
    c.on('close',()=>{conns=conns.filter(x=>x!==c);say('A pilot disconnected.')})}
  function open(isHost,room){peer?.destroy();conns=[];host=isHost;code=room;say('Connecting…');
    peer=host?new Peer(PRE+code):new Peer();
    peer.on('open',()=>{if(host){say(`Room code: ${code}. Share it, then take off.`);peer.on('connection',wire)}else wire(peer.connect(PRE+code))});
    peer.on('error',e=>{say('Connection failed: '+e.type);code=''})}
  document.querySelector('#host').onclick=()=>open(true,Math.random().toString(36).slice(2,7).toUpperCase());
  document.querySelector('#join').onclick=()=>{const c=document.querySelector('#code').value.trim().toUpperCase();if(c)open(false,c)};
  function receive(m){
    if(!g.playing())return;const me=g.me();
    if(m.t==='h'){if(m.to===peer.id&&!me.dead){damage(me,m.k,m.n);me.last=remotes.get(m.id)}return}
    let p=remotes.get(m.id);
    if(!p||!g.planes().includes(p)){p=g.spawn(m.a,new V(...m.p));Object.assign(p,{remote:true,id:m.id});remotes.set(m.id,p)}
    p.net=m;p.seen=performance.now();p.obj.position.lerp(new V(...m.p),.5);p.vel.fromArray(m.v);p.hp=m.hp;
  }
  return{
    room:()=>code,
    hit(p,k,n){send({t:'h',id:peer.id,to:p.id,k,n})},
    move(p,dt,W){const m=p.net;
      if(performance.now()-p.seen>5000){g.remove(p);remotes.delete(p.id);return}
      if(m.dead){if(!p.dead){p.dead=true;p.obj.visible=false;W.boom(p.obj.position);if(p.byMe)g.killed()}return}
      if(p.dead){p.dead=p.byMe=false;p.obj.visible=true;p.obj.position.fromArray(m.p)}
      p.obj.position.addScaledVector(p.vel,dt);p.obj.quaternion.slerp(new THREE.Quaternion().fromArray(m.q),Math.min(1,dt*12));
      p.speed=p.vel.length();p.throttle=m.th;p.gear=m.gear;p.obj.userData.gear.visible=m.gear;
      if(m.f)W.fire(p,dt);p.ammo.fill(999)},
    tick(dt){if(!code||!g.playing()||(acc+=dt)<.066)return;acc=0;const me=g.me();
      send({t:'s',id:peer.id,a:me.data.id,p:me.obj.position.toArray(),q:me.obj.quaternion.toArray(),v:me.vel.toArray(),hp:me.hp,th:me.throttle,gear:me.gear,f:g.firing(),dead:!!me.dead})}
  };
}
