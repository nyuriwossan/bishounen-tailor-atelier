import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 RAFFLE_CATEGORIES, RAFFLE_OPTIONS, catalog, choices, emptyState, initialState, loadState, outputPrompts,
 rerollAll, rerollCategory, selectField, toggleLock, validateState, valueOf, recipes, importedRecipes
} from '../src/core.js';
import {toHsv} from '../reference/src/core/color.js';

const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const entries=(s,regex)=>Object.entries(s.values).filter(([k])=>regex.test(k));
const decorIds=s=>entries(s,/^decor\.\w+\.[12]$/).map(([,id])=>id);
const delta=(a,b)=>[...new Set([...Object.keys(a.values),...Object.keys(b.values)])].filter(k=>valueOf(a,k)!==valueOf(b,k));
const changed=(s,key,id)=>{
 const result=selectField(s,key,id,{autoLock:false});
 assert.ok(result.ok,result.message);
 return result.state;
};
const draw=(s,category,rng,options)=>{
 const result=rerollCategory(s,category,rng,options);
 assert.ok(result.ok,category+': '+result.message);
 assert.ok(validateState(result.state).ok);
 assert.ok(outputPrompts(result.state).valid);
 assert.deepEqual(result.state.locks,s.locks);
 for(const k of s.locks)assert.equal(valueOf(result.state,k),valueOf(s,k),k);
 return result.state;
};

test('7カテゴリの再抽選で別カテゴリと固定済み・固定空欄を維持する',()=>{
 const scopes={
  garment:/^garment\./, detail:/^(fit|length|part|upperVolume|lowerVolume|symmetry|mermaidTail)\./, palette:/^palette\./,
  material:/^(material|pattern|transparency|surface|thickness)\./, decor:/^decor\./, accessory:/^(accessory|special)\./,
  styling:/^(styling|condition|treatment)\./
 };
 for(const [i,category] of Object.keys(RAFFLE_CATEGORIES).entries()){
  let s=initialState();
  for(const k of ['garment.outer','garment.full','palette.primary','palette.gem','decor.outer.1.location',
   'accessory.cb_acc_shoes.color','part.outer.collar.shape','styling.2'])s=toggleLock(s,k);
  const r=random(300+i);
  for(let n=0;n<5;n++){
   const result=draw(s,category,r,{boldness:'experimental',density:'lavish'});
   const keys=delta(s,result);
   assert.ok(keys.length>0);
   assert.ok(keys.every(k=>scopes[category].test(k)),category+': '+keys.join(','));
   assert.deepEqual(loadState(JSON.stringify(result)),result);
   s=result;
  }
 }
});

test('固定された服飾小物と前提のある着こなしを維持する',()=>{
 let s=initialState();
 const style=choices(s,'styling.1').find(o=>o.requiresFeature==='tie');
 s=changed(s,'styling.1',style.id);
 s=toggleLock(s,'styling.1');
 s=changed(s,'accessory.cb_acc_nursecap.type','cb_ncap_classic');
 const mark=choices(s,'accessory.cb_acc_nursecap.mark').find(o=>o.id==='cb_ncap_cross');
 s=changed(s,'accessory.cb_acc_nursecap.mark',mark.id);
 s=changed(s,'accessory.cb_acc_nursecap.color2','secondary');
 s=toggleLock(s,'accessory.cb_acc_nursecap.color2');
 const r=random(224);
 for(let i=0;i<30;i++){
  const next=i%2?draw(s,'accessory',r,{boldness:'bold'}):rerollAll(s,r,{boldness:'bold'}).state;
  assert.equal(valueOf(next,'styling.1'),style.id);
  assert.equal(valueOf(next,'accessory.cb_acc_nursecap.color2'),'secondary');
  assert.equal(valueOf(next,'accessory.cb_acc_nursecap.mark'),mark.id);
  assert.ok(validateState(next).ok);
  s=next;
 }
});

test('装飾密度は点数・配置・数量を変え、固定装飾と固定空欄を優先する',()=>{
 const r=random(333),s=initialState();
 const cases={none:[0,0],restrained:[1,1],standard:[2,2],festive:[3,4],lavish:[5,8]};
 for(const [density,[min,max]] of Object.entries(cases)){
  const places=new Set();
  for(let i=0;i<16;i++){
   const result=draw(s,'decor',r,{density});
   const ids=decorIds(result);
   assert.ok(ids.length>=min&&ids.length<=max,density);
   assert.equal(new Set(ids).size,ids.length);
   for(const [,id] of entries(result,/^decor\.\w+\.[12]\.location$/))places.add(id);
   if(density==='restrained')assert.ok(entries(result,/\.size$/).every(([,id])=>id==='small'));
   if(density==='lavish')assert.ok(entries(result,/\.quantity$/).every(([,id])=>id!=='single'));
  }
  if(min)assert.ok(places.size>4);
 }
 const counts=new Set(Array.from({length:50},()=>decorIds(draw(s,'decor',r,{density:'auto'})).length));
 assert.ok(counts.size>=5);
 const extra=changed(s,'decor.upper.1',catalog.decorations[0].id);
 const fixed=toggleLock(toggleLock(extra,'decor.outer.1.location'),'decor.middle.1');
 const none=draw(fixed,'decor',r,{density:'none'});
 assert.deepEqual(decorIds(none),[valueOf(s,'decor.outer.1')]);
 assert.equal(valueOf(none,'decor.middle.1'),null);
});

