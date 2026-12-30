import {buildKnowledge} from './gacha/knowledge.js?v=1.2.0-rc.1';
import {planConcept} from './gacha/concept.js?v=1.2.0-rc.1';
import {FUSIONS} from './gacha/fusions.js';
import {scoreOutfit,historySimilarity,THRESHOLDS,NOVELTY} from './gacha/score.js?v=1.2.0-rc.1';
import {entryFamily,entryKey,raffleEnabled,buildDictionary} from './dictionary.js?v=1.2.0-rc.1';
import {RAFFLE_CATEGORIES, raffleSettings, weightedPick, drawPalette} from './raffle.js?v=1.2.0-rc.1';
export {RAFFLE_CATEGORIES, RAFFLE_OPTIONS, DEFAULT_RAFFLE} from './raffle.js?v=1.2.0-rc.1';
import {catalog,getGarment,getPartType,getAccessoryType,getOption,partTypesFor,lengthOptionsFor,garmentLocations,getColor,getMaterial,getPattern,getFit,getLength,getDecoration} from '../reference/src/catalog/index.js';
import {worldviews,styles,styling} from '../reference/src/data/legacy/reserve.js';
import {createOutfit,createGarment,createPart,createDecoration,createAccessory,validateOutfit} from '../reference/src/model/schema.js';
import {axisActive} from '../reference/src/model/resolve.js';
import {coverageOverlap} from '../reference/src/model/coverage.js';
import {detailed,short,japaneseStructure,issues} from '../reference/src/gen/compose.js';
import {activeWarnings} from '../reference/src/model/warnings.js';
import {styleDirections,imageManifest} from './phase2-data.js?v=1.1.0-rc.4';
import {contextFields,contextLabels,detailExtras,materialExtras,conditionOptions,specialGroups,specialGroup,conditionPhrase,specialPhrase} from './expanded-data.js';
import {importedPresets} from './preset-data.js';
export {contextFields,contextLabels,detailExtras,materialExtras,conditionOptions,specialGroups,importedPresets};

