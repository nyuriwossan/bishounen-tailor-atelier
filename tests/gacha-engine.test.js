import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../src/core.js';
import {AXES} from '../src/gacha/knowledge.js';
import {FUSIONS} from '../src/gacha/fusions.js';
import {THRESHOLDS,judgeFusion} from '../src/gacha/score.js';
import {entryKey,raffleEnabled} from '../src/dictionary.js';

const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const edit=(s,key,id,autoLock=false)=>{
 const r=c.selectField(s,key,id,{autoLock});assert.ok(r.ok,r.message);return r.state;
};
const base=id=>edit(c.emptyState(),'garment.full',id,true);

test('全辞書の属性由来と融合参照を検証する',()=>{
 const dictionary=c.raffleDictionary(),ledger=c.raffleKnowledge();
 assert.equal(ledger.size,dictionary.size);
 assert.equal([...dictionary.values()].filter(e=>e.field.startsWith('garment.')).length,248);
 for(const [key,e] of ledger){
  const entry=dictionary.get(key);
  assert.ok(entry,key);
  assert.deepEqual(Object.keys(e.attributes).sort(),[...AXES].sort());
  for(const a of Object.values(e.attributes)){
   assert.ok(['explicit','inferred','unknown','na'].includes(a.status));
   if(a.status==='explicit'||a.status==='inferred')assert.ok(a.evidence&&a.value!=null,key);
  }
  if(entry.field.startsWith('garment.'))assert.ok(e.attributes.structure.value.cover.length);
 }
 assert.equal(new Set(FUSIONS.map(f=>f.id)).size,FUSIONS.length);
 for(const r of FUSIONS){
  const refs=[...r.bases.map(id=>'garment:'+id),...r.secondary,...r.support,...r.colors.map(id=>'palette:'+id),...r.zones.map(id=>'decor.location:'+id)];
  for(const key of refs)assert.ok(dictionary.has(key),r.id+' '+key);
  assert.equal(new Set([...r.secondary,...r.support]).size,r.secondary.length+r.support.length);
 }
});

test('全融合は二種類の橋渡し要素が実際に選ばれた場合だけ成立する',()=>{
 for(const recipe of FUSIONS){
  const r=c.rerollAll(c.emptyState(),rng(2077),{primary:recipe.primaryStyle,secondary:recipe.secondaryStyle,cohesion:'strict',boldness:'experimental'});
  assert.ok(r.ok,recipe.id+' '+r.message);
  assert.ok(r.score.cohesion>=THRESHOLDS.strict);
  assert.equal(r.concept.fusion,recipe.id);
  assert.ok(r.score.noveltySources.includes('fusion'));
  assert.equal(r.score.strong.length,0);
  for(const {field,id} of r.score.fusion.elements)assert.equal(r.state.values[field],id);
  const noBridge={...r.state,values:Object.fromEntries(Object.entries(r.state.values).filter(([k,id])=>!recipe.support.includes(entryKey(k,id))))};
  assert.equal(judgeFusion(noBridge,recipe),null);
 }
});

test('独立した正例・負例で相性と独創性を区別する',()=>{
 let s=base('royal_uniform');
 s=edit(s,'accessory.cb_acc_shoes.type','sneakers');
 const weak=c.assessOutfit(s);
 assert.ok(weak.strong.includes('formalityGap'));
 assert.ok(!weak.noveltySources.includes('fusion'));
 const formal=edit(s,'accessory.cb_acc_shoes.type','cb_shoe_oxfords');
 const fitted=c.assessOutfit(formal);
 assert.ok(!fitted.strong.includes('formalityGap'));
 assert.ok(fitted.cohesion>weak.cohesion);
});

test('ベース・固定色を維持し、部分抽選と再現性を検証する',()=>{
 let s=base('gothic_maid_dress');
 s=edit(s,'palette.primary','jet_black',true);
 const options={cohesion:'strict',boldness:'experimental',history:[c.initialState().values]};
 const a=c.rerollAll(s,rng(147),options),b=c.rerollAll(s,rng(147),options);
 assert.deepEqual(a,b);
 assert.ok(a.ok,a.message);
 assert.deepEqual(a.state.locks,s.locks);
 assert.equal(a.state.values['garment.full'],'gothic_maid_dress');
 assert.equal(a.state.values['palette.primary'],'jet_black');
 for(const [i,category] of ['palette','decor','accessory'].entries()){
  const prefix={palette:/^palette\./,decor:/^decor\./,accessory:/^(accessory|special)\./}[category];
  const out=c.rerollCategory(a.state,category,rng(38+i),{...options,cohesion:'flexible'});
  assert.ok(out.ok,out.message);
  const rest=x=>Object.fromEntries(Object.entries(x.values).filter(([k])=>!prefix.test(k)));
  assert.deepEqual(rest(out.state),rest(a.state));
  assert.deepEqual(out.state.locks,a.state.locks);
 }
});

test('部分抽選の関連指定は確認された候補としてのみ返す',()=>{
 const original=c.initialState();
 const exclusions=new Set([...c.raffleDictionary()].filter(([k])=>k.startsWith('garment:')&&k!=='garment:maid_dress').map(([k])=>k));
 const r=c.rerollCategory(original,'garment',rng(8),{exclusions,cohesion:'free'});
 assert.equal(r.ok,false);
 assert.equal(r.code,'confirm-related');
 assert.equal(r.state,original);
 assert.ok(r.lost.includes('material.outer'));
 assert.ok(r.proposal.ok);
 assert.equal(r.proposal.state.values['garment.full'],'maid_dress');
 assert.deepEqual(r.proposal.state.locks,original.locks);
});

test('明示条件や候補不足を勝手に緩和しない',()=>{
 const s=base('gothic_maid_dress');
 const wrong=c.rerollAll(s,rng(380),{primary:'futuristic'});
 assert.equal(wrong.ok,false);assert.equal(wrong.state,s);assert.equal(wrong.code,'fixed-conflict');
 const incompatible=c.rerollAll(s,rng(380),{primary:'maid',secondary:'steampunk'});
 assert.equal(incompatible.code,'fusion-unavailable');
 const exclusions=new Set([...c.raffleDictionary()].filter(([key,e])=>e.category==='color'&&key!=='palette:jet_black').map(([key])=>key));
 const noPastel=c.rerollCategory(s,'palette',rng(4),{exclusions,palette:'pastel'});
 assert.equal(noPastel.code,'palette-unavailable');assert.equal(noPastel.state,s);
 const all=c.rerollAll(s,rng(6),{exclusions:new Set(c.raffleDictionary().keys())});
 assert.equal(all.ok,false);assert.equal(all.state,s);
});
