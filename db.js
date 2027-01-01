const KEY='vt-pilot';
const newId=()=>crypto.randomUUID();
let id;try{id=localStorage.getItem(KEY)||newId();localStorage.setItem(KEY,id)}catch{id=newId()}
const api=()=>'/api/save?id='+id,status=t=>{const e=document.querySelector('#sync');if(e)e.textContent=t};
let timer,ready=false;
export function push(save){if(!ready)return;clearTimeout(timer);timer=setTimeout(()=>fetch(api(),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(save)})
  .then(r=>status(r.ok?'Cloud save on':'Saved on this device only'),()=>status('Saved on this device only')),800)}
export async function pull(apply){try{const r=await fetch(api());if(!r.ok)throw 0;const d=await r.json();ready=true;apply(d);status('Cloud save on')}catch{status('Saved on this device only')}}
export function link(){const v=prompt('Your pilot ID (keep it private). Paste another one to load that save:',id);
  if(v&&v!==id&&/^[0-9a-f-]{36}$/.test(v)){try{localStorage.setItem(KEY,v);localStorage.removeItem('vt-save')}catch{}location.reload()}}