export {catalog,worldviews,styles,styling,styleDirections,imageManifest,getGarment,getPartType,getAccessoryType};
export const STORAGE_KEY='bishounenTailor.v1.draft';
export const SLOT_ORDER=['outer','middle','upper','lower','full','inner'];
export const SLOT_LABEL={outer:'アウター',middle:'中間着・ベスト',upper:'上衣',lower:'下衣',full:'全身・セット衣装',inner:'インナー'};
export const ROLE_LABEL={primary:'主色',secondary:'副色',accent:'差し色',metal:'金属色',gem:'宝石色'};
export const ROLES=Object.keys(ROLE_LABEL);
export const MODES={auto:'おまかせ',semi:'セミオーダー',full:'フルオーダー'};
const modeNames=Object.keys(MODES), byId=(a,id)=>a.find(x=>x.id===id)||null;
const mapImage=new Map(imageManifest.map(x=>[x.key,x]));
const allGarments=[...catalog.singleGarments,...catalog.ensembles];
export const valueOf=(s,key)=>s.values[key]??null;
export const locked=(s,key)=>s.locks.includes(key);
export const directionOf=s=>byId(styleDirections,valueOf(s,'direction'));
export const garmentOf=(s,slot)=>getGarment(valueOf(s,'garment.'+slot));
export const selectedSlots=s=>SLOT_ORDER.filter(slot=>garmentOf(s,slot));
const copy=s=>({version:1,mode:s.mode,values:{...s.values},locks:[...s.locks]});
export function emptyState(mode='semi'){return {version:1,mode:modeNames.includes(mode)?mode:'semi',values:{},locks:[]};}
export function slotsFor(g){
 if(!g)return [];
 if(g.ensemble||g.group==='cb_group_full')return ['full'];
 if(g.group==='cb_group_inner')return ['inner'];
 if(g.group==='cb_group_lower')return ['lower'];
 if(g.layer==='cb_mid')return ['middle'];
 if(g.group==='cb_group_outer'||g.layer==='outer')return ['outer'];
 return ['upper'];
}
const garmentsBySlot=Object.fromEntries(SLOT_ORDER.map(slot=>[slot,Object.freeze(allGarments.filter(g=>slotsFor(g).includes(slot)))]));
export const garmentOptions=slot=>garmentsBySlot[slot]||[];
const roleOptions=ROLES.map(id=>({id,labelJa:ROLE_LABEL[id]}));
const garmentFieldOptions=[{id:'fit',labelJa:'シルエット'},{id:'length',labelJa:'丈'}];
export const garmentColorRoles=roleOptions;
const garmentParts=new Map(allGarments.map(g=>{
 const parts=partTypesFor(g.id);
 return [g.id,{...parts,allowed:new Set([...parts.core,...parts.more])}];
}));
const locationsByGarment=new Map(allGarments.map(g=>[g.id,garmentLocations(g.id)]));
const fieldsForPrefix=(s,prefix)=>Object.fromEntries(Object.entries(s.values).filter(([k])=>k.startsWith(prefix+'.')).map(([k,v])=>[k.slice(prefix.length+1),v]));
function axisValues(s,prefix,axes){
 const values={};
 for(const {key} of axes){
  const value=s.values[prefix+'.'+key];
  if(value!=null)values[key]=value;
 }
 return values;
}
function axisOptions(def,axis,picked) {
 if(!axis||!axisActive({values:picked},axis))return [];
 const exclusive=def.axes.find(a=>a.options.some(o=>o.id===picked[a.key]&&o.exclusive)&&axisActive({values:picked},a));
 if(exclusive&&exclusive.key!==axis.key)return [];
 return axis.options;
}
function accIsSelected(s,type){return Boolean(valueOf(s,'accessory.'+type+'.type'));}
function explicitPart(s,slot,type,axis){return valueOf(s,'part.'+slot+'.'+type+'.'+axis);}
function hasPart(s,slot,type){
 const g=garmentOf(s,slot);if(!g||!garmentParts.get(g.id).allowed.has(type))return false;
 if(type==='sleeves'&&(explicitPart(s,slot,'sleeves','length')==='sleeveless'||['cb_tank_top','sleeveless_inner_shirt'].includes(g.id)))return false;
 if(type==='collar'&&explicitPart(s,slot,'collar','shape')==='no_collar')return false;
 return true;
}
function hasFeature(s,f){
 if(!f)return true;
 const gs=selectedSlots(s), any=fn=>gs.some(slot=>fn(garmentOf(s,slot),slot));
 switch(f){
 case 'sleeves':return any((g,slot)=>hasPart(s,slot,'sleeves'));
 case 'cuffs':return any((g,slot)=>hasPart(s,slot,'sleeves')&&explicitPart(s,slot,'sleeves','length')!=='short_sleeves');
 case 'collar':return any((g,slot)=>hasPart(s,slot,'collar'));
 case 'buttons':return any((g,slot)=>{const c=explicitPart(s,slot,'closure','type');return c?['button_front','hidden_placket','single_breasted','double_breasted','frog_closures','knot_buttons'].includes(c):(/shirt|vest|coat|jacket|doublet|cassock/.test(g.id)&&!/tshirt|sweatshirt|biker/.test(g.id));});
 case 'tuckable':return Boolean(garmentOf(s,'upper')&&garmentOf(s,'lower'));
 case 'shirt_tuckable':return Boolean(garmentOf(s,'lower')&&/shirt|blouse/.test(garmentOf(s,'upper')?.id||''));
 case 'tie':return accIsSelected(s,'cb_acc_tie');
 case 'scarf':return accIsSelected(s,'cb_acc_scarf');
 case 'belt':return accIsSelected(s,'cb_acc_belt');
 case 'sash':return ['cb_belt_sash','cb_belt_obi'].includes(valueOf(s,'accessory.cb_acc_belt.type'))||any((g,slot)=>Boolean(explicitPart(s,slot,'waist','sash')));
 case 'jacket':return any(g=>g.kind==='cb_kind_jacket');
 case 'coat':return any(g=>g.kind==='cb_kind_coat');
 case 'cardigan':return any(g=>g.id==='cb_cardigan');
 case 'hood':return any((g,slot)=>g.id==='cb_hoodie'||Boolean(explicitPart(s,slot,'cb_hood','shape')));
 case 'layers':return gs.some((a,i)=>gs.slice(i+1).some(b=>garmentOf(s,a).cover.some(z=>garmentOf(s,b).cover.includes(z))&&['outer','middle','inner'].some(k=>a===k||b===k)));
 case 'open_layer':return hasFeature(s,'layers')&&any(g=>['cb_kind_coat','cb_kind_jacket','cb_kind_vest'].includes(g.kind)||g.id==='cb_cardigan');
 default:return false;
 }
}
export function choices(s,key){
 const [type,x,y,z]=key.split('.');
 if(Object.hasOwn(contextFields,type))return contextFields[type];
 if(type==='preset')return importedPresets;
 if(Object.hasOwn(detailExtras,type)){const d=detailExtras[type],g=garmentOf(s,x);return g&&(!d.zone||g.cover.includes(d.zone))&&(!d.ids||d.ids.includes(g.id))?d.options:[];}
 if(Object.hasOwn(materialExtras,type))return garmentOf(s,x)?materialExtras[type].options:[];
 if(Object.hasOwn(conditionOptions,type))return garmentOf(s,x)?conditionOptions[type]:[];
 if(type==='special'){
   const def=specialGroup(x);if(!def)return [];
   if(y!=='type'&&!valueOf(s,'special.'+x+'.type'))return [];
   return def.axes.find(a=>a.key===y)?.options||[];
 }
 switch(type){
 case 'direction':return styleDirections;
 case 'worldview':return worldviews;
 case 'style':return styles;
 case 'garment':return garmentOptions(x);
 case 'palette':return ROLES.includes(x)?catalog.colors:[];
 case 'fit':return garmentOf(s,x)?catalog.fits:[];
 case 'length':return garmentOf(s,x)?lengthOptionsFor(garmentOf(s,x).id):[];
 case 'material':return garmentOf(s,x)?catalog.materials:[];
 case 'pattern':return garmentOf(s,x)?catalog.patterns:[];
 case 'colorRole':case 'subColorRole':return garmentOf(s,x)?roleOptions:[];
 case 'part': {
   const g=garmentOf(s,x),def=getPartType(y);
   if(!g||!def||!garmentParts.get(g.id).allowed.has(y))return [];
   const axis=def.axes.find(a=>a.key===z);
   return axisOptions(def,axis,axisValues(s,'part.'+x+'.'+y,def.axes));
 }
 case 'decor':{
   const g=garmentOf(s,x);if(!g||!['1','2'].includes(y))return [];
   if(!z)return catalog.decorations;
   if(!valueOf(s,'decor.'+x+'.'+y))return [];
   switch(z){case 'location':return locationsByGarment.get(g.id);case 'arrangement':return catalog.arrangements;case 'quantity':return catalog.decorationQuantities;case 'size':return catalog.decorationSizes;case 'color':return roleOptions;case 'material':return catalog.materials;default:return [];}
 }
 case 'accessory':{
   const def=getAccessoryType(x);if(!def)return [];
   if(y==='type')return def.axes.find(a=>a.key==='type')?.options||[];
   if(!accIsSelected(s,x))return [];
   const vals=axisValues(s,'accessory.'+x,def.axes);
   if(y==='color')return def.color?roleOptions:[];
   if(y==='color2')return def.color2&&axisActive({values:vals},def.color2)?roleOptions:[];
   if(y==='materialRole')return def.material?catalog.materials:[];
   if(y==='side')return def.side?(def.side.mode==='pair'?[{id:'both',labelJa:'左右両方'}]:[]).concat([{id:'left',labelJa:'左'},{id:'right',labelJa:'右'}]):[];
   return axisOptions(def,def.axes.find(a=>a.key===y),vals);
 }
 case 'styling':{
   const other=byId(styling,valueOf(s,'styling.'+(x==='1'?'2':'1')));
   return styling.filter(d=>hasFeature(s,d.requiresFeature)&&(!other||other.id!==d.id&&(!other.exclusiveGroup||other.exclusiveGroup!==d.exclusiveGroup)));
 }
 default:return [];
 }
}
export function fieldLabel(key){
 const [t,x,y,z]=key.split('.');
 if(Object.hasOwn(contextLabels,t))return contextLabels[t];
 if(t==='preset')return '完成衣装プリセット';
 if(Object.hasOwn(detailExtras,t))return detailExtras[t].label;
 if(Object.hasOwn(materialExtras,t))return materialExtras[t].label;
 if(Object.hasOwn(conditionOptions,t))return t==='condition'?'衣装の状態':'衣装の加工';
 if(t==='special'){const d=specialGroup(x);return [d?.labelJa,y!=='type'&&d?.axes.find(a=>a.key===y)?.labelJa].filter(Boolean).join('・');}
 switch(t){
 case 'direction':return '衣装系統';case 'worldview':return '世界観';case 'style':return '様式';
 case 'garment':return SLOT_LABEL[x]||key;case 'palette':return ROLE_LABEL[x]||key;
 case 'fit':return 'シルエット';case 'length':return '丈';case 'material':return '素材';case 'pattern':return '柄';
 case 'colorRole':return '衣装の主色';case 'subColorRole':return '衣装の副色';
 case 'part':return [getPartType(y)?.labelJa,getPartType(y)?.axes.find(a=>a.key===z)?.labelJa].filter(Boolean).join('・');
 case 'decor':return z?({location:'位置',arrangement:'配置',quantity:'数量',size:'サイズ',color:'色',material:'素材'}[z]||z):'装飾 '+y;
 case 'accessory':{const def=getAccessoryType(x);return y==='type'?(def?.labelJa||x):([def?.labelJa,{color:'色',color2:'宝石・副色',materialRole:'素材',side:'左右'}[y]||def?.axes.find(a=>a.key===y)?.labelJa].filter(Boolean).join('・'));}
 case 'styling':return '着こなし '+x;default:return key;
 }
}
export function itemFor(s,key){const id=valueOf(s,key);if(!id)return null;return byId(choices(s,key),id);}
export function labelFor(s,key){return itemFor(s,key)?.labelJa||valueOf(s,key)||'未指定';}
export function imageFor(key,id){
 let [t,x,y,z]=key.split('.'),ref;
 if(t==='direction')ref='styleDirection:'+id;
 if(t==='preset')ref='preset:'+id;
 if(t==='special')ref='specialOption:'+x+':'+y+':'+id;
 if(Object.hasOwn(detailExtras,t)||Object.hasOwn(materialExtras,t)||Object.hasOwn(conditionOptions,t)||t==='pattern')ref=t+':'+id;
 if(t==='garment')ref='garment:'+id;
 if(t==='part')ref='partOption:'+y+':'+z+':'+id;
 if(t==='decor'&&!z)ref='decoration:'+id;
 if(t==='accessory'&&y==='type')ref='accessoryOption:'+x+':type:'+id;
 if(t==='material'||t==='accessory'&&y==='materialRole'||t==='decor'&&z==='material')ref='material:'+id;
 return ref?mapImage.get(ref)?.image:null;
}
function conflicts(s){
 const full=garmentOf(s,'full');if(!full)return [];
 const bad=['upper','lower','middle',...(full.ensemble?['outer','inner']:[])].filter(slot=>garmentOf(s,slot));
 return bad.map(slot=>['garment.full','garment.'+slot]);
}
function prune(s,{removeInvalidLocks=false}={}){
 const removed=[];
 let changed=true;
 while(changed){
  changed=false;
  for(const [k,v] of Object.entries(s.values)){
   if(v!==null&&!choices(s,k).some(o=>o.id===v)){
    if(locked(s,k)&&!removeInvalidLocks)return {ok:false,message:'固定中の「'+fieldLabel(k)+'」が新しい設定に適合しません。固定を解除してから変更してください。'};
    if(removeInvalidLocks)s.locks=s.locks.filter(l=>l!==k);
    delete s.values[k];removed.push(k);changed=true;
   }
  }
 }
 return {ok:true,removed};
}
function reject(s,message){return {ok:false,state:s,message};}
function success(s,message=''){return {ok:true,state:s,message};}
export function selectField(original,key,id,{manual=true,autoLock=true}={}){
 if(key==='preset')return id?applyPreset(original,id):reject(original,'衣装見本を選んでください。');
 const s=copy(original);
 if(!validFieldKey(key))return reject(original,'未知の選択項目です。');
 if(id!==null&&!choices(s,key).some(x=>x.id===id))return reject(original,'選択できない項目です。先に衣装や前提条件を確認してください。');
 if(!manual&&locked(s,key))return reject(original,'固定中の項目は引き直せません。');
 if(id===null)delete s.values[key];else s.values[key]=id;
 if(manual&&key==='direction'&&id){const d=byId(styleDirections,id);if(d){if(!locked(s,'worldview')&&!d.worldviewIds.includes(valueOf(s,'worldview')))s.values.worldview=d.worldviewIds[0];if(!locked(s,'style')&&!d.styleIds.includes(valueOf(s,'style')))s.values.style=d.styleIds[0];}}
 if(key.startsWith('garment.')&&id){
  for(const pair of conflicts(s)){
   const other=pair.find(k=>k!==key);
   if(!pair.includes(key)||!other)continue;
   if(locked(s,other))return reject(original,'「'+fieldLabel(other)+'」が固定されているため、衣装構成を変更できません。');
   delete s.values[other];
  }
 }
 if(manual&&autoLock&&s.mode==='semi'&&!locked(s,key))s.locks.push(key);
 const result=prune(s);
 if(!result.ok)return reject(original,result.message);
 return success(s,result.removed.length?'適合しない未固定の設定を'+result.removed.length+'件解除しました。':'');
}
// Explicit deletion is different from choosing “none”: never auto-lock a
// cleared field, and remove dependent settings that cannot exist without it.
export function removeField(original,key){
 if(!validFieldKey(key)||valueOf(original,key)===null)return reject(original,'削除する選択項目がありません。');
 const s=copy(original),[t,x,y,z]=key.split('.');
 const child=k=>t==='garment'?dependsOnSlot(k,x):
  t==='decor'&&!z?k.startsWith(key+'.'):
  (t==='accessory'||t==='special')&&y==='type'?k.startsWith(t+'.'+x+'.')&&k!==key:false;
 const removing=k=>k===key||child(k);
 const before=Object.keys(s.values).length;
 for(const k of Object.keys(s.values))if(removing(k))delete s.values[k];
 s.locks=s.locks.filter(k=>!removing(k));
 prune(s,{removeInvalidLocks:true});
 const count=before-Object.keys(s.values).length-1;
 return success(s,'削除しました。'+(count>0?'関連する設定も'+count+'件解除しました。':''));
}
export function toggleLock(original,key){
 const s=copy(original);if(!validFieldKey(key))return s;if(locked(s,key))s.locks=s.locks.filter(k=>k!==key);else s.locks.push(key);return s;
}
export function setMode(original,mode){return modeNames.includes(mode)?{...copy(original),mode}:original;}
export function unlockAll(original){return {...copy(original),locks:[]};}
function validFieldKey(key){
 const [t,x,y,z,...extra]=key.split('.');if(extra.length)return false;
 if(['direction','worldview','style',...Object.keys(contextFields)].includes(t))return !x;
 if(Object.hasOwn(detailExtras,t)||Object.hasOwn(materialExtras,t)||Object.hasOwn(conditionOptions,t))return SLOT_ORDER.includes(x)&&!y;
 if(t==='special')return Boolean(specialGroup(x)?.axes.some(a=>a.key===y))&&!z;
 if(t==='palette')return ROLES.includes(x)&&!y;
 if(['garment','fit','length','material','pattern','colorRole','subColorRole'].includes(t))return SLOT_ORDER.includes(x)&&!y;
 if(t==='part')return SLOT_ORDER.includes(x)&&Boolean(getPartType(y)?.axes.some(a=>a.key===z));
 if(t==='decor')return SLOT_ORDER.includes(x)&&['1','2'].includes(y)&&(!z||['location','arrangement','quantity','size','color','material'].includes(z));
 if(t==='accessory')return Boolean(getAccessoryType(x))&&!z&&(['color','color2','materialRole','side'].includes(y)||getAccessoryType(x).axes.some(a=>a.key===y));
 if(t==='styling')return ['1','2'].includes(x)&&!y;
 return false;
}
export function loadState(raw){
 try{
  const x=typeof raw==='string'?JSON.parse(raw):raw;
  if(!x||x.version!==1||!modeNames.includes(x.mode)||!x.values||typeof x.values!=='object'||Array.isArray(x.values)||!Array.isArray(x.locks))return null;
  const s=emptyState(x.mode);
  for(const [k,v] of Object.entries(x.values))if(/^[A-Za-z_0-9.]+$/.test(k)&&validFieldKey(k)&&typeof v==='string')s.values[k]=v;
  // Drop unknown values before restoring locks; malformed state should not crash the UI.
  if(conflicts(s).length)return null;
  const p=prune(s);if(!p.ok)return null;
  s.locks=[...new Set(x.locks.filter(k=>typeof k==='string'&&/^[A-Za-z_0-9.]+$/.test(k)&&validFieldKey(k)))];
  return s;
 }catch{return null;}
}
export function validateState(s){
 const errors=conflicts(s).map(p=>p.join(' / '));
 for(const [k,v] of Object.entries(s.values))if(!choices(s,k).some(x=>x.id===v))errors.push('invalid '+k+':'+v);
 return {ok:!errors.length,errors};
}
const pick=(a,rng)=>a.length?a[Math.min(a.length-1,Math.floor(rng()*a.length))]:null;
function shuffled(a,rng){return a.map(v=>({v,r:rng()})).sort((a,b)=>a.r-b.r).map(x=>x.v);}
const recipe=(direction,worlds,garments)=>({direction,worlds,garments});
export const recipes=[
 recipe('atelier_royal',['western_fantasy','historical_western'],{outer:'long_coat',middle:'brocade_vest',upper:'dress_shirt',lower:'cb_trousers'}),
 recipe('atelier_royal',['historical_western','western_fantasy'],{outer:'cb_tailcoat',middle:'tailored_vest',upper:'poet_shirt',lower:'cb_breeches'}),
 recipe('atelier_royal',['western_fantasy'],{full:'royal_uniform'}),
 recipe('atelier_knight',['western_fantasy','historical_western'],{outer:'cb_breastplate',middle:'quilted_gambeson',upper:'cb_tunic',lower:'cb_trousers'}),
 recipe('atelier_knight',['western_fantasy','historical_western'],{outer:'cb_surcoat',middle:'quilted_gambeson',upper:'cb_tunic',lower:'cb_breeches'}),
 recipe('atelier_knight',['western_fantasy'],{full:'royal_uniform'}),
 recipe('atelier_gothic',['dark_fantasy','historical_western','urban_fantasy'],{outer:'cb_frock_coat',middle:'brocade_vest',upper:'poet_shirt',lower:'cb_trousers'}),
 recipe('atelier_gothic',['dark_fantasy','historical_western','urban_fantasy'],{outer:'cb_tailcoat',upper:'poet_shirt',lower:'cb_skirt'}),
 recipe('atelier_gothic',['dark_fantasy','historical_western'],{full:'cassock',outer:'cb_cape'}),
 recipe('atelier_magic',['western_fantasy','mythic_world','fairy_tale','academic_fantasy'],{outer:'mage_robe',upper:'cb_tunic',lower:'cb_trousers'}),
 recipe('atelier_magic',['western_fantasy','mythic_world','fairy_tale','academic_fantasy'],{outer:'traveling_robe',upper:'poet_shirt',lower:'cb_breeches'}),
 recipe('atelier_magic',['mythic_world','western_fantasy','fairy_tale','academic_fantasy'],{full:'priest_robe',outer:'cb_cape'}),
 recipe('atelier_magic',['ocean_fantasy','desert_fantasy'],{outer:'traveling_robe',upper:'cb_tunic',lower:'cb_trousers'}),
 recipe('atelier_eastern',['japanese'],{full:'kimono',outer:'cb_haori'}),
 recipe('atelier_eastern',['japanese'],{full:'haori_hakama'}),
 recipe('atelier_eastern',['chinese'],{full:'changshan'}),
 recipe('atelier_eastern',['chinese'],{full:'hanfu'}),
 recipe('atelier_eastern',['chinese'],{full:'modern_chinese_outfit'}),
 recipe('atelier_gentleman',['modern'],{outer:'cb_jacket',middle:'tailored_vest',upper:'dress_shirt',lower:'cb_trousers'}),
 recipe('atelier_gentleman',['modern'],{upper:'cb_sweater',lower:'cb_trousers'}),
 recipe('atelier_gentleman',['modern'],{full:'business_suit'}),
 recipe('atelier_street',['modern','urban_fantasy'],{upper:'cb_hoodie',lower:'cargo_pants',outer:'cb_bomber_jacket'}),
 recipe('atelier_street',['modern','urban_fantasy'],{upper:'cb_tshirt',lower:'cb_jeans',outer:'cb_denim_jacket'}),
 recipe('atelier_street',['modern','urban_fantasy'],{upper:'cb_sweatshirt',lower:'joggers'}),
 recipe('atelier_future',['sci_fi','retro_future','post_apocalypse'],{outer:'technical_anorak',upper:'cb_tshirt',lower:'cargo_pants'}),
 recipe('atelier_future',['sci_fi','retro_future','post_apocalypse'],{full:'cb_jumpsuit',outer:'cb_biker_jacket'}),
 recipe('atelier_future',['sci_fi','retro_future','post_apocalypse'],{full:'flight_suit'}),
 recipe('atelier_stage',['modern','western_fantasy','urban_fantasy'],{outer:'cb_bolero',upper:'poet_shirt',lower:'cb_trousers',middle:'brocade_vest'}),
 recipe('atelier_stage',['modern','western_fantasy','urban_fantasy'],{upper:'cb_blouse',lower:'cb_skirt',outer:'cb_tailcoat'}),
 recipe('atelier_stage',['modern','western_fantasy','urban_fantasy'],{full:'idol_stage_outfit'})
];
for(const r of recipes)for(const [slot,id] of Object.entries(r.garments))if(!slotsFor(getGarment(id)).includes(slot))throw new Error('recipe '+slot+':'+id);
// Extend the raffle with distinct complete upstream recipes. Prevent source
// presets with no world or no compatible direction from polluting the cultural filter.
export const importedRecipes=importedPresets.filter(p=>p.complete&&p.values.direction&&p.values.worldview&&styleDirections.find(d=>d.id===p.values.direction)?.worldviewIds.includes(p.values.worldview)).map(p=>({
 direction:p.values.direction,worlds:[p.values.worldview],garments:Object.fromEntries(SLOT_ORDER.filter(slot=>p.values['garment.'+slot]).map(slot=>[slot,p.values['garment.'+slot]])),presetId:p.id
}));
const allRecipes=[...recipes,...importedRecipes];

