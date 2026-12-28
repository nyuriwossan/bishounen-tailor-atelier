import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../src/core.js';
import {installChoiceTouch} from '../src/touch.js';
import fs from 'node:fs';
const choose=(s,key,id)=>{const r=c.selectField(s,key,id);assert.ok(r.ok,key+' '+id+' '+r.message);return r.state;};
test('全追加辞書（文脈、形状、素材、状態、特殊軸）の手動選択・出力・保存',()=>{
 let count=0;
 const seed=c.initialState();
 const check=(s,key,o)=>{
  const n=choose(s,key,o.id),p=c.outputPrompts(n);
  assert.equal(c.valueOf(n,key),o.id);assert.ok(c.validateState(n).ok);assert.ok(p.valid);assert.ok(p.detailed&&p.short&&p.ja);assert.match(p.ja,new RegExp(o.labelJa.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  assert.deepEqual(c.loadState(JSON.stringify(n)),n);count++;
 };
 for(const k of Object.keys(c.contextFields))for(const o of c.choices(seed,k))check(seed,k,o);
 for(const k of [...Object.keys(c.detailExtras),...Object.keys(c.materialExtras),...Object.keys(c.conditionOptions)]){
  let s=k==='mermaidTail'?choose(c.emptyState('full'),'garment.full','mermaid_tail'):seed;
  const slot=k==='lowerVolume'?'lower':k==='mermaidTail'?'full':'outer',key=k+'.'+slot;
  for(const o of c.choices(s,key))check(s,key,o);
 }
 for(const g of c.specialGroups){
  const key='special.'+g.id+'.type',opts=c.choices(seed,key);
  for(const o of opts)check(seed,key,o);
  const s=choose(c.setMode(seed,'full'),key,opts[0].id);
  for(const axis of g.axes.filter(a=>a.key!=='type'))for(const o of c.choices(s,'special.'+g.id+'.'+axis.key))check(s,'special.'+g.id+'.'+axis.key,o);
 }
 assert.equal(count,383); // 167 context + 31 details + 10 fabric + 52 conditions + 123 special.
});
test('全プリセットの採用、主要衣装、全形式、保存互換、固定の保護',()=>{
 assert.equal(c.importedPresets.length,180);
 let complete=0;
 for(const p of c.importedPresets){
  const r=c.applyPreset(c.emptyState('full'),p.id);assert.ok(r.ok,p.id);const s=r.state;
  assert.deepEqual(s.values,p.values,p.id);assert.ok(c.validateState(s).ok,p.id);assert.deepEqual(c.loadState(JSON.stringify(s)),s);
  const q=c.outputPrompts(s);assert.ok(q.valid&&q.detailed&&q.short&&q.ja,p.id);
  if(p.complete)complete++;
  const fixed=c.toggleLock(c.initialState(),'palette.primary'),r2=c.applyPreset(fixed,p.id);
  assert.equal(c.valueOf(r2.state,'palette.primary'),c.valueOf(fixed,'palette.primary'),p.id);
  if(!r2.ok)assert.deepEqual(r2.state,fixed,p.id);
 }
 assert.equal(complete,155);
});
test('状態・加工・特殊パーツの英語、連動色と固定子項目',()=>{
 let s=c.initialState();s=c.setMode(s,'full');
 s=choose(s,'condition.outer','rain_soaked');
 s=choose(s,'treatment.outer','patchwork');
 s=choose(s,'special.wings.type','angel_wings');s=choose(s,'special.wings.color','wing_color_primary');s=choose(s,'special.wings.size','wing_large');
 s=c.toggleLock(s,'special.wings.size');s=c.toggleLock(s,'condition.outer');s=c.toggleLock(s,'treatment.outer');
 const out=c.outputPrompts(s);
 assert.match(out.detailed,/rain-soaked/);assert.match(out.short,/patchwork panels/);assert.match(out.short,/large deep navy angel wings/);
 for(let i=0;i<30;i++){const r=c.rerollAll(s);assert.ok(r.ok,r.message);assert.equal(c.valueOf(r.state,'special.wings.type'),'angel_wings');for(const k of s.locks)assert.equal(c.valueOf(r.state,k),c.valueOf(s,k));s=r.state;}
 const r=c.selectField(s,'special.wings.type',null);assert.equal(r.ok,false);assert.deepEqual(r.state,s);
});
test('旧v1.0.1ドラフト：完全保持し、旧プロンプトも変更しない',()=>{
 const fixture=JSON.parse(fs.readFileSync(new URL('./v101-fixture.json',import.meta.url)));
 for(const {state,prompts} of fixture){assert.deepEqual(c.loadState(JSON.stringify(state)),state);const p=c.outputPrompts(state);assert.deepEqual([p.detailed,p.short,p.ja],prompts);}
});
test('タッチ1回で即時選択・疑似click抑制、スクロール・キャンセル・連打・マウス・キー',()=>{
 let handlers={},calls=0;const app={addEventListener(k,fn){handlers[k]=fn}};
 const b={disabled:false,getBoundingClientRect(){return {left:0,right:100,top:0,bottom:100}}};
 const suppress=installChoiceTouch(app,()=>calls++);
 const ev=(x=20,y=20,over={})=>({target:{closest:()=>b},pointerType:'touch',pointerId:1,isPrimary:true,clientX:x,clientY:y,detail:1,cancelable:true,preventDefault(){},...over});
 const tap=()=>{handlers.pointerdown(ev());handlers.pointerup(ev());};
 tap();assert.equal(calls,1);assert.equal(suppress(ev()),true);assert.equal(suppress(ev()),false);
 handlers.pointerdown(ev());handlers.pointermove(ev(20,50));handlers.pointerup(ev(20,50));assert.equal(calls,1);
 handlers.pointerdown(ev());handlers.pointercancel(ev());handlers.pointerup(ev());assert.equal(calls,1);
 tap();tap();assert.equal(calls,3);assert.equal(suppress(ev()),true);
 handlers.pointerdown(ev(20,20,{pointerType:'mouse'}));handlers.pointerup(ev(20,20,{pointerType:'mouse'}));assert.equal(calls,3);assert.equal(suppress(ev(20,20,{pointerType:'mouse'})),false);
 tap();assert.equal(suppress(ev(0,0,{detail:0})),false);assert.equal(calls,4);
});
