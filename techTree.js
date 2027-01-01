import {AIRCRAFT} from './aircraftData.js';
import {push,pull} from './db.js';
export const sync=done=>pull(d=>{if(d&&(d.t||0)>(save.t||0))Object.assign(save,d);else push(save);done()});
// id: [nation, column (1 fighter, 2 strike), rank, parent, RP, SL]
const T={p51:['USA',1,1,0,0,0],f86:['USA',1,3,'p51',1500,2500],f16:['USA',1,4,'f86',3000,6000],b25:['USA',2,2,0,800,1000],a1:['USA',2,3,'b25',1500,2500],a10:['USA',2,4,'a1',3000,6000],
bf109:['Germany',1,2,0,0,0],ju87:['Germany',2,1,0,0,0],spit:['Britain',1,2,0,0,0],zero:['Japan',1,1,0,0,0],mig15:['USSR',1,3,0,600,800],mig29:['USSR',1,4,'mig15',3000,6000]};
let nation='USA';
const MODS={boost:['New boosters',300],belts:['20mm / AP belts',300],flares:['Extra flares',200],aim9:['Missile upgrade',500]};
let save={rp:0,sl:500,own:['p51','zero','bf109','ju87','spit'],res:null,got:{},mods:{}};
try{Object.assign(save,JSON.parse(localStorage.getItem('vt-save')))}catch{}
const store=()=>{save.t=Date.now();try{localStorage.setItem('vt-save',JSON.stringify(save))}catch{}push(save)};
export function earn(rp,sl){save.sl+=sl;save.rp+=rp;
  if(save.res){save.got[save.res]=(save.got[save.res]||0)+save.rp;save.rp=0}store()}
export function render(el,pick,sel){
  el.innerHTML=`<header>SL ${save.sl} · spare RP ${save.rp}</header>`;
  const tabs=document.createElement('nav');el.append(tabs);
  for(const n of ['USA','Germany','USSR','Britain','Japan']){const t=document.createElement('button');t.textContent=n;t.className=n===nation?'on':'';t.onclick=()=>{nation=n;pick(sel)};tabs.append(t)}
  AIRCRAFT.forEach((a,i)=>{const [nat,c,r,par,rp,sl]=T[a.id];if(nat!==nation)return;const own=save.own.includes(a.id),got=save.got[a.id]||0,open=!par||save.own.includes(par);
    const b=document.createElement('button');b.style.gridArea=`${r+2}/${c}`;b.className=(i===sel?'on ':'')+(own?'':'locked ')+(par?'child':'');
    b.innerHTML=`${a.name}<small>Rank ${['','I','II','III','IV'][r]} · ${own?'Owned':!open?'Locked':got>=rp?`Buy ${sl} SL`:`${save.res===a.id?'Researching':'Research'} ${got}/${rp} RP`}</small>`;
    b.onclick=()=>{if(own)return pick(i);if(!open)return;
      if(got>=rp){if(save.sl>=sl){save.sl-=sl;save.own.push(a.id);save.res=null}}else{save.res=a.id;earn(0,0)}
      store();pick(save.own.includes(a.id)?i:sel)};
    el.append(b)});
  const a=AIRCRAFT[sel],mine=save.mods[a.id]??=[];
  for(const [k,[name,cost]] of Object.entries(MODS)){if(!a.msl&&(k==='flares'||k==='aim9'))continue;
    const b=document.createElement('button');b.textContent=`${name}: ${mine.includes(k)?'fitted':cost+' SL'}`;
    b.onclick=()=>{if(!mine.includes(k)&&save.sl>=cost){save.sl-=cost;mine.push(k);store();pick(sel)}};el.append(b)}
}
export function loadout(a){const m=save.mods[a.id]||[],has=k=>m.includes(k);
  return{...a,acc:a.acc*(has('boost')?1.1:1),guns:a.guns.map(([n,r,v,d])=>[n,r,v,d*(has('belts')?1.25:1)]),msl:a.msl+(has('aim9')?2:0),extraFlares:(a.extraFlares||0)+(has('flares')?20:0)}}