const familyColors=(base)=>{const c=getColor(base);return c?catalog.colors.filter(x=>x.family===c.family&&x.id!==base).map(x=>x.id):[]};
function preferredOptions(s,key){
 const opts=choices(s,key),dir=directionOf(s),[t,x,y,z]=key.split('.');
 let ids=null;
 if(t==='worldview'&&dir)ids=dir.worldviewIds;
 if(t==='style'&&dir)ids=dir.styleIds;
 if(t==='direction'&&valueOf(s,'worldview')){
  const match=styleDirections.filter(d=>d.worldviewIds.includes(valueOf(s,'worldview'))).map(d=>d.id);if(match.length)ids=match;
 }
 if(t==='garment'&&dir){
   const w=valueOf(s,'worldview'),matching=allRecipes.filter(r=>r.direction===dir.id&&(!w||r.worlds.includes(w)));
   if(matching.length){ids=[...new Set(matching.map(r=>r.garments[x]).filter(Boolean))];}
   else ids=dir.preferGarmentIds;
   // Cultural groups are intentionally restricted to world-specific recipes for automatic selection.
   if(['japanese','chinese'].includes(w))ids=[...new Set(allRecipes.filter(r=>r.worlds.includes(w)).map(r=>r.garments[x]).filter(Boolean))];
 }
 if(t==='material'&&dir)ids=dir.preferMaterialIds;
 if(t==='decor'&&!z&&dir)ids=dir.preferDecorationIds;
 if(t==='palette'&&dir){const base=dir.palette[x];ids=[base,...familyColors(base)];}
 if(t==='accessory'&&y==='type')ids=accessoryPrefs(dir?.id,valueOf(s,'worldview'))[x];
 if(ids){const p=opts.filter(o=>ids.includes(o.id));if(p.length)return p;if(t==='garment'&&['japanese','chinese'].includes(valueOf(s,'worldview')))return [];}
 return opts;
}
const failure=(s,code,message)=>({...reject(s,message),code});
const noRaffleCandidates=exclusions=>exclusions?.size?'抽選対象の設定と固定を満たす別の候補がありません。':'条件に合う別の候補がありません。';
export function rerollField(s,key,rng=Math.random,options={}){
 const {exclusions}=options;
 const enabled=(field,id)=>raffleEnabled(exclusions,field,id);
 const settings=raffleSettings(options);
 if(key==='preset'){
  const pins=protectedFields(s),knowledge=raffleKnowledge();
  const concept=planConcept(s,pins,options,knowledge,styles,worldviews,null,enabled);
  if(concept.code)return failure(s,concept.code,concept.message);
  const pool=[];
  for(const p of shuffled(importedPresets.filter(p=>enabled(key,p.id)),rng)){
   const r=applyPreset(s,p.id);
   if(!r.ok||physicalConflict(r.state)||!honorsExclusions(r.state,s,exclusions,pins))continue;
   if(concept.world&&r.state.values.worldview!==concept.world||concept.explicitStyle&&r.state.values.style!==concept.primary)continue;
   const recipe=concept.recipes.find(f=>Object.values(r.state.values).some(id=>f.bases.includes(id)));
   const result={...r,concept:{...concept,recipe,palette:settings.palette,discoverFusion:options.secondary==='none'?false:undefined}};
   if(settings.palette!=='auto'&&!presetPaletteMatches(r.state,s,pins,options,rng))continue;
   if(options.density&&options.density!=='auto'&&!presetDensityMatches(r.state,pins,options.density))continue;
   const evaluated=evaluateRaffle(result,knowledge,pins,rng);
   if(evaluated)pool.push(evaluated);
   if(pool.length===32)break;
  }
  const result=weightedPick(pool,rng,r=>r.score.cohesion);
  return result||failure(s,'preset-unavailable',exclusions?.size?noRaffleCandidates(exclusions):'固定と抽選設定に合う見本がありません。');
 }
 if(locked(s,key))return reject(s,'固定中です。鍵を解除すると引き直せます。');
 const current=valueOf(s,key);
 if(key.startsWith('palette.')){
  const role=key.split('.')[1];
  const palette=drawPalette(catalog.colors,ROLES,r=>valueOf(s,'palette.'+r),r=>r!==role,directionOf(s),settings,rng,
   (r,id)=>id!==current&&enabled('palette.'+r,id));
  if(palette[role]&&palette[role]!==current)return selectField(s,key,palette[role],{manual:false});
  if(settings.palette!=='auto')return failure(s,'palette-unavailable','指定した配色方針と固定・抽選対象を満たす色がありません。');
 }
 const preferredChoices=preferredOptions(s,key);
 const preferred=preferredChoices.map(o=>o.id);
 const eligible=o=>o.id!==current&&enabled(key,o.id);
 const classic=settings.boldness==='classic';
 const preferredCandidates=classic?preferredChoices.filter(eligible):[];
 let candidates=classic&&(!exclusions?.size||preferredCandidates.length)?preferredCandidates:choices(s,key).filter(eligible);
 while(candidates.length){
  const o=weightedPick(candidates,rng,o=>preferred.includes(o.id)?settings.affinity:settings.outside);
  candidates=candidates.filter(candidate=>candidate!==o);
  const result=selectField(s,key,o.id,{manual:false,autoLock:false});if(result.ok&&!physicalConflict(result.state))return result;
 }
 return reject(s,noRaffleCandidates(exclusions));
}
function dependsOnSlot(key,slot){const [t,x]=key.split('.');return x===slot&&(['fit','length','material','pattern','colorRole','subColorRole','part','decor'].includes(t)||Object.hasOwn(detailExtras,t)||Object.hasOwn(materialExtras,t)||Object.hasOwn(conditionOptions,t));}
function accessoryPrefs(dir,w){
 if(w==='japanese')return {cb_acc_shoes:['geta','cb_shoe_zori','cb_shoe_tabi'],cb_acc_belt:['cb_belt_obi'],cb_acc_hair:['cb_hair_pin']};
 if(w==='chinese')return {cb_acc_shoes:['cb_shoe_boots','cb_shoe_ankle_boots'],cb_acc_belt:['cb_belt_sash'],cb_acc_necklace:['cb_neck_pendant']};
 if(dir==='atelier_street')return {cb_acc_shoes:['sneakers','cb_shoe_ankle_boots'],cb_acc_belt:['cb_belt_plain','utility_belt'],cb_acc_headwear:['cb_hat_beanie','cb_hat_newsboy']};
 if(dir==='atelier_future')return {cb_acc_shoes:['lace_up_boots','cb_shoe_boots'],cb_acc_belt:['utility_belt','cb_belt_harness'],cb_acc_eyewear:['cb_eye_visor','cb_eye_goggles']};
 if(dir==='atelier_gentleman')return {cb_acc_shoes:['cb_shoe_oxfords','cb_shoe_loafers'],cb_acc_tie:['cb_tie_necktie','cb_tie_bow','cb_tie_ascot'],cb_acc_eyewear:['cb_eye_glasses','cb_eye_monocle']};
 if(dir==='atelier_knight')return {cb_acc_shoes:['knee_high_boots','lace_up_boots'],cb_acc_gloves:['hand_gauntlets','hand_gloves'],cb_acc_belt:['cb_belt_sword','cb_belt_plain']};
 if(dir==='atelier_magic')return {cb_acc_shoes:['lace_up_boots','knee_high_boots'],cb_acc_necklace:['cb_neck_pendant'],cb_acc_headwear:['circlet','witch_hat'],cb_acc_belt:['cb_belt_sash']};
 if(dir==='atelier_gothic')return {cb_acc_shoes:['lace_up_boots','knee_high_boots'],cb_acc_tie:['cb_tie_cravat','cb_tie_ribbon'],cb_acc_necklace:['cb_neck_choker','cb_neck_pendant'],cb_acc_ring:['cb_ring_signet']};
 if(dir==='atelier_stage')return {cb_acc_shoes:['cb_shoe_ankle_boots','cb_shoe_platform'],cb_acc_tie:['cb_tie_ribbon','cb_tie_bow','cb_tie_jabot'],cb_acc_earrings:['cb_ear_drop','cb_ear_cuff'],cb_acc_belt:['chain_belt','cb_belt_sash']};
 return {cb_acc_shoes:['knee_high_boots','cb_shoe_oxfords'],cb_acc_tie:['cb_tie_cravat','cb_tie_ascot'],cb_acc_gloves:['hand_gloves'],cb_acc_brooch:['cb_brooch_cameo'],cb_acc_ring:['cb_ring_signet']};
}
const garmentFrequency=new Map(), garmentDirections=new Map(), garmentWorlds=new Map();
for(const r of allRecipes){
 for(const id of Object.values(r.garments)){
  garmentFrequency.set(id,(garmentFrequency.get(id)||0)+1);
  if(!garmentDirections.has(id))garmentDirections.set(id,new Set());
  if(!garmentWorlds.has(id))garmentWorlds.set(id,new Set());
  garmentDirections.get(id).add(r.direction);
  r.worlds.forEach(w=>garmentWorlds.get(id).add(w));
 }
}
const worldStyles={
 modern:'modern', western_fantasy:'fantasy', historical_western:'historical', dark_fantasy:'fantasy',
 japanese:'ethnic', chinese:'ethnic', sci_fi:'modern', fairy_tale:'fantasy', urban_fantasy:'fantasy',
 post_apocalypse:'modern', retro_future:'modern', mythic_world:'fantasy', ocean_fantasy:'fantasy',
 desert_fantasy:'fantasy', academic_fantasy:'fantasy'
};
const wardrobeOptions=garmentsBySlot;
const wardrobeStyles=Object.fromEntries(Object.entries(worldStyles).map(([world,id])=>[world,'cb_style_'+id]));

