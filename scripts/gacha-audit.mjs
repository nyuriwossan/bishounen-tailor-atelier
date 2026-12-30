// node scripts/gacha-audit.mjs coverage
// node scripts/gacha-audit.mjs benchmark /absolute/path/to/rc.6/src/core.js [matrix|comparison|examples] [mode list]
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import * as g from '../src/core.js';
import {AXES} from '../src/gacha/knowledge.js';
import {FUSIONS} from '../src/gacha/fusions.js';
import {entryKey} from '../src/dictionary.js';
import {RULES} from '../src/gacha/score.js';

const write=(name,value)=>fs.writeFileSync(new URL('../data/'+name,import.meta.url),JSON.stringify(value,null,1)+'\n');
const seedRng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const choose=(core,id)=>id?core.selectField(core.emptyState(),'garment.full',id).state:core.emptyState();
const describe=(run,state)=>({settings:run.options,seed:run.seed,
 concept:run.result.concept||null,score:run.result.score||null,values:state.values,locks:state.locks,
 prompt:g.outputPrompts(state).detailed});
const pct=(values,p)=>values.length?values[Math.min(values.length-1,Math.floor(values.length*p))]:null;
const metric=values=>{
 const sorted=[...values].sort((a,b)=>a-b);
 const rounded=v=>v==null?null:Math.round(v*10000)/10000;
 return {mean:rounded(values.length?values.reduce((sum,n)=>sum+n,0)/values.length:null),median:rounded(pct(sorted,.5)),
  p10:rounded(pct(sorted,.1)),p90:rounded(pct(sorted,.9)),p95:rounded(pct(sorted,.95))};
};
function paletteViolations(s,policy){
 if(policy==='auto')return 0;
 if(policy!=='pastel')throw new Error('Unimplemented benchmark palette '+policy);
 return ['primary','secondary','accent'].filter(role=>{
  const c=g.catalog.colors.find(c=>c.id===s.values['palette.'+role]);
  return !c||c.value!=='light'||c.saturation==='rich';
 }).length;
}

