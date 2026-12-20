import {preview} from 'vite';
import {chromium} from '@playwright/test';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
mkdirSync('smoke',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4196}});
const browser=await chromium.launch({timeout:180000,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});
 p.setDefaultTimeout(120000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('[Spike]')) errors.push(m.text());});
 await p.addInitScript(()=>{if(!localStorage.getItem('spike-awakening-save'))localStorage.setItem('spike-awakening-save',JSON.stringify({version:4,tutorialDone:true,coins:12000}));});
 await p.goto(server.resolvedUrls.local[0]);
 const click=name=>p.getByRole('button',{name,exact:true}).click();
 const shot=async id=>{
   await p.waitForTimeout(350);
   await p.screenshot({path:'smoke/club-'+id+'.png'});
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.content')].every(c=>c.scrollWidth<=c.clientWidth+2)),id);
   console.log(id);
 };
 const go=name=>p.evaluate(n=>window.__debug.app.go(n),name);
 await click('Career');await shot('map');
 await click('Next');await click('Next');await click('Got it');
 await click('Tour map');await shot('atlas');
 await p.getByRole('button',{name:/Back/}).click();
 await click('My club');await shot('grounds');
 await go('shop');await shot('market');await click('Buy card 🪙 320');
 await p.reload();await click('Shop');await click('Draw player · 1 card');await click('Join team');
 await click('Roster');await shot('team');
 await p.getByRole('button',{name:/^Sell ·/}).first().click();await click('Confirm sale');
 assert.equal(await p.evaluate(()=>window.__debug.app.save.data.roster.owned.length),0);
 await click('Shop');await click('Setter');await click('Buy 🪙 500');
 await click('Join team');await click('Roster');
 await p.locator('.reserve').filter({hasText:'Mira'}).getByRole('button',{name:'Play for Ren'}).click();
 assert.equal(await p.evaluate(()=>window.__debug.app.save.data.roster.lineup[0]),'mira');
 await click('Gym');await shot('gym');
 await click('Awards');await shot('badges');
 await click('Loadout');await shot('lessons');
 await p.setViewportSize({width:390,height:844});
 await go('team');await shot('mobile-team');
 await go('shop');await shot('mobile-market');
 await go('career');await shot('mobile-map');
 await click('Continue');await click('PLAY');await shot('match');
 await p.setViewportSize({width:1366,height:768});
 for(const mode of ['Golden Point','Coach','Comeback','Local Duel','Player Career','Draft','Cup','Rookies','Boss Rush','Survival','Classic','Chaos']){
   await go('quick');
   await click('Play '+mode);
   if(mode==='Draft')await click('Start draft');
   if(mode==='Cup')await click('Start cup');
   const state=await p.evaluate(()=>{
     const s=window.__debug.app.session;
     return [s.config.challenge,s.match.players.length,s.match.control.human,s.match.rules.target];
   });
   assert.equal(state[0],mode);
   assert.equal(state[1],12);
   assert.equal(state[2],mode!=='Coach');
   if(mode==='Golden Point'){
     assert.equal(state[3],1);
     await p.evaluate(()=>{
       const s=window.__debug.app.session;
       s.replays=false;
       s.view.cinematics.mode='off';
       s.match.control.human=false;
       for(let i=0;i<5000 && s.match.phase!=='over';i++) s.step();
       if (s.match.rules.history.length!==1)throw Error('Missing set');
       s.render(1,1);
     });
     await p.locator('.report summary').click();
     await shot('report');
   }
   console.log(mode);
 }
 for(const name of ['Targets','Serve speed','Perfect sets','Rally record']){
   await go('quick');
   await click(name);
   assert.match(await p.evaluate(()=>window.__debug.app.session.lesson),/0\/10/);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close();}