function categoryOf(key){
 const [type]=key.split('.');

 if(['fit','length','part'].includes(type)||Object.hasOwn(detailExtras,type))return 'detail';
 if(['material','pattern'].includes(type)||Object.hasOwn(materialExtras,type))return 'material';
 if(['accessory','special'].includes(type))return 'accessory';
 if(type==='styling'||Object.hasOwn(conditionOptions,type))return 'styling';
 return type;
}

// Preserve prerequisites when a child is fixed or when another category
// relies on it. Empty locks protect the field itself, without creating a parent.
function protectedFields(s,category){
 const pins=new Set(s.locks);
 for(const k of Object.keys(s.values)){
  if(!locked(s,k)&&(!category||categoryOf(k)===category))continue;
  const [t,x,y,z]=k.split('.');
  if(t==='decor'&&z)pins.add('decor.'+x+'.'+y);
  if(t==='special'&&y!=='type')pins.add('special.'+x+'.type');
  if(t==='accessory'&&y!=='type'){
   pins.add('accessory.'+x+'.type');
   const def=getAccessoryType(x);
   const axis=def?.axes.find(a=>a.key===y);
   const dependency=axis?.showWhen||(y==='color2'?def?.color2?.showWhen:null);
   if(dependency?.axis)pins.add('accessory.'+x+'.'+dependency.axis);
  }
  if(locked(s,k)&&t==='part'){
   const prefix='part.'+x+'.'+y+'.';
   const axis=getPartType(y).axes.find(a=>a.key===z);
   const dependency=axis?.showWhen;
   if(dependency?.axis)pins.add(prefix+dependency.axis);
  }
  if(locked(s,k)&&dependsOnSlot(k,x))pins.add('garment.'+x);
  if(t==='styling'){
   const feature=byId(styling,valueOf(s,k))?.requiresFeature;
   const required={tie:'cb_acc_tie',scarf:'cb_acc_scarf',belt:'cb_acc_belt',sash:'cb_acc_belt'}[feature];
   if(required&&accIsSelected(s,required))pins.add('accessory.'+required+'.type');
   const relevant={
    hood:/\.cb_hood\.shape$/, sash:/\.waist\.sash$/, buttons:/\.closure\.type$/,
    sleeves:/\.sleeves\.length$/, cuffs:/\.sleeves\.length$/, collar:/\.collar\.shape$/
   }[feature];
   if(relevant)for(const q of Object.keys(s.values))if(relevant.test(q))pins.add(q);
  }
 }
 return pins;
}

function clearRaffleFields(s,pins,category){
 for(const key of Object.keys(s.values)){
  if(!pins.has(key)&&(!category||categoryOf(key)===category))delete s.values[key];
 }
}

function drawWardrobe(s,previous,pins,settings,rng,{category=false,currentShape=false}={}){
 const {enabled,available,concept,knowledge}=settings;
 const fusion=concept.recipe;
 const cacheKey=fusion?.id||'base';
 const pinnedBase=garmentOf(previous,'full');
 if(!category&&pinnedBase&&pins.has('garment.full')&&pinnedBase.ensemble){
  if(!pins.has('direction')&&fusion&&enabled('direction',fusion.direction))s.values.direction=fusion.direction;
  else if(!pins.has('direction')&&previous.values.direction&&enabled('direction',previous.values.direction))s.values.direction=previous.values.direction;
  if(!pins.has('worldview')){
   const world=concept.world||fusion?.world||previous.values.worldview;
   if(world&&enabled('worldview',world))s.values.worldview=world;
  }
  if(!pins.has('style')){
   const style=concept.explicitStyle?concept.primary:previous.values.style;
   if(style&&enabled('style',style))s.values.style=style;
  }
  return {garments:{full:pinnedBase.id}};
 }
 const oldDirection=directionOf(previous),oldWorld=valueOf(previous,'worldview');
 const targetDirection=category||pins.has('direction')?oldDirection:weightedPick(styleDirections.filter(d=>enabled('direction',d.id)),rng,d=>
  (d.id===oldDirection?.id?0.18:1)*(fusion?.direction===d.id?80:1)*
  (concept.primary&&d.styleIds.includes(concept.primary)?16:1)*
  (concept.world&&d.worldviewIds.includes(concept.world)?5:1));
 const worlds=worldviews.map(w=>w.id).filter(id=>enabled('worldview',id));
 const relatedWorlds=targetDirection?.worldviewIds.filter(id=>enabled('worldview',id))||[];
 const targetWorld=category||pins.has('worldview')?oldWorld:
  concept.world||(fusion&&enabled('worldview',fusion.world)?fusion.world:null)||weightedPick(relatedWorlds.length?relatedWorlds:worlds,rng,w=>w===oldWorld?0.35:1);
 const shape=settings.shape;
 const compatible=garments=>{
  const projected=copy(s);
  for(const [slot,id] of Object.entries(garments)){
   const key='garment.'+slot;
   if(pins.has(key))continue;
   const g=enabled(key,id)?id:available[slot][0]?.id;
   if(g)projected.values[key]=g;
  }
  if(!resolveGarmentConflicts(projected,pins))return false;
  return category||completeWardrobe(projected,previous,pins);
 };
 const baseAffinity=id=>!concept.primary||knowledge.get('garment:'+id)?.styles.includes(concept.primary);
 const draftRecipes=fusion?[
  ...fusion.bases.filter(id=>slotsFor(getGarment(id)).includes('full')).map(id=>recipe(fusion.direction,[fusion.world],{full:id})),
  ...allRecipes.filter(r=>Object.values(r.garments).some(id=>fusion.bases.includes(id)))
 ]:allRecipes;
 if(!settings.recipeCache.has(cacheKey))settings.recipeCache.set(cacheKey,draftRecipes.filter(r=>
  (!r.presetId||enabled('preset',r.presetId))&&compatible(r.garments)));
 const compatibleRecipes=settings.recipeCache.get(cacheKey);
 const selected=currentShape&&!fusion&&Object.keys(shape).length&&compatible(shape)?{garments:shape}:
  weightedPick(compatibleRecipes,rng,r=>{
   const affinity=(r.direction===targetDirection?.id?settings.affinity:settings.outside)
    *(!targetWorld||r.worlds.includes(targetWorld)?settings.affinity:settings.outside);
   const ids=Object.values(r.garments);
   const duplicates=ids.filter(id=>Object.values(shape).includes(id)).length;
   const layers=ids.length>1&&['bold','experimental'].includes(settings.boldness)?1.45:1;
   const focus=Object.values(r.garments).some(baseAffinity)?1:concept.explicitPrimary?0.08:0.6;
   return affinity*layers*focus*Math.pow(0.30,duplicates/ids.length*3)/(1+ids.reduce((sum,id)=>sum+(garmentFrequency.get(id)||0),0)/ids.length/7);
  });
 if(!selected)return null;
 if(!category){
  if(!pins.has('direction')&&targetDirection)s.values.direction=targetDirection.id;
  if(!pins.has('worldview')&&targetWorld)s.values.worldview=targetWorld;
  if(!pins.has('style')){
   const relatedStyles=targetDirection?.styleIds.filter(id=>enabled('style',id))||[];
   const style=concept.explicitStyle?concept.primary:pick(relatedStyles.length?relatedStyles:styles.map(x=>x.id).filter(id=>enabled('style',id)),rng);
   if(style)s.values.style=style;
  }
 }
 const slots=SLOT_ORDER.filter(slot=>selected.garments[slot]&&!pins.has('garment.'+slot));
 const substitutions=settings.keepShape||fusion?0:Math.floor(settings.substitutions)+(rng()<settings.substitutions%1?1:0);
 for(const slot of shuffled(slots,rng).slice(substitutions)){
  const key='garment.'+slot,id=selected.garments[slot];
  if(enabled(key,id))s.values[key]=id;
 }
 for(const slot of slots.filter(slot=>!valueOf(s,'garment.'+slot))){
  const crossStyle=['bold','experimental'].includes(settings.boldness);
  const dir=targetDirection?.id||selected.direction;
  const world=targetWorld||selected.worlds?.[0];
  const pickGarment=weightedPick(available[slot],rng,g=>{
   const matchesDirection=garmentDirections.get(g.id)?.has(dir)||targetDirection?.preferGarmentIds.includes(g.id);
   const matchesWorld=garmentWorlds.get(g.id)?.has(world);
   const matchesEra=g.styles.includes(wardrobeStyles[world]);
   const affinity=matchesDirection||matchesWorld?settings.affinity:matchesEra?Math.sqrt(settings.affinity):settings.outside;
   const foreign=garmentWorlds.has(g.id)&&!matchesWorld&&!matchesEra;
   const fusion=crossStyle&&foreign&&!matchesDirection?settings.variety*1.8:1;
   const repeat=g.id===valueOf(previous,'garment.'+slot)?0.015:1;
   return affinity*fusion*(concept.explicitPrimary&&baseAffinity(g.id)?3:1)*repeat/(1+(garmentFrequency.get(g.id)||0)/5);
  });
  if(pickGarment)s.values['garment.'+slot]=pickGarment.id;
 }
 if(!resolveGarmentConflicts(s,pins)||!selectedSlots(s).length)return null;
 return selected;
}