function accumulate(core,scenario,options,{seeds=100,exclude=false,mixed=false}={}){
 let s=choose(core,scenario);
 const c=[],n=[],coverage=[],timing=[],density=[],accessories=[],types=new Set(),codes={},history=[];
 let repeats=0,total=0,failures=0,strong=0,fusions=0,violations=0,hardViolations=0,fixedChanges=0,newExcluded=0;
 const exclusions=exclude?new Set([...g.raffleDictionary().values()].filter((e,i)=>i%7===0&&['garment','full','decor','accessory','color'].includes(e.category)).map(e=>e.key)):new Set();
 let sample=null;
 for(let i=1;i<=seeds;i++){
  const seed=i*7919+7321;
  const original=mixed&&i%3===1?choose(core,'gothic_maid_dress'):s;
  const active=exclude&&(!mixed||i%3!==0)?exclusions:new Set();
  const actual={...options,exclusions:active,history};
  const start=performance.now();
  const result=core.rerollAll(original,seedRng(seed),actual);
  timing.push(performance.now()-start);
  if(!result.ok){failures++;codes[result.code||'legacyFailure']=(codes[result.code||'legacyFailure']||0)+1;continue;}
  if(!mixed||i%3!==1)s=result.state;
  history.push(result.state.values);if(history.length>5)history.shift();
  const draft=result.state;
  const quality=g.assessOutfit(draft,{palette:options.palette||'auto'},new Set(original.locks));
  c.push(quality.cohesion);n.push(quality.novelty);coverage.push(quality.coverage);
  strong+=Number(!!quality.strong.length);fusions+=Number(!!quality.fusion);
  violations+=paletteViolations(draft,options.palette||'auto');
  hardViolations+=Number(!core.validateState(draft).ok||!core.outputPrompts(draft).valid);
  fixedChanges+=original.locks.filter(k=>core.valueOf(draft,k)!==core.valueOf(original,k)).length;
  for(const [k,id] of Object.entries(draft.values)){
   const family=k.startsWith('garment.')?'garment':k.startsWith('palette.')?'palette':null;
   if(family==='garment'&&!original.locks.includes(k)){
    types.add(id);total++;if(id===core.valueOf(original,k))repeats++;
   }
   if(active.size&&active.has(entryKey(k,id))&&core.valueOf(original,k)!==id)newExcluded++;
  }
  density.push(Object.keys(draft.values).filter(k=>/^decor\.\w+\.[12]$/.test(k)).length);
  accessories.push(Object.keys(draft.values).filter(k=>/^accessory\..+\.type$/.test(k)).length);
  if(!sample)sample=describe({options,seed,result},draft);
 }
 return {seeds,success:seeds-failures,failures,codes,strong,fusions,cohesion:metric(c),novelty:metric(n),coverage:metric(coverage),
  appearanceTypes:types.size,previousMatches:repeats,unfixedGarments:total,
  decorationCount:metric(density),accessoryCount:metric(accessories),paletteViolations:violations,hardViolations,fixedChanges,newExcluded,
  engineMs:metric(timing),sample};
}
function coverage(){
 const knowledge=g.raffleKnowledge(),byCategory={},total={};
 for(const [key,e] of knowledge){
  const counts=byCategory[e.category]??={};
  for(const axis of AXES)for(const bag of [counts,total]){
   const counter=bag[axis]??={explicit:0,inferred:0,unknown:0,na:0};
   counter[e.attributes[axis].status]++;
  }
  if(!g.raffleDictionary().has(key))throw new Error('Unresolved ledger key: '+key);
 }
 // One record per line makes individual findings searchable and diffable.
 fs.writeFileSync(new URL('../data/gacha-attribute-ledger.json',import.meta.url),'[\n'+[...knowledge].map(([key,e])=>
  JSON.stringify({key,category:e.category,label:e.label,attributes:e.attributes})).join(',\n')+'\n]\n');
 write('gacha-attribute-coverage.json',{entries:knowledge.size,images:g.imageManifest.length,axes:AXES,total,byCategory,
  fusions:FUSIONS.map(r=>r.id),rules:Object.keys(RULES)});
}
if(process.argv[2]==='coverage')coverage();
if(process.argv[2]==='benchmark'){
 const old=await import(pathToFileURL(process.argv[3]));
 const mode=process.argv[4];
 if(!mode||mode==='matrix'){
  const selected=process.argv[5]?.split(',');
  const matrix=selected?JSON.parse(fs.readFileSync(new URL('../data/gacha-mode-validation.json',import.meta.url))):{};
  for(const cohesion of ['strict','flexible','free'])for(const boldness of ['classic','personal','bold','experimental']){
   const key=cohesion+'/'+boldness;
   if(selected&&!selected.includes(boldness))continue;
   const opts={cohesion,boldness,density:'standard',palette:'auto'};
   const result=accumulate(g,null,opts,{mixed:true,exclude:true});
   matrix[key]={...result,sample:undefined};
   console.log(key,result.success,result.strong,result.novelty.mean,result.appearanceTypes);
  }
  write('gacha-mode-validation.json',matrix);
 }
 if(!mode||mode==='comparison'){
  const scenarios={
   automatic:[null,{boldness:'personal',density:'standard',palette:'auto',cohesion:'flexible'}],
   gothicMaid:['gothic_maid_dress',{boldness:'classic',density:'standard',palette:'auto',cohesion:'strict'}],
   pastelMaid:['maid_dress',{boldness:'personal',density:'festive',palette:'pastel',cohesion:'flexible'}],
   classicAutomatic:[null,{boldness:'classic',density:'standard',palette:'auto',cohesion:'flexible'}]
  };
  const results={};
  for(const [name,[base,options]] of Object.entries(scenarios)){
   results[name]={base,options,old:accumulate(old,base,options),new:accumulate(g,base,options)};
   console.log(name,results[name].old.success,results[name].new.success,results[name].old.strong,results[name].new.strong);
  }
  write('gacha-distribution-comparison.json',results);
 }
 if(!mode||mode==='comparison'||mode==='examples'){
  const examples={};
  for(const r of FUSIONS){
   const options={primary:r.primaryStyle,secondary:r.secondaryStyle,boldness:'experimental',cohesion:'strict'};
   const seed=2077;
   const result=g.rerollAll(g.emptyState(),seedRng(seed),options);
   examples[r.id]=result.ok?describe({options,seed,result},result.state):{options,seed,code:result.code,message:result.message};
  }
  for(const cohesion of ['strict','free']){
   const options={cohesion,boldness:'experimental'},seed=97,result=g.rerollAll(g.emptyState(),seedRng(seed),options);
   examples[cohesion]=result.ok?describe({options,seed,result},result.state):{code:result.code};
  }
  let state=choose(g,'gothic_maid_dress');
  const options={cohesion:'flexible',boldness:'personal',density:'festive',palette:'pastel'};
  state=g.rerollAll(state,seedRng(100),options).state;
  for(const [i,category] of ['palette','decor','accessory'].entries()){
   const seed=302+i,result=g.rerollCategory(state,category,seedRng(seed),options);
   examples[category]=result.ok?describe({options,seed,result},result.state):{code:result.code};
   state=result.state;
  }
  write('gacha-sample-results.json',examples);
 }
}
