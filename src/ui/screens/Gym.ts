import { TEXTS } from '../../data/texts';
import type { StatKey } from '../../data/players';
import type { App } from '../../game/App';
import { gymLevel, workout, reps, buyJump, learnedJump, jumpPrice, type Exercise } from '../../game/Academy';
import { ECONOMY, trainingCost } from '../../game/Economy';
import { train } from '../../game/Shop';
import { button, h } from '../dom';

type Act = (ok:boolean) => void;
const labels = { ...TEXTS.statNames, stamina:'Stamina', energy:'Energy' };
const help = { ...TEXTS.statHelp, stamina:'Whole squad tires more slowly', energy:'Extra recovery during timeouts and set breaks' };

function drill(app:App, key:Exercise, act:Act) {
  const s=app.save.data;
  const total=3+Math.floor(gymLevel(s,key)/4);
  let n=0;
  let start=performance.now();
  let center=.56;
  const pin=h('i');
  const zone=h('b');
  const track=h('div','rep-track',zone,pin);
  const status=h('p','','Hit the gold zone · 0 / '+total);
  const value=()=>1-Math.abs(((performance.now()-start)/880)%2-1);
  let shown=0;
  const update=()=>{
    if (!track.isConnected || track.hidden) return;
    shown=value();
    pin.style.left=shown*100+'%';
    zone.style.left=(center-.115)*100+'%';
    requestAnimationFrame(update);
  };
  const hit=button('Hit',()=>{
    if (Math.abs(shown-center)>.115) {
      status.textContent='Try again · '+n+' / '+total;
      return;
    }
    n++;
    if (n===total) {
      hit.disabled=true;
      act(workout(s,key));
      status.textContent=labels[key]+' +1 · Level '+gymLevel(s,key);
      track.hidden=true;
      return;
    }
    status.textContent='Good! '+n+' / '+total;
    center=n%2 ? .78 : .43;
    shown=0;
    pin.style.left='0%';
    start=performance.now();
  },'primary');
  const modal=h('dialog','gym-modal',h('h2','',labels[key]),status,track,h('div','row',hit,button('Close',()=>modal.close())));
  modal.onclose=()=>modal.remove();
  document.body.append(modal);
  modal.showModal();
  hit.focus();
  update();
}

export function gym(app:App, act:Act) {
  const s=app.save.data;
  const keys:Exercise[]=[...Object.keys(TEXTS.statNames) as StatKey[], 'stamina','energy'];
  const known=learnedJump(s);
  return h('div','list',
    h('div','card sand-card',h('b','','Jump Serve · '+(known?'Learned':(s.practice.jumpServe??0)+' / '+reps('jumpServe'))),
      h('p','','Charge, jump halfway and release in gold. Land three jump serves. Find float serves, feints and smashes in Loadout.'),
      h('div','row',button('Practice serve',()=>app.startTraining('jumpServe'),'primary'),
      known?null:button('Buy 🪙 '+jumpPrice,()=>act(buyJump(s)),'',s.coins<jumpPrice))),
    h('h2','','Gym · Free drills'),
    ...keys.map(k=>{
      const level=gymLevel(s,k);
      const max=level>=ECONOMY.maxStat;
      const bar=h('i');
      bar.style.width=level/ECONOMY.maxStat*100+'%';
      return h('div','stat',h('div','',h('b','',labels[k]+' '+level),h('small','',help[k]),h('div','meter',bar)),
        h('div','row',button(max?'Max':'Train',()=>drill(app,k,act),'primary small',max),
        k==='stamina'||k==='energy'||max?null:button('🪙 '+trainingCost(level),()=>act(train(s,k)),'small',s.coins<trainingCost(level))));
    }));
}