function resolveGarmentConflicts(s,pins){
 for(const [a,b] of conflicts(s)){
  if(pins.has(a)&&pins.has(b))return false;
  delete s.values[pins.has(a)?b:a];
 }
 return true;
}
function completeWardrobe(s,previous,pins){
 return garmentOf(s,'full')||['upper','lower'].every(slot=>
  garmentOf(s,slot)||pins.has('garment.'+slot)&&!garmentOf(previous,slot));
}

const rigidMaterial=id=>['plate_armor','chainmail','scale_armor','polished_metal','crystal_details'].includes(id);
function materialCandidates(g){
 if(g.ensemble||g.id==='brocade_vest')return [];
 if(g.kind==='cb_kind_armor'&&g.id!=='quilted_gambeson')return catalog.materials.filter(m=>m.matClasses.includes('rigid')||m.id==='leather');
 return catalog.materials.filter(m=>!m.matClasses.includes('rigid')&&m.id!=='metallic_thread');
}
function fabricPreference(g){
 if(/shirt|blouse/.test(g.id)&&!/tshirt|sweatshirt/.test(g.id))return ['cotton','silk','linen','muslin'];
 if(g.id==='quilted_gambeson')return ['cotton','canvas','linen'];
 if(/biker_jacket/.test(g.id))return ['leather','suede'];
 if(/jeans|denim/.test(g.id))return ['denim','twill'];
 if(/hoodie|sweatshirt|tshirt|joggers/.test(g.id))return ['cotton','jersey','fleece'];
 if(/sweater|knitted/.test(g.id))return ['wool','cashmere','rib_knit','cable_knit'];
 if(/kimono|haori|changshan|hanfu/.test(g.id))return ['silk','brocade','linen','jacquard'];
 if(g.kind==='cb_kind_pants')return ['wool','cotton','linen','twill'];
 return [];
}
const fullFaceMasks=['venetian_full_face_mask','cb_mask_plague','cb_mask_gas'];
const incompatibleAccessories=(s,cat,id)=>{
 if(cat==='cb_acc_mask'&&fullFaceMasks.includes(id))return accIsSelected(s,'cb_acc_eyewear');
 if(cat==='cb_acc_eyewear')return fullFaceMasks.includes(valueOf(s,'accessory.cb_acc_mask.type'));
 return false;
};
const quietWear=['neatly_arranged','casually_worn','coat_worn_open','jacket_worn_open','sleeves_rolled_up','fully_tucked'];
const densitySpecs={
 none:{count:[0,0],capacity:0}, restrained:{count:[1,1],capacity:1}, standard:{count:[2,2],capacity:2},
 festive:{count:[3,4],capacity:4}, lavish:{count:[5,8],capacity:8}
};

