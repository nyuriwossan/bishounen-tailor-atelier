import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../src/core.js';

test('既存の主要辞書・全部位軸・小物軸を適合する文脈で手動選択',()=>{
 const visited=new Set(),empty=c.emptyState('full');
 const select=(s,key,id)=>{const r=c.selectField(s,key,id);assert.ok(r.ok,key+' / '+id+' / '+r.message);assert.equal(c.valueOf(r.state,key),id);return r.state};
 const exercise=(s,key,semantic=key)=>{
  for(const o of c.choices(s,key)){
   const token=semantic+'|'+o.id;if(visited.has(token))continue;
   const n=select(s,key,o.id);assert.ok(c.validateState(n).ok,token);assert.deepEqual(c.loadState(JSON.stringify(n)),n,token);
   visited.add(token);
  }
 };
 const seed=c.setMode(c.initialState(),'full');
 exercise(seed,'styling.1');
 for(const g of ['cb_cardigan','cb_hoodie']){const garment=c.getGarment(g);exercise(select(seed,'garment.'+c.slotsFor(garment)[0],g),'styling.1');}
 exercise(select(seed,'accessory.cb_acc_belt.type','cb_belt_plain'),'styling.1');
 for(const p of c.importedPresets)exercise(c.applyPreset(empty,p.id).state,'styling.1');
 for(const o of c.styling)assert.ok(visited.has('styling.1|'+o.id),'Unreachable styling '+o.id);
 for(const k of ['direction','worldview','style','palette.primary'])exercise(seed,k);
 for(const slot of c.SLOT_ORDER)for(const garment of c.garmentOptions(slot)){
  const s=select(empty,'garment.'+slot,garment.id);
  for(const t of ['fit','length','material','pattern','colorRole','subColorRole'])exercise(s,t+'.'+slot,t);
  for(const d of c.catalog.partTypes)for(const a of d.axes){
   const prefix='part.'+slot+'.'+d.id+'.',k=prefix+a.key,sem='part.'+d.id+'.'+a.key;
   if(a.showWhen){
    for(const id of a.showWhen.in||[])if(c.choices(s,prefix+a.showWhen.axis).some(o=>o.id===id))exercise(select(s,prefix+a.showWhen.axis,id),k,sem);
   }else exercise(s,k,sem);
  }
  const k='decor.'+slot+'.1';exercise(s,k,'decor');
  const deco=select(s,k,c.catalog.decorations[0].id);
  for(const t of ['location','arrangement','quantity','size','color','material'])exercise(deco,k+'.'+t,'decor.'+t);
 }
 for(const d of c.catalog.accessoryTypes){
  const prefix='accessory.'+d.id+'.';exercise(seed,prefix+'type');
  for(const o of c.choices(seed,prefix+'type')){
   const s=select(seed,prefix+'type',o.id);
   for(const a of d.axes.filter(a=>a.key!=='type'))exercise(s,prefix+a.key);
   for(const k of ['color','color2','materialRole','side'])exercise(s,prefix+k);
  }
 }
 for(const d of c.catalog.partTypes)for(const a of d.axes)for(const o of a.options)
  assert.ok(visited.has('part.'+d.id+'.'+a.key+'|'+o.id),'Unreachable part '+d.id+'/'+a.key+'/'+o.id);
 for(const d of c.catalog.accessoryTypes)for(const a of d.axes)for(const o of a.options)
  assert.ok(visited.has('accessory.'+d.id+'.'+a.key+'|'+o.id),'Unreachable accessory '+d.id+'/'+a.key+'/'+o.id);
 for(const [type,options] of [['material',c.catalog.materials],['pattern',c.catalog.patterns],['decor',c.catalog.decorations],['palette.primary',c.catalog.colors]])for(const o of options)
  assert.ok(visited.has(type+'|'+o.id),type+'/'+o.id);
 console.log('Compatible existing dictionary-axis choices exercised:',visited.size);
});
