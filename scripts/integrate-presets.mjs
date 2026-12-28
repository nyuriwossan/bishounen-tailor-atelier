// Read-only imports from the original, pinned snapshot. Deterministic projected
// presets: source IDs remain unchanged, and omitted paths are recorded per recipe.
import fs from 'node:fs';
import {presets} from '../reference/src/data/legacy/presets.js';
import * as c from '../src/core.js';
const outputs=[],skipped=[];
const slotLabels={inner:'inner',outer:'outer',middle:'middle',upper:'upper',lower:'lower',full:'full'};
const typeMap={headwear:'cb_acc_headwear',footwear:'cb_acc_shoes',handwear:'cb_acc_gloves',legwear:'cb_acc_legwear'};
const directGarments={fitted_trousers:'cb_trousers',straight_trousers:'cb_trousers',tapered_trousers:'cb_trousers',wide_trousers:'cb_trousers',flared_trousers:'cb_trousers',cropped_trousers:'cb_trousers',ankle_pants:'cb_trousers',shorts:'cb_shorts',tailored_shorts:'cb_shorts',high_collar_shirt:'cb_shirt',band_collar_shirt:'cb_shirt',ruffled_shirt:'cb_shirt',sheer_overlay_shirt:'cb_shirt',cropped_vest:'tailored_vest',full_back_cape:'cb_cape',shoulder_cape:'cb_cape',long_sleeved_cardigan:'cb_cardigan'};
const directionByStyle={royal:'atelier_royal',baroque:'atelier_royal',ceremonial:'atelier_royal',military:'atelier_knight',gothic:'atelier_gothic',romantic_goth:'atelier_gothic',victorian:'atelier_gothic',steampunk:'atelier_gothic',dark_academia:'atelier_gentleman',classical:'atelier_gentleman',minimal:'atelier_gentleman',old_money:'atelier_gentleman',smart_casual:'atelier_gentleman',casual:'atelier_street',street:'atelier_street',preppy:'atelier_gentleman',workwear:'atelier_street',utility:'atelier_street',techwear:'atelier_future',cyberpunk:'atelier_future',futuristic:'atelier_future',theatrical:'atelier_stage',idol_stage:'atelier_stage',fantasy_adventurer:'atelier_magic'};
const directionsForWorld={japanese:'atelier_eastern',chinese:'atelier_eastern',mythic_world:'atelier_magic',ocean_fantasy:'atelier_magic',academic_fantasy:'atelier_magic',dark_fantasy:'atelier_gothic',sci_fi:'atelier_future',retro_future:'atelier_future'};
for(const p of presets){
 const patch=p.patch,base=c.getGarment(patch.garment?.subtype),slot=c.slotsFor(base)[0];
 if(!base||!slot){skipped.push({id:p.id,labelJa:p.labelJa,reason:'原本に具体的な主衣装がない'});continue;}
 if(['full_mascot_suit','object_mascot_suit'].includes(base.id)||patch.parts?.creature_motif){skipped.push({id:p.id,labelJa:p.labelJa,reason:'題材差し込みを伴う動物／完全マスコット専用構造は未対応'});continue;}
 let s=c.emptyState('full'),omitted=[];
 const set=(key,value,path=key)=>{
  if(value==null||value==='')return false;
  const a=c.selectField(s,key,value,{manual:false,autoLock:false});
  if(a.ok&&c.valueOf(a.state,key)===value){s=a.state;return true;}
  omitted.push(path);return false;
 };
 set('garment.'+slot,base.id);
 const concept=patch.concept||{},world=concept.worldview,style=concept.primaryStyle;
 const dir=directionsForWorld[world]||directionByStyle[style];
 if(dir&&c.styleDirections.some(d=>d.id===dir))set('direction',dir);
 for(const [from,to] of [['worldview','worldview'],['primaryStyle','style'],['era','era'],['role','role'],['occasion','occasion'],['season','season'],['motif','motif']])if(concept[from])set(to,concept[from],'concept.'+from);
 for(const key of Object.keys(concept))if(!['worldview','primaryStyle','era','role','occasion','season','motif'].includes(key))omitted.push('concept.'+key);
 for(const role of c.ROLES)if(patch.palette?.[role])set('palette.'+role,patch.palette[role],'palette.'+role);
 if(patch.palette?.scheme)omitted.push('palette.scheme');
 if(patch.palette?.primary)set('colorRole.'+slot,'primary');
 if(patch.palette?.secondary)set('subColorRole.'+slot,'secondary');
 for(const [key,value] of Object.entries(patch.silhouette||{})){
  const target=key==='waist'?'part.'+slot+'.waist.line':key+'.'+slot;
  set(target,value,'silhouette.'+key);
 }
 for(const [key,value] of Object.entries(patch.materials||{})){
  if(key==='primary')set('material.'+slot,value,'materials.'+key);
  else if(key in c.materialExtras)set(key+'.'+slot,value,'materials.'+key);
  else if(key==='patterns'){const first=Array.isArray(value)?value[0]:value;if(typeof first==='string')set('pattern.'+slot,first,'materials.patterns');else omitted.push('materials.patterns');if(Array.isArray(value)&&value.length>1)omitted.push('materials.patterns[1+]');}
  else omitted.push('materials.'+key);
 }
 const parts=patch.parts||{};
 for(const [name,raw] of Object.entries(parts)){
  if(raw==null||raw==='no_vest'||raw==='no_cover_up'||raw==='no_headwear'||raw==='no_garter')continue;
  const val=typeof raw==='string'?raw:raw.type;
  if(!val){omitted.push('parts.'+name);continue;}
  if(name==='mermaid_tail_form'){set('mermaidTail.'+slot,val,'parts.'+name);continue;}
  if(name==='sleeves'&&val==='fitted_long_sleeves'){
    set('part.'+slot+'.sleeves.width','fitted_sleeves','parts.sleeves.width');
    set('part.'+slot+'.sleeves.length','long_sleeves','parts.sleeves.length');continue;
  }
  const field=c.detailFields(s,slot).find(f=>f.key.startsWith('part.')&&c.choices(s,f.key).some(o=>o.id===val));
  if(field){set(field.key,val,'parts.'+name);continue;}
  const accs=c.catalog.accessoryTypes.filter(a=>a.axes.some(ax=>ax.key==='type'&&ax.options.some(o=>o.id===val)));
  const acc=accs.find(a=>a.id===typeMap[name])||accs[0];
  if(acc){
   set('accessory.'+acc.id+'.type',val,'parts.'+name);
   if(typeof raw==='object')for(const [a,v] of Object.entries(raw))if(a!=='type')set('accessory.'+acc.id+'.'+a,v,'parts.'+name+'.'+a);
   continue;
  }
  if(['bottoms','inner_shirt','vest','cover_up'].includes(name)){
   const id=directGarments[val]||val,g=c.getGarment(id),other=c.slotsFor(g)[0];
   // A legacy single-layer accessory cannot be made a second garment inside a
   // current ensemble without conflicting. Never delete the principal garment.
   if(other&&other!==slot&&!c.valueOf(s,'garment.'+other)&&!base.ensemble){
    const before=s;
    const r=c.selectField(s,'garment.'+other,id,{manual:false,autoLock:false});
    if(r.ok&&c.valueOf(r.state,'garment.'+slot)===base.id){s=r.state;if(id!==val)omitted.push('parts.'+name+'（形状の一部）');continue;}
    s=before;
   }
  }
  omitted.push('parts.'+name);
 }
 const items=patch.decorations?.items||[];
 for(const [i,d] of items.entries()){
  if(i>1){omitted.push('decorations.items['+i+']');continue;}
  const key='decor.'+slot+'.'+(i+1);
  if(set(key,d.type,'decorations.items['+i+'].type')){
   if(d.placements?.length){set(key+'.location',d.placements[0],'decorations.items['+i+'].placements');if(d.placements.length>1)omitted.push('decorations.items['+i+'].placements[1+]');}
   if(d.color||d.role||d.quantity||d.size)omitted.push('decorations.items['+i+'].style');
  }
 }
 if(patch.decorations?.density!=null)omitted.push('decorations.density');
 for(const item of patch.condition?.items||[]){
  const type=item.group==='treatment'?'treatment':'condition',key=type+'.'+slot;
  if(c.valueOf(s,key)){omitted.push('condition.items.'+item.type);continue;}
  set(key,item.type==='repaired'?'mend_marks':item.type,'condition.items.'+item.type);
  if(item.severity||item.extent||item.placements?.length)omitted.push('condition.items.'+item.type+'.detail');
 }
 // No invented clothing: if single lead garment is not a full ensemble, include
 // only the documented pieces and label it as lead-garment adaptation.
 const complete=c.garmentOf(s,'full')||c.garmentOf(s,'upper')&&c.garmentOf(s,'lower');
 if(!complete)omitted.push('衣装構成（原本の主衣装のみ）');
 if(!c.validateState(s).ok||!c.outputPrompts(s).valid||!c.valueOf(s,'garment.'+slot)){skipped.push({id:p.id,labelJa:p.labelJa,reason:'変換後の衣装整合性を保証できない'});continue;}
 outputs.push({id:p.id,labelJa:p.labelJa,summaryJa:p.summaryJa,groupJa:p.categoryId,searchAliases:p.searchAliases||[],en:base.en,values:s.values,omitted:[...new Set(omitted)],complete:Boolean(complete)});
}
fs.writeFileSync(new URL('../src/preset-data.js',import.meta.url),'// Generated from pinned original presets by scripts/integrate-presets.mjs.\nexport const importedPresets='+JSON.stringify(outputs)+';\n');
fs.writeFileSync(new URL('../data/preset-integration.json',import.meta.url),JSON.stringify({source:'nyuriwossan/outfit-prompt-workshop@068b1892dc209afb300b8a4eddaa62f825f9f2e0',imported:outputs.map(({id,labelJa,omitted,complete})=>({id,labelJa,omitted,complete})),skipped},null,2)+'\n');
console.log('presets',outputs.length,'complete',outputs.filter(p=>p.complete).length,'partial',outputs.filter(p=>!p.complete).length,'skipped',skipped.length);