function fillRaffle(s,previous,pins,settings,rng,categories,{variant=null}={}){
 const dir=directionOf(s),world=valueOf(s,'worldview'),slots=selectedSlots(s);
 const {enabled,concept,knowledge}=settings;
 const fusion=concept.recipe;
 const bridgeKeys=new Set(fusion?[...fusion.secondary,...fusion.support]:[]);
 const bridge=(key,id)=>bridgeKeys.size&&bridgeKeys.has(entryKey(key,id));
 const base=garmentOf(s,'full')||garmentOf(s,'outer')||garmentOf(s,'upper');
 const baseKnowledge=base&&knowledge.get('garment:'+base.id);
 const baseFormality=baseKnowledge?.formality;
 const selectWeight=key=>{
  const family=entryFamily(key)+':';
  const assess=concept.cohesion!=='free'&&(key.startsWith('accessory.')||key.startsWith('material.')||key.startsWith('decor.'));
  return id=>{
   const item=family+id;
   if(bridgeKeys.size&&bridgeKeys.has(item))return 120;
   if(!assess)return 1;
   const a=knowledge.get(item);
   const gap=a?.formality!=null&&baseFormality!=null?Math.abs(a.formality-baseFormality):0;
   if(gap>=3)return concept.cohesion==='strict'?0.15:0.45;
   return a?.styles.includes(concept.primary)||a?.styles.includes(dir?.id)?2.3:1;
  };
 };
 let drew=false,intentionalEmpty=false,problem=null,note=null;
 const select=(key,{options=choices(s,key),preferred=[],used=[],trait=()=>1}={})=>{
  if(pins.has(key))return valueOf(s,key);
  const current=valueOf(previous,key);
  const candidates=settings.exclusions?.size?options.filter(o=>enabled(key,o.id)):options;
  const weight=selectWeight(key);
  const o=weightedPick(candidates,rng,o=>(o.id===current?0.035:1)*
    (preferred.includes(o.id)?settings.affinity:settings.outside)*
    (used.includes(o.id)?0.05:1)*trait(o)*weight(o.id));
  if(o){s.values[key]=o.id;drew=true;}
  return o?.id||null;
 };
 const show=cat=>categories.includes(cat);

 if(show('palette')){
  const roles=drawPalette(catalog.colors,ROLES,r=>valueOf(previous,'palette.'+r),r=>pins.has('palette.'+r),dir,settings,rng,(r,id)=>enabled('palette.'+r,id));
  for(const [role,id] of Object.entries(roles))if(id){
   const key='palette.'+role;
   if(!pins.has(key)){s.values[key]=id;drew=true;}
  }
  if(settings.palette!=='auto'&&ROLES.some(r=>!pins.has('palette.'+r)&&!roles[r]))problem='palette-unavailable';
  // Keep garment-to-palette links on a palette-only draw.
  const presetRole={outer:'primary',middle:'accent',upper:'secondary',lower:'primary',full:'primary',inner:'secondary'};
  if(!variant)for(const slot of slots){
   const key='colorRole.'+slot;
   if(pins.has(key))continue;
   const role=presetRole[slot];
   if((!settings.exclusions?.size||valueOf(s,'palette.'+role))&&enabled(key,role))s.values[key]=role;
   else select(key,{options:choices(s,key).filter(o=>valueOf(s,'palette.'+o.id))});
  }
 }

 if(show('detail'))for(const slot of slots){
  const g=garmentOf(s,slot),hard=rigidMaterial(valueOf(s,'material.'+slot))||g.kind==='cb_kind_armor'&&g.id!=='quilted_gambeson';
  const compatibleDetail=o=>!hard||!/drap|wrapped/.test(o.id);
  const fields=detailFields(s,slot).map(f=>f.key).filter(k=>!pins.has(k)&&
   (!settings.exclusions?.size||choices(s,k).some(o=>enabled(k,o.id)&&compatibleDetail(o))));
  const usedParts=new Set();
  const count=g.ensemble?1:settings.boldness==='classic'?1:2;
  for(let i=0;i<count;i++){
   const key=weightedPick(fields.filter(k=>!usedParts.has(k.split('.')[2]||k)),rng,k=>
    fusion&&choices(s,k).some(o=>bridge(k,o.id)&&enabled(k,o.id))?22:k.startsWith('fit.')||k.endsWith('.shape')?3:k.startsWith('length.')?2:1);
   if(!key)break;
   const part=key.split('.')[2]||key;
   usedParts.add(part);
   const used=Object.entries(s.values).filter(([k])=>k!==key&&(k.split('.')[0]===key.split('.')[0])).map(([,id])=>id);
   select(key,{options:choices(s,key).filter(compatibleDetail),
    preferred:key.startsWith('fit.')?['tailored','fitted','relaxed']:[],used});
  }
 }

 if(show('material')){
  const materials=[],patterns=[];
  for(const slot of slots){
   const g=garmentOf(s,slot);
   const draped=Object.entries(s.values).some(([k,v])=>(k==='fit.'+slot||k.startsWith('part.'+slot+'.cb_bodice.'))&&/drap|wrapped/.test(v));
   materials.push(select('material.'+slot,{
    options:materialCandidates(g).filter(m=>!draped||!rigidMaterial(m.id)),preferred:[...fabricPreference(g),...(dir?.preferMaterialIds||[])],
    used:materials,trait:m=>m.recommendedWorldviews?.includes(world)?2:1
   }));
   if(fusion&&choices(s,'pattern.'+slot).some(o=>bridge('pattern.'+slot,o.id)&&enabled('pattern.'+slot,o.id))||rng()<(variant?0.68:0.32*settings.variety))patterns.push(select('pattern.'+slot,{used:patterns,trait:p=>patterns.length&&p.tags?.includes('floral')?0.7:1}));
   if(settings.variety>1&&rng()<0.25){
    const extra=rigidMaterial(valueOf(s,'material.'+slot))?'surface':pick(Object.keys(materialExtras),rng);
    select(extra+'.'+slot);
   }
  }
 }

 if(show('decor')){
  const density=settings.density==='auto'?pick(Object.keys(densitySpecs),rng):settings.density;
  const {count,capacity}=densitySpecs[density];
  intentionalEmpty=density==='none';
  const keys=slots.flatMap(slot=>['1','2'].map(n=>'decor.'+slot+'.'+n));
  const picked=keys.filter(k=>valueOf(s,k));
  const capacitySlots=keys.filter(k=>!pins.has(k)||valueOf(s,k)).length;
  const target=Math.min(capacitySlots,count[0]+Math.floor(rng()*(count[1]-count[0]+1)));
  if(picked.length>target)note='固定装飾を密度設定より優先しました。';
  else if(target<count[0])note='衣装と固定で指定できる装飾枠の上限まで仕立てました。';
  for(let i=picked.length;i<target;i++){
   const usedSlots=picked.map(k=>k.split('.')[1]);
   const key=weightedPick(keys.filter(k=>!pins.has(k)&&!valueOf(s,k)),rng,k=>{
    const [,slot,n]=k.split('.');
    return (usedSlots.includes(slot)?0.6:2)*(n==='1'?2:1)*(['outer','full','upper'].includes(slot)?2:1);
   });
   if(!key)break;
   const used=picked.map(k=>valueOf(s,k));
   const groups=used.map(id=>getDecoration(id)?.groupJa);
   const id=select(key,{options:choices(s,key).filter(d=>!used.includes(d.id)),preferred:dir?.preferDecorationIds,trait:d=>
    (groups.includes(d.groupJa)?0.35:1)*(capacity===1?1/(d.weight||1):Math.min(2,d.weight||1))});
   if(!id)break;
   picked.push(key);
  }
  const decorated=picked.filter(k=>valueOf(s,k));
  if(decorated.length<Math.min(capacitySlots,count[0]))problem='density-unavailable';
  for(const key of decorated){
   if(!capacity)continue;
   const decoration=getDecoration(valueOf(s,key));
   const used=decorated.filter(k=>k!==key&&k.split('.')[1]===key.split('.')[1]).map(k=>valueOf(s,k+'.location'));
   select(key+'.location',{preferred:fusion?[...fusion.zones,...(decoration?.recommendedPlacements||[])]:decoration?.recommendedPlacements,used});
   select(key+'.size',{preferred:capacity<=2?['small']:capacity===4?['medium']:['medium','large'],
    options:choices(s,key+'.size').filter(o=>capacity!==1||o.id==='small')});
   if(!decoration?.uncountable)select(key+'.quantity',{options:choices(s,key+'.quantity').filter(o=>
    capacity===1?o.id==='single':capacity===2?o.id!=='many':capacity>=8?o.id!=='single':true),
    preferred:capacity>=8?['many']:capacity===4?['few']:['single']});
   if(capacity>=2)select(key+'.arrangement',{options:choices(s,key+'.arrangement').filter(o=>
    capacity===2?!/allover|scattered/.test(o.id):true),preferred:capacity>=8?['cb_arr_allover','cb_arr_scattered','cb_arr_cluster']:['cb_arr_edging','cb_arr_row']});
   if(capacity>=2&&valueOf(s,'palette.accent'))select(key+'.color',{options:choices(s,key+'.color').filter(o=>valueOf(s,'palette.'+o.id)),preferred:['accent','metal']});
  }
 }

 if(show('accessory')){
  const prefs=accessoryPrefs(dir?.id,world);
  const selected=catalog.accessoryTypes.filter(a=>accIsSelected(s,a.id));
  const availableTypes=cat=>{
   const key='accessory.'+cat.id+'.type';
   return choices(s,key).filter(o=>enabled(key,o.id)&&!incompatibleAccessories(s,cat.id,o.id));
  };
  const add=cat=>{
   const key='accessory.'+cat.id+'.type';
   const options=availableTypes(cat);
   if(select(key,{options,preferred:prefs[cat.id]}))selected.push(cat);
  };
  if(slots.length&&!accIsSelected(s,'cb_acc_shoes')&&!pins.has('accessory.cb_acc_shoes.type'))add(getAccessoryType('cb_acc_shoes'));
  let candidates=catalog.accessoryTypes.filter(a=>a.id!=='cb_acc_shoes'&&!accIsSelected(s,a.id)&&!pins.has('accessory.'+a.id+'.type'));
  const count=settings.accessories+(rng()<0.45?1:0);
  for(let i=selected.filter(a=>a.id!=='cb_acc_shoes').length;i<count&&candidates.length;i++){
   const cat=weightedPick(settings.exclusions?.size?candidates.filter(a=>availableTypes(a).length):candidates,rng,a=>
    (fusion&&availableTypes(a).some(o=>bridge('accessory.'+a.id+'.type',o.id))?24:1)*(prefs[a.id]?Math.sqrt(settings.affinity):settings.outside)*
    (selected.some(b=>b.group===a.group)?0.35:1)*(accIsSelected(previous,a.id)?0.42:1));
   if(!cat)break;
   add(cat);
   candidates=candidates.filter(a=>a!==cat);
  }
  for(const cat of selected){
   const key='accessory.'+cat.id+'.color';
   select(key,{options:choices(s,key).filter(o=>valueOf(s,'palette.'+o.id)),preferred:cat.color?.metal?['metal']:cat.id==='cb_acc_shoes'?['primary']:['accent','secondary']});
  }
  if(settings.variety>1.3&&rng()<(variant?0.45:0.22)){
   const group=pick(specialGroups.filter(g=>{
    const key='special.'+g.id+'.type';
    return g.id!=='restraintChains'&&!pins.has(key)&&choices(s,key).some(o=>enabled(key,o.id));
   }),rng);
   if(group)select('special.'+group.id+'.type');
  }
 }

 if(show('styling')){
  select('styling.1',{preferred:quietWear});
  if(variant||rng()<0.55*settings.variety)select('styling.2',{preferred:quietWear,
   trait:o=>o.groupJa===byId(styling,valueOf(s,'styling.1'))?.groupJa?0.3:1});
  if(settings.variety>1&&slots.length&&rng()<0.35)select(pick(Object.keys(conditionOptions),rng)+'.'+pick(slots,rng));
 }
 return {drew:drew||intentionalEmpty,problem,note};
}

function presetPaletteMatches(candidate,original,pins,options,rng){
 const settings=raffleSettings(options);
 const roles=drawPalette(catalog.colors,ROLES,r=>valueOf(original,'palette.'+r),r=>pins.has('palette.'+r),
  directionOf(candidate),settings,rng,(r,id)=>valueOf(candidate,'palette.'+r)===id);
 return ROLES.every(r=>pins.has('palette.'+r)||roles[r]&&roles[r]===valueOf(candidate,'palette.'+r));
}
function presetDensityMatches(candidate,pins,density){
 const keys=selectedSlots(candidate).flatMap(slot=>[1,2].map(n=>'decor.'+slot+'.'+n));
 const count=keys.filter(k=>valueOf(candidate,k)).length;
 const fixed=keys.filter(k=>pins.has(k)&&valueOf(candidate,k)).length;
 const range=densitySpecs[density]?.count;
 return !range||count>=Math.min(keys.length,range[0])&&count<=Math.max(fixed,range[1]);
}
function physicalConflict(s){
 return selectedSlots(s).some(slot=>rigidMaterial(valueOf(s,'material.'+slot))&&valueOf(s,'fit.'+slot)==='draped')||
  (fullFaceMasks.includes(valueOf(s,'accessory.cb_acc_mask.type'))&&accIsSelected(s,'cb_acc_eyewear')&&
   [null,'cb_mwear_on'].includes(valueOf(s,'accessory.cb_acc_mask.wear'))&&[null,'cb_ewear_on'].includes(valueOf(s,'accessory.cb_acc_eyewear.wear')));
}
function honorsExclusions(candidate,original,exclusions,pins,category=null){
 return !exclusions?.size||Object.entries(candidate.values).every(([key,id])=>
  raffleEnabled(exclusions,key,id)||valueOf(original,key)===id&&(pins.has(key)||category&&categoryOf(key)!==category));
}

function tryRaffle(original,rng,settings,category,pins,attempt){
 const s=copy(original);
 clearRaffleFields(s,pins,category);
 let note=null;
 if(!category||category==='garment'){
  const keepShape=!category&&attempt>=32&&original.locks.some(k=>k.startsWith('garment.'));
  const recipe=drawWardrobe(s,original,pins,{...settings,keepShape},rng,{category:!!category,currentShape:keepShape||!!category&&attempt%3!==0});
  if(!recipe)return null;
  if(!category&&!completeWardrobe(s,original,pins))return null;
  if(!category){
   const preset=recipe.presetId&&byId(importedPresets,recipe.presetId);
   for(const [k,id] of Object.entries(preset?.values||{})){
    if(Object.hasOwn(contextFields,k)&&!pins.has(k)&&settings.enabled(k,id))s.values[k]=id;
   }
  }
 }
 if(category!=='garment'){
  const filled=fillRaffle(s,original,pins,settings,rng,category?[category]:Object.keys(RAFFLE_CATEGORIES),{variant:category});
  if(filled.problem)return {problem:filled.problem};
  if(category&&settings.exclusions?.size&&!filled.drew)return null;
  note=filled.note;
 }
 const result=prune(s);
 if(!result.ok||conflicts(s).length||physicalConflict(s)||original.locks.some(k=>valueOf(s,k)!==valueOf(original,k)))return null;
 if(!honorsExclusions(s,original,settings.exclusions,pins,category))return null;
 const lost=category?result.removed.filter(k=>categoryOf(k)!==category):[];
 if(category&&category!=='garment'&&lost.length)return null;
 // Evaluate against the original values, not object insertion order.
 const changed=new Set([...Object.keys(s.values),...Object.keys(original.values)]);
 if(![...changed].some(k=>(!category||categoryOf(k)===category)&&valueOf(s,k)!==valueOf(original,k)))return null;
 return {state:s,lost,note,concept:settings.concept};
}

