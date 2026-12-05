/* Berufe: alle Fahrziele (Zustellung, Taxi, Bus, Polizei …) liegen an der Straße, nie in Hausecken/Gebäuden/Wasser; Bus-Haltestellen */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']});
const pg=await b.newPage({viewport:{width:900,height:520}});const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto('file:///home/claude/sillian-game/index.html?dev=play&house=h1&nocine=1');await pg.waitForFunction(()=>SIL.G&&SIL.G.ready&&SIL.G.mode==='play',null,{timeout:60000});
const res=await pg.evaluate(()=>{const G=SIL.G,J=SIL.jobs;if(G.scene.kind==='in')G.exitInterior();G.min=12*60;
const sc=G.scenes.sillian,m=sc.map,car=r=>r.type==='main'||r.type==='street';const out={};
for(const d of J.defs){const id=d.id;out[id]={runs:0,tasks:0,bad:[]};
 for(let run=0;run<14;run++){
  G.min=12*60;if(J.active)J.end(false);
  J.prog(id).passed=true;J.state().cur=id;
  // an den Dienstort stellen
  const dpId=J.depotId(d),dp=SIL.NPCs.idx[dpId].b.front;const p=G.curP();p.x=dp.x;p.y=dp.y;
  if(G.flags['dep_'+id]) { G.flags['dep_'+id+'_d']=-1; }
  const ok=J.start(id);if(!ok||!J.active)continue;out[id].runs++;
  for(const t of J.active.tasks){if(!t.pos)continue;out[id].tasks++;
    const gap=m.roadGap(t.pos.x,t.pos.y,car).gap;
    const blk=sc.blocked(t.pos.x,t.pos.y,5,null);
    const wat=m.riverGap(t.pos.x,t.pos.y)<0;
    const issues=[];
    if(blk)issues.push('blockiert');
    if(wat)issues.push('Wasser');
    if(t.needVeh&&!t.first&&!t.noScore&&gap>(t.r||100)*0.65)issues.push('Straße '+Math.round(gap)+'px weit r'+t.r);
    
    if(issues.length)out[id].bad.push([t.label,Math.round(t.pos.x),Math.round(t.pos.y),issues.join('+')]);}
  J.end(false);
 }}
return out;});
let fails=0;const ok=(c,m,x)=>{console.log((c?'OK     ':'FEHLER ')+m+(x!==undefined?' '+JSON.stringify(x):''));if(!c)fails++;};
for(const [id,r] of Object.entries(res)){const bad=r.bad.filter(x=>!/Falschparker/.test(x[0]));ok(bad.length===0,id+': alle Fahrziele auf/an der Straße, nicht in Gebäuden/Wasser ('+r.runs+' Läufe, '+r.tasks+' Ziele)',bad.slice(0,3));}
const bs=await pg.evaluate(()=>{const m=SIL.G.scenes.sillian.map;return m.busStops.length;});
ok(bs>=8,'Bus-Linie hat genug echte Haltestellen',bs);
ok(errs.length===0,'JS-Fehler: keine',errs.slice(0,3));console.log(fails+' FEHLER');await b.close();process.exit(fails?1:0);})();
