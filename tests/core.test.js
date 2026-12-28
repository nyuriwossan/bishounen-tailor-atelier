import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as c from '../src/core.js';
function rng(seed=123456){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
const choose=(s,key,id)=>{const r=c.selectField(s,key,id);assert.ok(r.ok,r.message);return r.state;};
test('全収録見本が辞書IDと画像ファイルに結び付く',()=>{
 const manifest=JSON.parse(fs.readFileSync(new URL('../data/image-manifest.json',import.meta.url)));
 const report=JSON.parse(fs.readFileSync(new URL('../data/garment-image-expansion.json',import.meta.url)));
 assert.deepEqual(c.imageManifest,manifest.assets);
 assert.equal(c.imageManifest.length,report.totalCount);assert.equal(new Set(c.imageManifest.map(m=>m.key)).size,report.totalCount);
 assert.equal(c.imageManifest.filter(m=>!m.sheetId.startsWith('ext-')&&!m.sheetId.startsWith('garment-exp-')).length,99);
 assert.equal(new Set(c.imageManifest.map(m=>m.image)).size,c.imageManifest.length);
 assert.equal(fs.readdirSync(new URL('../assets/',import.meta.url)).filter(p=>p.endsWith('.webp')).length,c.imageManifest.length);

 for(const m of c.imageManifest){
  assert.ok(fs.existsSync(new URL('../'+m.image,import.meta.url)),m.key);
  const k=m.key.split(':');let field;
  if(k[0]==='styleDirection'){field='direction';assert.ok(c.styleDirections.some(x=>x.id===m.id));}
  if(k[0]==='garment'){assert.ok(c.getGarment(m.id),m.key);field='garment.'+c.slotsFor(c.getGarment(m.id))[0];}
  if(k[0]==='partOption'){field='part.outer.'+k[1]+'.'+k[2];assert.ok(c.getPartType(k[1]).axes.find(a=>a.key===k[2]).options.some(x=>x.id===m.id),m.key);}
  if(k[0]==='decor' || k[0]==='decoration'){field='decor.outer.1';assert.ok(c.catalog.decorations.some(x=>x.id===m.id));}
  if(k[0]==='accessoryOption'){field='accessory.'+k[1]+'.type';assert.ok(c.getAccessoryType(k[1]).axes.find(a=>a.key==='type').options.some(x=>x.id===m.id),m.key);}
  if(k[0]==='material'){field='material.outer';assert.ok(c.catalog.materials.some(x=>x.id===m.id));}
  if(k[0]==='pattern'){field='pattern.outer';assert.ok(c.catalog.patterns.some(o=>o.id===m.id),m.key);}
  if(k[0]==='specialOption'){field='special.'+k[1]+'.'+k[2];assert.ok(c.specialGroups.find(g=>g.id===k[1]).axes.find(a=>a.key===k[2]).options.some(o=>o.id===m.id),m.key);}
  if(k[0]==='preset'){field='preset';assert.ok(c.importedPresets.some(o=>o.id===m.id),m.key);}
  assert.ok(field,m.key);
  assert.equal(c.imageFor(field,m.id),m.image,m.key);
 }
});
test('基本123・セット125衣装の全248IDとメイド服5種が画像に対応する',()=>{
 const single=c.catalog.singleGarments,sets=c.catalog.ensembles;
 assert.equal(single.length,123);assert.equal(sets.length,125);
 for(const g of [...single,...sets]){
  assert.ok(c.imageFor('garment.'+c.slotsFor(g)[0],g.id),g.id);
  const m=c.imageManifest.find(m=>m.key==='garment:'+g.id);
  assert.equal(m.labelJa,g.labelJa,g.id);
  assert.equal(m.width,384);assert.equal(m.height,384);
 }
 assert.equal(c.imageManifest.filter(m=>m.type==='garment').length,248);
 for(const id of ['maid_dress','classic_maid_dress','victorian_maid_dress','cafe_maid_outfit','gothic_maid_dress'])assert.ok(c.imageFor('garment.full',id),id);
});
test('初期設定・既存のプロンプト生成と重ね着',()=>{
 const s=c.initialState(),p=c.outputPrompts(s);assert.equal(c.selectedSlots(s).length,4);assert.ok(p.valid);
 assert.match(p.detailed,/long coat/i);assert.match(p.detailed,/worn over/i);assert.match(p.ja,/配色/);
 assert.match(c.outputPrompts(s,{includeHex:true}).detailed,/#/);
 assert.doesNotMatch(c.outputPrompts(s,{includeContext:false}).detailed,/Fantasy-inspired/);
 assert.equal(c.outputPrompts(c.emptyState()).detailed,'');
});
test('モード変更・手動選択・固定と解除',()=>{
 let s=c.initialState();s=choose(s,'palette.primary','pure_white');assert.ok(c.locked(s,'palette.primary'));
 s=c.setMode(s,'full');s=choose(s,'palette.secondary','jet_black');assert.ok(!c.locked(s,'palette.secondary'));
 s=c.toggleLock(s,'palette.primary');assert.ok(!c.locked(s,'palette.primary'));
 s=c.setMode(s,'auto');s=choose(s,'palette.accent','burgundy');assert.ok(!c.locked(s,'palette.accent'));
});
test('固定済みの色・衣装・空欄は全体抽選で維持',()=>{
 let s=c.initialState();for(const k of ['palette.primary','garment.outer','garment.full','part.outer.collar.shape'])s=c.toggleLock(s,k);
 const r=rng();for(let i=0;i<100;i++){const a=c.rerollAll(s,r);assert.ok(a.ok,a.message);for(const k of s.locks)assert.equal(c.valueOf(a.state,k),c.valueOf(s,k),k);assert.ok(c.validateState(a.state).ok);s=a.state;}
});
test('部分抽選は他の色を変えず、固定済みは拒否',()=>{
 let s=c.initialState();const a=c.rerollField(s,'palette.primary',rng());assert.ok(a.ok,a.message);assert.notEqual(a.state.values['palette.primary'],s.values['palette.primary']);
 for(const k of Object.keys(s.values))if(k!=='palette.primary')assert.equal(a.state.values[k],s.values[k]);
 s=c.toggleLock(s,'palette.primary');assert.equal(c.rerollField(s,'palette.primary').ok,false);
});
test('固定された衣装とパーツを矛盾する全身衣装に変更できない',()=>{
 let s=c.toggleLock(c.initialState(),'garment.upper');const a=c.selectField(s,'garment.full','cb_dress');assert.equal(a.ok,false);assert.deepEqual(a.state,s);
 s=c.toggleLock(s,'garment.upper');s=c.setMode(s,'full');s=choose(s,'garment.full','cb_dress');assert.ok(!c.garmentOf(s,'upper'));assert.ok(c.validateState(s).ok);
});
test('装飾の子項目・小物の子項目を保持',()=>{
 let s=c.initialState();s=c.toggleLock(s,'decor.outer.1.location');s=c.toggleLock(s,'accessory.cb_acc_tie.color');
 const r=rng(91);for(let i=0;i<80;i++){const a=c.rerollAll(s,r);assert.ok(a.ok,a.message);for(const k of s.locks)assert.equal(c.valueOf(a.state,k),c.valueOf(s,k));assert.ok(c.outputPrompts(a.state).valid);s=a.state;}
});
test('全15世界観で整合する衣装案を生成',()=>{
 const r=rng(42);for(const w of c.worldviews){let s=choose(c.emptyState(),'worldview',w.id);for(let i=0;i<10;i++){const a=c.rerollAll(s,r);assert.ok(a.ok,w.id+' '+a.message);assert.equal(a.state.values.worldview,w.id);assert.ok(c.outputPrompts(a.state).valid,w.id);assert.ok(c.selectedSlots(a.state).length);s=a.state;}}
});
test('1000回のランダム生成がモデル検証・出力を通る',()=>{
 let r=rng(134);let dirs=new Set();
 for(let i=0;i<1000;i++){const a=c.rerollAll(c.emptyState(),r);assert.ok(a.ok,a.message);assert.ok(c.validateState(a.state).ok);const p=c.outputPrompts(a.state);assert.ok(p.valid);assert.ok(p.detailed&&p.short&&p.ja);assert.doesNotMatch(p.detailed,/\b(undefined|NaN)\b/);dirs.add(a.state.values.direction);}
 assert.equal(dirs.size,c.styleDirections.length);
});
test('保存・復元、異常データの除去',()=>{
 let s=c.toggleLock(c.initialState(),'garment.full');s=c.setMode(s,'full');
 assert.deepEqual(c.loadState(JSON.stringify(s)),s);
 assert.equal(c.loadState('not-json'),null);
 const loaded=c.loadState({...s,values:{...s.values,'garbage':'bad','palette.primary':'unknown'},locks:[...s.locks,'invalid.key']});
 assert.equal(loaded.values.garbage,undefined);assert.equal(loaded.values['palette.primary'],undefined);assert.deepEqual(loaded.locks,s.locks);
});
test('全248衣装の手動選択とプロンプト変換',()=>{
 let count=0;
 for(const slot of c.SLOT_ORDER){
  for(const garment of c.garmentOptions(slot)){
   const initial=c.emptyState('full'),r=c.selectField(initial,'garment.'+slot,garment.id);
   assert.ok(r.ok,garment.id+': '+r.message);
   assert.ok(c.validateState(r.state).ok,garment.id);
   const prompt=c.outputPrompts(r.state);
   assert.ok(prompt.valid,garment.id+' failed model validation');
   assert.ok(prompt.detailed&&prompt.short&&prompt.ja,garment.id+' empty output');
   count++;
  }
 }
 assert.equal(count,c.catalog.singleGarments.length+c.catalog.ensembles.length);
});

test('固定アウターがセット衣装と競合しても上下衣を揃える',()=>{
 let s=choose(c.initialState(),'garment.outer','cb_tailcoat');const r=rng(774);
 for(let i=0;i<250;i++){
  const a=c.rerollAll(s,r);assert.ok(a.ok,a.message);
  assert.equal(c.valueOf(a.state,'garment.outer'),'cb_tailcoat');
  assert.ok(c.garmentOf(a.state,'full')||(c.garmentOf(a.state,'upper')&&c.garmentOf(a.state,'lower')));
  assert.ok(c.outputPrompts(a.state).valid);
  s=a.state;
 }
});
test('明示的に固定した空欄は勝手に補わない',()=>{
 const s=c.toggleLock(c.toggleLock(choose(c.emptyState(),'garment.outer','cb_tailcoat'),'garment.upper'),'garment.lower');
 const a=c.rerollAll(s,rng(212));assert.ok(a.ok,a.message);
 assert.equal(c.valueOf(a.state,'garment.upper'),null);assert.equal(c.valueOf(a.state,'garment.lower'),null);
});
