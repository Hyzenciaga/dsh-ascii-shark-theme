import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const result=await build({stdin:{contents:`
  export {World} from './src/sea/world';
  export {tideLayers,windowCanvas} from './src/layers';
  export {KINDS,parse,entrances,resetAppearance} from './src/prefs';
  export {population,roster} from './src/sea';
  export {CELL, LINE, WIDTH, SharkRaster} from './src/sea/renderer';`, resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {World,CELL,LINE,WIDTH,SharkRaster,KINDS,parse,entrances,resetAppearance,population,roster,tideLayers,windowCanvas}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
assert.equal(parse(null).placement,'sidebar');
assert.equal(parse('{"speed":1}').placement,'sidebar');
assert.deepEqual(resetAppearance({...parse(null),enabled:false,placement:'both',count:5}),{...parse(null),enabled:false,placement:'both'});
assert.equal(parse(null).palette,'mist');
assert.equal(parse('{"palette":"indigo"}').palette,'indigo');
for(const [placement,sidebar,settings] of [['both',true,true],['sidebar',true,false],['settings',false,true],['invalid',true,false]]){
  const saved=parse(JSON.stringify({placement,enabled:false}));
  assert.deepEqual(entrances(saved.placement),{sidebar,settings});
}
assert.equal(KINDS.length,9);
const old=parse(JSON.stringify({chat:false,school:false,species:'white',enabled:false}));
assert.equal(old.sharkSize,75);
assert.equal(parse('{"sharkSize":5}').sharkSize,40);
assert.equal(parse('{"sharkSize":150}').sharkSize,125);
assert.equal(old.scope,'hero');assert.equal(old.density,0);assert.equal(old.enabled,false);assert.deepEqual(old.kinds,['classic']);
const p=parse(JSON.stringify({count:7,speed:-1,kinds:['mako','orca','bad','mako'],scope:'window',density:170}));
assert.equal(p.count,5);assert.equal(p.speed,.25);assert.equal(p.density,150);assert.equal(p.scope,'window');
assert.deepEqual(roster(p).map(v=>v.kind),['mako','orca','mako','orca','mako']);
assert.ok(roster({...p,random:true}).every(v=>p.kinds.includes(v.kind)));
assert.equal(population(49,100),105);assert.equal(population(49,0),0);
const school=new World(roster(p),0);school.resize(WIDTH,837,CELL,LINE);
const lead=school.sharks.find(s=>s.id===1), head=lead.nodes.slice(0,2);
for(const percent of [75,40,125,100]){
  school.setSharkSize(percent);
  assert.equal(lead.length,34*CELL*percent/100);
  assert.deepEqual(lead.nodes.slice(0,2),head);
  assert.equal(lead.depth,1);
  assert.ok(Math.abs(Math.hypot(lead.nodes.at(-2)-head[0],lead.nodes.at(-1)-head[1])-lead.length)<.01);
}
const frame={querySelector:()=>true,appendChild(el){this.child=el}};
const marker={closest:()=>({parentElement:frame}),ownerDocument:{createElement:()=>({dataset:{},setAttribute(){}})}};
assert.equal(windowCanvas(marker),frame.child);
assert.equal(frame.child.dataset.localTide,'window');
assert.equal(windowCanvas({closest:()=>null}),null);
for(const palette of ['mist','lagoon','indigo','amber']){
  const css=tideLayers(palette,true);
  assert.match(css,/z-index:-1/);
  assert.match(css,/isolation:isolate/);
  assert.match(css,/data-message-bubble.*dsw-specific-bubble.*dsw-alias-bg-base/);
  assert.match(css,/data-rightbar-col.*79%/);
  assert.match(css,/24%, transparent/);
  for(const wide of [false,true]){
    const rules=tideLayers(palette,wide);
    assert.match(rules,/\[data-content-phase="active"\] \[data-composer-seat\]:has\(\[data-composer-card\]\) \{background:transparent !important\}/);
    assert.match(rules,/\[data-composer-card\] \{background-color:.*96%, transparent/);
    assert.match(rules,/\[data-composer-dock\]:not\(:empty\)\s*\{\s*background-color:.*96%, transparent/);
  }
  assert.doesNotMatch(tideLayers(palette,false),/data-rightbar-col/);
}
school.setPopulation(105);assert.equal(school.fish.length,105);assert.equal(school.sharks.length,5);
school.setPopulation(0);assert.equal(school.fish.length,0);
const times=[];
assert.equal(WIDTH/CELL,124);
const make=(w,h,kind,fish)=>{
  const world=new World([{kind,size:1},{kind,size:.7}],fish);
  const height=WIDTH*h/w;
  const raster=new SharkRaster();
  raster.resizeGrid(Math.ceil(height/LINE));
  world.resize(WIDTH,height,CELL,LINE);
  world.clear={x:WIDTH/2,y:height/2,width:WIDTH*.38,height:height*.24};
  assert.equal(world.sharks.find(s=>s.id===1).length/CELL,34);
  for(let i=0;i<=180;i++){
    for(const sh of world.sharks) assert.ok(sh.nodes.every(Number.isFinite));
    if(!i) assert.ok(world.sharks.find(s=>s.id===1).nodes.every((v,j)=>v>0&&v<(j%2?height:WIDTH)));
    const start=performance.now();
    if(i) world.step(1/60);
    raster.rasterizeSharks(world.sharks);
    if(i>30 && fish) times.push(performance.now()-start);
    if(!i && kind==='classic') for(const id of [3,4,5,7]) assert.ok(raster.sharkFlag.includes(id));
  }
  return {sharks:world.sharks,fish:world.fish,flags:raster.sharkFlag};
};
for(const kind of KINDS) for(const fish of [0,105]){
  const a=make(1440,810,kind,fish),b=make(3840,2160,kind,fish);
  assert.deepEqual(a,b);
  if(!fish) assert.equal(a.fish.length,0);
}
const client=await readFile('lib/client.js','utf8');
assert.doesNotMatch(client,/getClientRects|createTreeWalker|mixBlendMode/);
const json=async file=>JSON.parse(await readFile(file,'utf8'));
const pkg=await json('package.json');
for(const lang of ['zh','en']){
  const {meta}=await json(`locale/${lang}.json`);assert.ok(meta.title&&meta.description);
}
assert.ok(client.includes(JSON.stringify(pkg.name)));
assert.ok((await readFile('icon.svg')).length<=256*1024);
console.log('PASS: 124 × %d rows, 34-cell swimmer, 18 paired worlds at 3 s, options, continuous ocean and package metadata', Math.ceil(WIDTH*9/16/LINE));
times.sort((a,b)=>a-b);
console.log('Simulation + shark classification (NO canvas, layout or compositing): P95 %s ms, n=%d',times[Math.floor(times.length*.95)].toFixed(2),times.length);
