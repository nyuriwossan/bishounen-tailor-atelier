import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,choices,selectField,removeField,toggleLock,validateState,outputPrompts,loadState,valueOf,locked} from '../src/core.js';

const pick=(s,k,id=choices(s,k)[0]?.id)=>{
 assert.ok(id,'fixture: '+k);const r=selectField(s,k,id);assert.equal(r.ok,true,r.message);return locked(r.state,k)?r.state:toggleLock(r.state,k);
};
test('削除は全モードで対象値と固定だけを解除し、保存形式・出力を維持',()=>{
 for(const mode of ['auto','semi','full']){
  let s=pick(emptyState(mode),'palette.primary','pure_white');
  s=pick(s,'garment.upper','dress_shirt');s=pick(s,'accessory.cb_acc_tie.type');
  const saved=JSON.stringify(s),r=removeField(s,'palette.primary');
  assert.ok(r.ok);assert.equal(JSON.stringify(s),saved);assert.equal(valueOf(r.state,'palette.primary'),null);
  assert.deepEqual(r.state.locks,s.locks.filter(k=>k!=='palette.primary'));
  assert.deepEqual(r.state.values,Object.fromEntries(Object.entries(s.values).filter(([k])=>k!=='palette.primary')));
  assert.equal(r.state.mode,mode);assert.deepEqual(loadState(JSON.stringify(r.state)),r.state);
  assert.ok(validateState(r.state).ok);assert.ok(outputPrompts(r.state).valid);
  assert.notEqual(outputPrompts(r.state).ja,outputPrompts(s).ja);
  assert.equal(removeField(r.state,'palette.primary').ok,false);
 }
});
test('親項目の明示削除は直属の部品・固定・依存着こなしのみ解除',()=>{
 let s=pick(emptyState('semi'),'garment.outer','long_coat');
 s=pick(s,'garment.upper','dress_shirt');s=pick(s,'material.outer');s=pick(s,'fit.outer');
 s=pick(s,'decor.outer.1');s=pick(s,'decor.outer.1.size');
 s=pick(s,'decor.outer.2');s=pick(s,'palette.primary','pure_white');
 s=pick(s,'accessory.cb_acc_tie.type');s=pick(s,'accessory.cb_acc_tie.color');
 s=pick(s,'special.wings.type','angel_wings');s=pick(s,'special.wings.size');
 // Fixed empty field under removed parent should be cleared too; unrelated empty lock retained.
 s=toggleLock(s,'pattern.outer');s=toggleLock(s,'palette.gem');
 const tieStyle=choices(s,'styling.1').find(o=>o.requiresFeature==='tie');
 if(tieStyle)s=pick(s,'styling.1',tieStyle.id);
 const check=(before,k,removed)=>{
  const r=removeField(before,k);assert.ok(r.ok);const out=r.state;
  assert.deepEqual(out.values,Object.fromEntries(Object.entries(before.values).filter(([key])=>!removed.includes(key))));
  assert.deepEqual(out.locks,before.locks.filter(key=>!removed.includes(key)));
  assert.ok(validateState(out).ok);assert.ok(outputPrompts(out).valid);assert.deepEqual(loadState(JSON.stringify(out)),out);
  return out;
 };
 s=check(s,'decor.outer.1',['decor.outer.1','decor.outer.1.size']);
 s=check(s,'accessory.cb_acc_tie.type',['accessory.cb_acc_tie.type','accessory.cb_acc_tie.color',...(tieStyle?['styling.1']:[])]);
 s=check(s,'special.wings.type',['special.wings.type','special.wings.size']);
 s=check(s,'garment.outer',['garment.outer','fit.outer','material.outer','decor.outer.2','pattern.outer']);
 assert.ok(locked(s,'palette.gem'));assert.ok(locked(s,'garment.upper'));assert.ok(locked(s,'palette.primary'));
});
test('衣装系統と世界観は別々に削除できる',()=>{
 let s=pick(emptyState('semi'),'direction','atelier_royal');s=pick(s,'worldview',valueOf(s,'worldview'));
 const old=s,r=removeField(s,'direction');
 assert.ok(r.ok);assert.equal(valueOf(r.state,'direction'),null);assert.equal(valueOf(r.state,'worldview'),valueOf(old,'worldview'));assert.ok(locked(r.state,'worldview'));
 assert.equal(valueOf(r.state,'style'),valueOf(old,'style'));assert.ok(!locked(r.state,'direction'));
});
