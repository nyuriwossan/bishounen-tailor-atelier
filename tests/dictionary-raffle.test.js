import test from 'node:test';
import assert from 'node:assert/strict';
import {
 RAFFLE_CATEGORIES,RAFFLE_OPTIONS,applyPreset,catalog,choices,emptyState,imageManifest,initialState,importedPresets,loadState,raffleDictionary,
 rerollAll,rerollCategory,rerollField,selectField,toggleLock,validateState,valueOf
} from '../src/core.js';
import {entryKey,loadExclusions,raffleEnabled} from '../src/dictionary.js';

const dictionary=raffleDictionary();
const entries=[...dictionary.values()];
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const filters=f=>new Set(entries.filter(f).map(e=>e.key));
const includeOnly=(category,ids)=>filters(e=>e.category===category&&!ids.includes(e.id));
const doNotDraw=(s,exclusions,except=[])=>{
 assert.ok(validateState(s).ok);
 for(const [k,id] of Object.entries(s.values))if(!except.includes(k)){
  assert.ok(raffleEnabled(exclusions,k,id),k+':'+id);
 }
};

test('抽選辞書は見本帳の項目・画像と保存設定を共有し、同じ色や素材を枠をまたいで除外する',()=>{
 assert.equal(entries.filter(e=>e.field.startsWith('garment.')).length,248);
 assert.equal(entries.filter(e=>e.field==='palette.primary').length,catalog.colors.length);
 assert.ok(entries.find(e=>e.id==='cb_hat_beret').search.includes('beret'));
 assert.ok(entries.find(e=>e.id==='cb_hat_beret').search.includes('ベレー帽'));
 assert.deepEqual(new Set(entries.map(e=>e.image).filter(Boolean)),new Set(imageManifest.map(e=>e.image)));
 assert.equal(entryKey('palette.accent','jet_black'),entryKey('palette.primary','jet_black'));
 assert.equal(entryKey('material.outer','silk'),entryKey('accessory.cb_acc_gloves.materialRole','silk'));
 assert.notEqual(entryKey('part.outer.collar.shape','same'),entryKey('part.upper.sleeves.shape','same'));
 for(const p of importedPresets)for(const [k,id] of Object.entries(p.values))assert.ok(dictionary.has(entryKey(k,id)),k+':'+id);
 const stored=JSON.stringify(['garment:long_coat','garment:long_coat','unused','palette:deep_navy']);
 assert.deepEqual(loadExclusions(stored,dictionary),new Set(['garment:long_coat','palette:deep_navy']));
 assert.equal(loadExclusions('{bad',dictionary).size,0);
 assert.equal(loadExclusions(null,dictionary).size,0);
});

test('全体抽選は各オーダー方式・大胆さ・装飾密度・配色で除外を守る',()=>{
 const exclusions=filters((e,i)=>i%3===0||e.id==='long_coat'||e.id==='cb_hat_beret'||e.id==='deep_navy');
 const r=rng(651);
 const policies=Object.keys(RAFFLE_OPTIONS.palette);
 const densities=Object.keys(RAFFLE_OPTIONS.density);
 for(const mode of ['auto','semi','full']){
  let previous=emptyState(mode);
  for(const boldness of Object.keys(RAFFLE_OPTIONS.boldness)){
   for(const [i,palette] of policies.entries()){
    const result=rerollAll(previous,r,{boldness,palette,density:densities[i%densities.length],exclusions});
    assert.ok(result.ok,result.message);
    assert.equal(result.state.mode,mode);
    doNotDraw(result.state,exclusions);
    previous=result.state;
   }
  }
 }
});

