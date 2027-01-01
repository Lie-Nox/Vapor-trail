const end=document.querySelector('#end'),hud=document.querySelector('#hud');
export function showEnd(win,rows,again,hangar){
  end.className=win?'win':'lost';hud.classList.add('over');
  end.innerHTML=`<h2>${win?'Victory: mission accomplished':'Aircraft destroyed'}</h2><p>${rows}</p><button>${win?'Play again':'Respawn'}</button><button>Return to hangar</button>`;
  const [a,b]=end.querySelectorAll('button');a.onclick=again;b.onclick=hangar;end.hidden=false;
}
export function hideEnd(){end.hidden=true;hud.classList.remove('over')}
const col=h=>h>85?'#9fd8c4':h>60?'#ffe14d':h>30?'#ff9a2e':h>0?'#f0413b':'#222';
export const silhouette=h=>`<svg viewBox="0 0 100 100" aria-label="Damage">
<path fill="${col(h.engine)}" d="M50 4L57 14V34H43V14Z"/><path fill="${col(h.pilot)}" d="M43 35H57V49H43Z"/><path fill="${col(h.fuel)}" d="M43 50H57V72H43Z"/>
<path fill="${col(h.lw)}" d="M42 36L3 56V64L42 56Z"/><path fill="${col(h.rw)}" d="M58 36L97 56V64L58 56Z"/><path fill="${col(h.tail)}" d="M44 73H56L73 90V96H27V90Z"/></svg>`;