function evaluateRaffle(candidate,knowledge,pins){
 const {state,concept}=candidate;
 const score=scoreOutfit(state,knowledge,concept,pins);
 if(concept.requiresFusion&&!score.fusion)return null;
 if(concept.cohesion==='strict'&&score.strong.length)return null;
 if(score.cohesion+1e-9<THRESHOLDS[concept.cohesion])return null;
 return {...candidate,score};
}

function raffle(original,rng,options,category=null){
 const {exclusions}=options;
 const knowledge=raffleKnowledge(),pins=protectedFields(original,category);
 const evaluationPins=category?new Set([...pins,...Object.keys(original.values).filter(k=>categoryOf(k)!==category)]):pins;
 const enabled=(field,id)=>raffleEnabled(exclusions,field,id);
 const requested=planConcept(original,pins,options,knowledge,styles,worldviews,category,enabled);
 if(requested.code)return failure(original,requested.code,requested.message);
 const shape=Object.fromEntries(selectedSlots(original).map(slot=>[slot,valueOf(original,'garment.'+slot)]));
 const settings={...raffleSettings(options),exclusions,enabled,knowledge,shape,recipeCache:new Map()};
 const available=exclusions?.size?Object.fromEntries(SLOT_ORDER.map(slot=>
  [slot,wardrobeOptions[slot].filter(g=>enabled('garment.'+slot,g.id))]
 )):wardrobeOptions;
 if(physicalConflict(original)&&Object.keys(original.values).filter(k=>k.startsWith('accessory.')||k.startsWith('fit.')||k.startsWith('material.')).every(k=>pins.has(k))){
  return failure(original,'fixed-conflict','固定された項目に構造上の競合があります。固定を確認してください。');
 }
 const pool=[],seen=new Set(),problems=new Set();
 let reversible=null,valid=0,known=0;
 const limit=category?16:32;
 const deadline=globalThis.performance.now()+(options.timeBudgetMs??Infinity);
 const autoFusionRate={classic:0.05,personal:0.22,bold:0.58,experimental:0.80}[settings.boldness];
 const fusionBudget={bold:0.78,experimental:0.72}[settings.boldness];
 // Leave room for experiments in a single style. Otherwise high novelty
 // weights make these few fusion templates dominate every automatic draw.
 const autoFusion=requested.allowAutoFusion&&requested.recipes.length&&
  (fusionBudget==null||rng()<fusionBudget);
 for(let i=0;i<limit+8;i++){
  if((i>=limit&&(pool.length||reversible))||(i>=2&&performance.now()>deadline))break;
  const fuse=requested.requiresFusion||autoFusion&&rng()<autoFusionRate;
  const recipe=fuse?pick(requested.recipes,rng):null;
  const concept={...requested,recipe,primary:requested.primary||recipe?.primaryStyle,palette:settings.palette,discoverFusion:options.secondary==='none'?false:undefined};
  const candidate=tryRaffle(original,rng,{...settings,available,concept},category,pins,i);
  if(!candidate)continue;
  if(candidate.problem){problems.add(candidate.problem);continue;}
  const values=candidate.state.values;
  const signature=JSON.stringify(Object.keys(values).sort().map(k=>[k,values[k]]));
  if(seen.has(signature))continue;
  seen.add(signature);
  if(!category&&requested.explicitPrimary&&!requested.explicitStyle&&!recipe&&
   !selectedSlots(candidate.state).some(slot=>knowledge.get('garment:'+valueOf(candidate.state,'garment.'+slot))?.styles.includes(requested.primary)))continue;
  valid++;
  const result=evaluateRaffle(candidate,knowledge,evaluationPins);
  if(!result){if(scoreOutfit(candidate.state,knowledge,concept,evaluationPins).coverage>=0.50)known++;continue;}
  if(candidate.lost.length){
   if(!reversible||candidate.lost.length<reversible.lost.length)reversible=result;
  }else pool.push(result);
 }
 const historyKeys=new Map();
 const eligible=key=>{
  if(historyKeys.has(key))return historyKeys.get(key);
  const use=(!category||categoryOf(key)===category)&&(
  key.startsWith('garment.')?(available[key.split('.')[1]]?.length||0)>1:
   !exclusions?.size||choices(original,key).filter(o=>enabled(key,o.id)).length>1
  );
  historyKeys.set(key,use);return use;
 };
 const reference=options.history?.length?options.history:[original.values];
 const result=weightedPick(pool,rng,r=>{
  const changeableGarments=selectedSlots(r.state).map(slot=>'garment.'+slot).filter(k=>!pins.has(k)&&eligible(k));
  const priorGarments=changeableGarments.length?changeableGarments.filter(k=>r.state.values[k]===original.values[k]).length/changeableGarments.length:0;
  const repeat=historySimilarity(r.state,reference,pins,eligible);
  const distance=Math.abs(r.score.novelty-NOVELTY[settings.boldness]);
  const disagreement=requested.cohesion==='flexible'?r.score.strong.length*2.8:0;
  return Math.exp((r.score.cohesion-0.75)*(requested.cohesion==='strict'?6:3)-distance*6-repeat*4-priorGarments*3.8-disagreement);
 });
 const metadata=r=>({concept:{
  primary:r.concept.primary||r.state.values.style||r.state.values.direction||null,
  secondary:r.score.fusion?(r.score.fusion.primaryStyle===r.concept.primary?r.score.fusion.secondaryStyle:r.score.fusion.primaryStyle):null,
  world:r.state.values.worldview||null,fusion:r.score.fusion?.id||null
 },score:r.score});
 const finish=(r,message)=>({...success(r.state,message+(r.note?' '+r.note:'')),...metadata(r)});
 if(result&&validateState(result.state).ok)return finish(result,category?RAFFLE_CATEGORIES[category]+'を引き直しました。':'未固定の項目を仕立て直しました。');
 if(reversible&&validateState(reversible.state).ok)return {...failure(original,'confirm-related','他カテゴリの関連指定を保てる衣装がありませんでした。'),
  proposal:finish(reversible,'衣装を引き直し、関連する未固定の指定を'+reversible.lost.length+'件解除しました。'),lost:reversible.lost};
 if(requested.requiresFusion)return failure(original,'fusion-unavailable','固定・抽選対象・配色を守りながら副様式と橋渡しを成立させる候補がありません。');
 if(problems.has('palette-unavailable'))return failure(original,'palette-unavailable','指定した配色方針と固定・抽選対象を満たす配色がありません。');
 if(problems.has('density-unavailable'))return failure(original,'density-unavailable','指定の装飾密度に必要な抽選対象が足りません。');
 if(valid)return failure(original,known?'cohesion-threshold':'insufficient-attributes',
  known?'指定した統一感を満たす候補がありません。抽選設定または固定を確認してください。':'相性の判定材料が足りず、指定した統一感で候補を確定できませんでした。');
 return failure(original,exclusions?.size?'excluded':'no-candidates',exclusions?.size?noRaffleCandidates(exclusions):
  '固定と現在の設定に合う別の候補がありません。');
}
export function rerollCategory(original,category,rng=Math.random,options={}){
 if(!Object.hasOwn(RAFFLE_CATEGORIES,category))return reject(original,'未知の抽選カテゴリです。');
 return raffle(original,rng,options,category);
}
export function rerollAll(original,rng=Math.random,options={}){
 return raffle(original,rng,options);
}
export function initialState(){
 return {...emptyState(),values:{
  direction:'atelier_royal',
  worldview:'western_fantasy',
  style:'royal',
  'garment.outer':'long_coat',
  'garment.middle':'brocade_vest',
  'garment.upper':'dress_shirt',
  'garment.lower':'cb_trousers',
  'palette.primary':'deep_navy',
  'palette.secondary':'warm_ivory',
  'palette.accent':'burgundy',
  'palette.metal':'antique_gold',
  'palette.gem':'sapphire_blue',
  'colorRole.outer':'primary',
  'material.outer':'brocade',
  'fit.outer':'tailored',
  'colorRole.middle':'accent',
  'colorRole.upper':'secondary',
  'material.upper':'cotton',
  'colorRole.lower':'primary',
  'material.lower':'wool',
  'fit.lower':'tailored',
  'decor.outer.1':'gold_embroidery',
  'decor.outer.1.location':'collar',
  'accessory.cb_acc_shoes.type':'knee_high_boots',
  'accessory.cb_acc_shoes.color':'primary',
  'accessory.cb_acc_tie.type':'cb_tie_cravat',
  'accessory.cb_acc_tie.color':'accent',
  'accessory.cb_acc_gloves.type':'hand_gloves',
  'accessory.cb_acc_gloves.color':'accent',
  'accessory.cb_acc_brooch.type':'cb_brooch_cameo',
  'accessory.cb_acc_brooch.color':'metal',
  'accessory.cb_acc_ring.type':'cb_ring_signet',
  'accessory.cb_acc_ring.color':'metal',
  'part.outer.collar.shape':'high_standing_collar'
 }};
}