test('カテゴリ別と個別抽選は候補を絞り、グループをOFFにして1件だけONにできる',()=>{
 const r=rng(195),initial=initialState();
 const excluded=filters(e=>e.category==='accessory'&&e.group==='帽子・頭飾り');
 excluded.delete(entryKey('accessory.cb_acc_headwear.type','cb_hat_beret'));
 let result=rerollField(initial,'accessory.cb_acc_headwear.type',r,{exclusions:excluded,boldness:'experimental'});
 assert.ok(result.ok,result.message);
 assert.equal(valueOf(result.state,'accessory.cb_acc_headwear.type'),'cb_hat_beret');
 const palette=includeOnly('color',['jet_black']);
 result=rerollField(initial,'palette.primary',r,{exclusions:palette,palette:'pastel'});
 assert.equal(result.ok,false);
 assert.equal(result.state,initial);
 assert.equal(result.code,'palette-unavailable');
 result=rerollField(initial,'palette.primary',r,{exclusions:palette,palette:'auto'});
 assert.ok(result.ok,result.message);
 assert.equal(valueOf(result.state,'palette.primary'),'jet_black');
 for(const [i,category] of Object.keys(RAFFLE_CATEGORIES).entries()){
  const exclusions=filters((e,index)=>index%3===i%3);
  const result=rerollCategory(initial,category,r,{exclusions,boldness:'experimental',density:'lavish',palette:'complementary'});
  assert.ok(result.ok,category+': '+result.message);
  const unchanged=Object.keys(initial.values).filter(k=>valueOf(result.state,k)===valueOf(initial,k));
  doNotDraw(result.state,exclusions,unchanged);
 }
});

test('候補枯渇時は現在の伝票を保持し、許可された衣装でレシピを補完する',()=>{
 const s=initialState(),r=rng(39);
 const noColors=includeOnly('color',[]);
 const noGarments=filters(e=>['garment','full'].includes(e.category));
 for(const result of [rerollField(s,'palette.primary',r,{exclusions:noColors}),
  rerollCategory(s,'palette',r,{exclusions:noColors}),
  rerollCategory(s,'garment',r,{exclusions:noGarments}),
  rerollAll(s,r,{exclusions:noGarments})]){
  assert.equal(result.ok,false);
  assert.equal(result.state,s);
  assert.match(result.message,/抽選対象/);
 }
 const full=entries.find(e=>e.category==='full'&&!importedPresets.some(p=>p.values['garment.full']===e.id));
 const exclusions=filters(e=>['garment','full'].includes(e.category)&&e.key!==full.key);
 const result=rerollAll(emptyState(),r,{exclusions});
 assert.ok(result.ok,result.message);
 assert.equal(valueOf(result.state,'garment.full'),full.id);
 doNotDraw(result.state,exclusions);
});

test('プリセットのランダム採用は見本と全内容の除外を守り、手動採用と固定はそのまま使える',()=>{
 const r=rng(355),s=emptyState(),p=importedPresets.find(p=>p.id==='daily_casual');
 const presetOff=filters(e=>e.field==='preset'&&e.id!==p.id);
 const garmentKey=entryKey('garment.full',p.values['garment.full']);
 const selected=applyPreset(s,p.id);
 assert.ok(selected.ok,selected.message);
 const valid=rerollField(s,'preset',r,{exclusions:presetOff});
 assert.ok(valid.ok,valid.message);
 assert.equal(valueOf(valid.state,'garment.full'),p.values['garment.full']);
 const excluded=new Set([...presetOff,garmentKey]);
 const rejected=rerollField(s,'preset',r,{exclusions:excluded});
 assert.equal(rejected.ok,false);
 const locked=toggleLock(selected.state,'garment.full');
 const allowed=rerollField(locked,'preset',r,{exclusions:excluded});
 assert.ok(allowed.ok,allowed.message);
 assert.equal(valueOf(allowed.state,'garment.full'),p.values['garment.full']);
 doNotDraw(allowed.state,excluded,['garment.full']);
 assert.equal(rerollField(s,'preset',r,{exclusions:new Set([...presetOff,entryKey('preset',p.id)])}).ok,false);
 const manual=selectField(s,'garment.full',p.values['garment.full']);
 assert.ok(manual.ok&&manual.state.locks.includes('garment.full'));
 assert.equal(choices(manual.state,'garment.full').some(g=>g.id===p.values['garment.full']),true);
 const full=rerollAll(manual.state,r,{exclusions:excluded});
 assert.ok(full.ok,full.message);
 assert.deepEqual(loadState(JSON.stringify(full.state)),full.state);
 doNotDraw(full.state,excluded,['garment.full']);
});