const color=id=>catalog.colors.find(c=>c.id===id);
const hue=(a,b)=>{const d=Math.abs(toHsv(a.hex).h-toHsv(b.hex).h);return Math.min(d,360-d);};

test('12配色方針で主色・副色・差し色が方針に従い、既存の色ごとの固定を保つ',()=>{
 const r=random(71);
 const tests={
  same:(p,s,a)=>hue(p,s)<=30&&hue(p,a)<=30,
  analogous:(p,s,a)=>[s,a].every(c=>hue(p,c)>16&&hue(p,c)<=65),
  complementary:(p,s,a)=>hue(p,s)<=30&&hue(p,a)>=145,
  monochrome:(...colors)=>colors.every(c=>c.saturation==='none'),
  pastel:(...colors)=>colors.every(c=>c.value==='light'&&c.saturation!=='rich'),
  dark:(...colors)=>colors.every(c=>c.value==='dark'||c.tone==='deep'),
  jewel:(...colors)=>colors.every(c=>c.family==='gem'),
  japanese:(p,s,a)=>[p,s,a].every(c=>['warm_ivory','ink_black','vermilion','brick_red','oxblood','cherry_blossom_pink','dusty_rose',
   'terracotta','gold_ochre','mustard_yellow','matcha_green','moss_green','pine_green','celadon','deep_navy','navy',
   'lapis_blue','wisteria','plum_purple','chestnut_brown','warm_brown'].includes(c.id)),
  vivid:(...colors)=>colors.every(c=>c.saturation==='rich'&&c.tone==='vivid'),
  metallic:(p,s)=>p.family==='metal'&&s.saturation==='none'
 };
 for(const policy of Object.keys(RAFFLE_OPTIONS.palette)){
  let s=initialState();
  for(let i=0;i<32;i++){
   s=draw(s,'palette',r,{palette:policy});
   const colors=['primary','secondary','accent','metal','gem'].map(k=>color(valueOf(s,'palette.'+k)));
   assert.equal(new Set(colors).size,5);
   assert.equal(colors[3].family,'metal');
   assert.equal(colors[4].family,'gem');
   if(tests[policy])assert.ok(tests[policy](...colors.slice(0,3)),policy+': '+colors.map(c=>c.id).join(','));
  }
 }
 const s=toggleLock(toggleLock(initialState(),'palette.primary'),'palette.metal');
 const next=draw(s,'palette',r,{palette:'pastel'});
 assert.equal(valueOf(next,'palette.primary'),valueOf(s,'palette.primary'));
 assert.equal(valueOf(next,'palette.metal'),valueOf(s,'palette.metal'));
 const neutral=toggleLock(changed(initialState(),'palette.primary','pure_white'),'palette.primary');
 const complement=draw(neutral,'palette',r,{palette:'complementary'});
 assert.ok(hue(color(valueOf(complement,'palette.secondary')),color(valueOf(complement,'palette.accent')))>=145);
});

test('大胆さで既知の系統をまたぐ衣装の比率が変わり、連続抽選の重複を抑える',()=>{
 const home=new Map();
 for(const {worlds,garments} of [...recipes,...importedRecipes])for(const id of Object.values(garments)){
  if(!home.has(id))home.set(id,new Set());
  for(const world of worlds)home.get(id).add(world);
 }
 const scores={};
 for(const boldness of Object.keys(RAFFLE_OPTIONS.boldness)){
  const r=random(78);
  let s=emptyState(),mixed=0,repeat=0,total=0;
  const distinct=new Set();
  for(let i=0;i<225;i++){
   const result=rerollAll(s,r,{boldness});
   assert.ok(result.ok,result.message);
   assert.ok(validateState(result.state).ok);
   const garments=entries(result.state,/^garment\./);
   if(garments.some(([,id])=>home.has(id)&&!home.get(id).has(valueOf(result.state,'worldview'))))mixed++;
   for(const [k,id] of garments){
    distinct.add(id);total++;
    if(valueOf(s,k)===id)repeat++;
   }
   s=result.state;
  }
  assert.ok(repeat/total<0.075,
   boldness+': '+repeat+'/'+total);
  assert.ok(distinct.size>=80,boldness+': '+distinct.size);
  scores[boldness]=mixed;
 }
 assert.ok(scores.bold>scores.personal&&scores.personal>scores.classic,JSON.stringify(scores));
 assert.ok(scores.experimental>scores.classic*2,JSON.stringify(scores));
});

test('旧保存データを復元して新しい抽選を行い、同じ保存形式で再保存する',()=>{
 const fixture=JSON.parse(readFileSync(new URL('./v101-fixture.json',import.meta.url)));
 const records=Array.isArray(fixture)?fixture:Object.values(fixture).find(Array.isArray);
 const r=random(501);
 for(const record of records){
  const raw=record.state||record.draft;
  const s=loadState(raw);
  assert.ok(s);
  const next=draw(s,'palette',r,{palette:'jewel'});
  assert.deepEqual(Object.keys(next).sort(),['locks','mode','values','version']);
  assert.equal(next.version,1);
  assert.deepEqual(loadState(JSON.stringify(next)),next);
 }
});