const inheritRole=role=>role?{mode:'inherit',scope:'set',role}:undefined;
const matRef=id=>id?{mode:'custom',materialId:id}:undefined;
export function buildOutfit(s){
 const o=createOutfit('2026-12-28T00:00:00Z');
 for(const role of ROLES){const c=getColor(valueOf(s,'palette.'+role));o.palette[role]=c?{colorId:c.id,hex:c.hex}:null;}
 const slotLayers={inner:'inner',upper:'main',lower:'main',full:'main',middle:'cb_mid',outer:'outer'};
 const index=new Map();
 for(const slot of ['inner','upper','lower','full','middle','outer']){
  const meta=garmentOf(s,slot);if(!meta)continue;
  const g=createGarment(meta.id);g.iid='g_'+slot;g.layer=slotLayers[slot];index.set(slot,g);
  const get=(t)=>valueOf(s,t+'.'+slot);
  if(get('colorRole')&&o.palette[get('colorRole')])g.color=inheritRole(get('colorRole'));
  if(get('subColorRole')&&o.palette[get('subColorRole')])g.subColor=inheritRole(get('subColorRole'));
  if(get('material'))g.material=matRef(get('material'));
  if(get('pattern'))g.patterns=[get('pattern')];
  if(get('fit'))g.fit=get('fit');
  if(get('length'))g.length=get('length');
  const {core,more}=partTypesFor(meta.id);
  for(const type of [...core,...more]){
   const vals=fieldsForPrefix(s,'part.'+slot+'.'+type);if(!Object.keys(vals).length)continue;
   const p=createPart(type);p.iid='p_'+slot+'_'+type;p.values=vals;g.parts.push(p);
  }
  for(const n of ['1','2']){
   const prefix='decor.'+slot+'.'+n,id=valueOf(s,prefix);if(!id)continue;
   const d=createDecoration(id);d.iid='d_'+slot+'_'+n;
   for(const key of ['location','arrangement','quantity','size'])if(valueOf(s,prefix+'.'+key))d[key]=valueOf(s,prefix+'.'+key);
   const role=valueOf(s,prefix+'.color');if(role&&o.palette[role])d.color=inheritRole(role);
   const mat=valueOf(s,prefix+'.material');if(mat)d.material=matRef(mat);
   g.decorations.push(d);
  }
  o.garments.push(g);
 }
 const ranks={inner:1,upper:2,lower:2,full:2,middle:3,outer:4};
 for(const [slot,g] of index){
  const lowers=[...index].filter(([other,b])=>ranks[other]<ranks[slot]&&coverageOverlap(g,b).length).sort((a,b)=>ranks[b[0]]-ranks[a[0]]);
  const zones=new Set();for(const [other,b] of lowers){const overlap=coverageOverlap(g,b);if(overlap.some(z=>!zones.has(z))){o.layering.push({iid:'l_'+slot+'_'+other,over:g.iid,under:b.iid});overlap.forEach(z=>zones.add(z));}}
 }
 for(const def of catalog.accessoryTypes){
  if(!accIsSelected(s,def.id))continue;
  const vals=fieldsForPrefix(s,'accessory.'+def.id),a=createAccessory(def.id,vals.side||(def.side?.mode==='pair'?'both':null));a.iid='a_'+def.id;
  a.values=Object.fromEntries(def.axes.filter(ax=>vals[ax.key]).map(ax=>[ax.key,vals[ax.key]]));
  if(vals.color&&o.palette[vals.color])a.color=inheritRole(vals.color);if(vals.color2&&o.palette[vals.color2])a.color2=inheritRole(vals.color2);
  if(vals.materialRole)a.material=matRef(vals.materialRole);
  o.accessories.push(a);
 }
 return o;
}
export function outputPrompts(s,{includeContext=true,includeHex=false}={}){
 const outfit=buildOutfit(s);
 const w=byId(worldviews,valueOf(s,'worldview')),st=byId(styles,valueOf(s,'style')),d=directionOf(s);
 const wear=['1','2'].map(n=>byId(styling,valueOf(s,'styling.'+n))).filter(Boolean);
 const paletteSummary=ROLES.map(role=>{const c=getColor(valueOf(s,'palette.'+role));return c?ROLE_LABEL[role]+'：'+c.labelJa:null;}).filter(Boolean).join('／');
 const contexts=Object.entries(contextFields).map(([key,opts])=>({key,item:byId(opts,valueOf(s,key))})).filter(x=>x.item);
 const context=includeContext?[w?.shortPrompt&&w.shortPrompt+'-inspired attire',st?.shortPrompt&&st.shortPrompt+' styling',...contexts.map(({key,item})=>key==='role'?item.shortPrompt+' attire':key==='era'?item.shortPrompt+' era style':key==='season'?item.shortPrompt+' season attire':item.shortPrompt)].filter(Boolean):[];
 const extras=selectedSlots(s).map(slot=>{
  const g=garmentOf(s,slot);
  const list=[...Object.keys(detailExtras),...Object.keys(materialExtras),...Object.keys(conditionOptions)].map(k=>({key:k+'.'+slot,item:itemFor(s,k+'.'+slot)})).filter(x=>x.item);
  const en=list.map(({key,item})=>key.startsWith('condition.')||key.startsWith('treatment.')?conditionPhrase(item,getMaterial(valueOf(s,'material.'+slot))):item.shortPrompt).filter(Boolean);
  return {en:en.length?g.en+': '+en.join(', '):'',ja:list.length?g.labelJa+'：'+list.map(({key,item})=>fieldLabel(key)+'・'+item.labelJa).join('／'):''};
 });
 const specials=specialGroups.map(group=>{
  const vals=fieldsForPrefix(s,'special.'+group.id);
  if(!vals.type)return null;
  return {en:specialPhrase(group.id,vals,role=>getColor(valueOf(s,'palette.'+role))?.shortPrompt||getColor(valueOf(s,'palette.'+role))?.promptEn),ja:group.labelJa+'：'+group.axes.map(a=>byId(a.options,vals[a.key])?.labelJa).filter(Boolean).join('・')};
 }).filter(Boolean);
 const extraEn=extras.map(x=>x.en).filter(Boolean),extraJa=extras.map(x=>x.ja).filter(Boolean),specialEn=specials.map(x=>x.en).filter(Boolean),specialJa=specials.map(x=>x.ja);
 const detailedText=detailed(outfit,{includeHex}),tagText=short(outfit,{includeHex});
 const hasClothing=outfit.garments.length||outfit.accessories.length||specialEn.length;
 const joinContext=context.length?context.join(', '):'';
 return {
  detailed:hasClothing?[joinContext?joinContext[0].toUpperCase()+joinContext.slice(1)+'.':'',detailedText,...extraEn.map(x=>x+'.'),specialEn.length?'Special details: '+specialEn.join(', ')+'.':'',wear.length?'Wear styling: '+wear.map(w=>w.shortPrompt).filter(Boolean).join(', ')+'.':''].filter(Boolean).join(' '):'',
  short:hasClothing?[...context,tagText,...extraEn,...specialEn,...wear.map(w=>w.shortPrompt)].filter(Boolean).join(', '):'',
  ja:hasClothing?[includeContext?[d?.labelJa&&'衣装系統：'+d.labelJa,w?.labelJa&&'世界観：'+w.labelJa,st?.labelJa&&'様式：'+st.labelJa,...contexts.map(({key,item})=>contextLabels[key]+'：'+item.labelJa)].filter(Boolean).join('／'):'',paletteSummary?'配色：'+paletteSummary:'',japaneseStructure(outfit),...extraJa,specialJa.length?'特殊パーツ：'+specialJa.join('／'):'',wear.length?'着こなし：'+wear.map(x=>x.labelJa).join('・'):''].filter(Boolean).join('\n'):'',
  warnings:[...activeWarnings(outfit).map(w=>w.messageJa),...issues(outfit).map(w=>w.messageJa||w.message||'出力内容に確認事項があります。')].filter((v,i,a)=>a.indexOf(v)===i),
  valid:validateOutfit(outfit).ok,outfit
 };
}
export function imageChoices(s,key){return choices(s,key).filter(o=>imageFor(key,o.id));}
const detailFieldCache=new Map();
export function detailFields(s,slot){
 const g=garmentOf(s,slot);if(!g)return [];
 const prefix='part.'+slot+'.';
 const cacheable=!Object.keys(s.values).some(k=>k.startsWith(prefix));
 const cacheKey=slot+':'+g.id;
 if(cacheable&&detailFieldCache.has(cacheKey))return detailFieldCache.get(cacheKey);
 const {core,more}=garmentParts.get(g.id);
 const fields=[{key:'fit.'+slot,label:'シルエット'},{key:'length.'+slot,label:'丈'},...Object.entries(detailExtras).map(([k,d])=>({key:k+'.'+slot,label:d.label})),...[...core,...more].flatMap(t=>getPartType(t).axes.map(a=>({key:'part.'+slot+'.'+t+'.'+a.key,label:getPartType(t).labelJa+'・'+a.labelJa})))].filter(x=>choices(s,x.key).length);
 if(cacheable)detailFieldCache.set(cacheKey,fields);
 return fields;
}
export function accessoryFields(s,cat){
 const d=getAccessoryType(cat);if(!d)return [];
 return [...d.axes.map(a=>({key:'accessory.'+cat+'.'+a.key,label:a.labelJa})),...['color','color2','materialRole','side'].map(a=>({key:'accessory.'+cat+'.'+a,label:{color:'色',color2:d.color2?.labelJa||'副色',materialRole:'素材',side:'左右'}[a]}))].filter(x=>choices(s,x.key).length);
}

export function specialFields(s,group){const def=specialGroup(group);return def?def.axes.map(a=>({key:'special.'+group+'.'+a.key,label:a.labelJa})).filter(x=>choices(s,x.key).length):[];}
export function applyPreset(original,id){
 const p=byId(importedPresets,id);if(!p)return reject(original,'見本が見つかりません。');
 const next={version:1,mode:original.mode,values:{...p.values},locks:[...original.locks]};
 for(const k of original.locks){
  const v=valueOf(original,k);if(v===null)delete next.values[k];else next.values[k]=v;
  const [t,x,y,z]=k.split('.');
  let dep=null;
  if(dependsOnSlot(k,x)&&SLOT_ORDER.includes(x))dep='garment.'+x;
  if(t==='special'&&y!=='type')dep='special.'+x+'.type';
  if(t==='accessory'&&y!=='type')dep='accessory.'+x+'.type';
  if(t==='decor'&&z){const d='decor.'+x+'.'+y;if(valueOf(original,d))next.values[d]=valueOf(original,d);}
  if(dep&&valueOf(original,dep))next.values[dep]=valueOf(original,dep);
  if(t==='part')for(const [q,val] of Object.entries(original.values))if(q.startsWith('part.'+x+'.'+y+'.'))next.values[q]=val;
 }
 // Clear incompatible unfixed choices, but never resolve by deleting a fixed choice.
 if(conflicts(next).length)return reject(original,'固定した衣装と見本が競合しています。固定を解除してから採用してください。');
 const result=prune(next);
 if(!result.ok||!selectedSlots(next).length||!validateState(next).ok||!outputPrompts(next).valid)return reject(original,'固定した設定と見本を両立できません。現在の設定を保持しました。');
 for(const k of original.locks)if(valueOf(next,k)!==valueOf(original,k))return reject(original,'固定項目を保持できないため採用しませんでした。');
 return success(next,'「'+p.labelJa+'」を反映しました。'+(p.omitted?.length?' 一部の原本設定は未対応です。':''));
}

let knowledge;
export function raffleKnowledge(){return knowledge??=buildKnowledge(raffleDictionary(),styleDirections,allRecipes);}
export function assessOutfit(state,concept={},pins=new Set()){
 const recipe=FUSIONS.find(r=>r.id===concept.fusion);
 return scoreOutfit(state,raffleKnowledge(),{...concept,recipe},pins);
}
let dictionary;
export function raffleDictionary(){
 return dictionary??=buildDictionary({slotsFor,slotLabel:SLOT_LABEL,fieldLabel,imageFor});
}
