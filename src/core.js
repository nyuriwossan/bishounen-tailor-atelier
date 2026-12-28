import {catalog,getGarment,getPartType,getAccessoryType,getOption,isPartTypeAllowed,partTypesFor,lengthOptionsFor,garmentLocations,getColor,getMaterial,getPattern,getFit,getLength,getDecoration} from '../reference/src/catalog/index.js';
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
export const garmentOptions=slot=>allGarments.filter(g=>slotsFor(g).includes(slot));
const roleOptions=ROLES.map(id=>({id,labelJa:ROLE_LABEL[id]}));
const garmentFieldOptions=[{id:'fit',labelJa:'シルエット'},{id:'length',labelJa:'丈'}];
export const garmentColorRoles=roleOptions;
const fieldsForPrefix=(s,prefix)=>Object.fromEntries(Object.entries(s.values).filter(([k])=>k.startsWith(prefix+'.')).map(([k,v])=>[k.slice(prefix.length+1),v]));
function axisOptions(def,axis,picked) {
 if(!axis||!axisActive({values:picked},axis))return [];
 const exclusive=def.axes.find(a=>a.options.some(o=>o.id===picked[a.key]&&o.exclusive)&&axisActive({values:picked},a));
 if(exclusive&&exclusive.key!==axis.key)return [];
 return axis.options;
}
function accIsSelected(s,type){return Boolean(valueOf(s,'accessory.'+type+'.type'));}
function explicitPart(s,slot,type,axis){return valueOf(s,'part.'+slot+'.'+type+'.'+axis);}
function hasPart(s,slot,type){
 const g=garmentOf(s,slot);if(!g||!isPartTypeAllowed(g.id,type))return false;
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
   if(!g||!def||!isPartTypeAllowed(g.id,y))return [];
   const axis=def.axes.find(a=>a.key===z);
   return axisOptions(def,axis,fieldsForPrefix(s,'part.'+x+'.'+y));
 }
 case 'decor':{
   const g=garmentOf(s,x);if(!g||!['1','2'].includes(y))return [];
   if(!z)return catalog.decorations;
   if(!valueOf(s,'decor.'+x+'.'+y))return [];
   switch(z){case 'location':return garmentLocations(g.id);case 'arrangement':return catalog.arrangements;case 'quantity':return catalog.decorationQuantities;case 'size':return catalog.decorationSizes;case 'color':return roleOptions;case 'material':return catalog.materials;default:return [];}
 }
 case 'accessory':{
   const def=getAccessoryType(x);if(!def)return [];
   if(y==='type')return def.axes.find(a=>a.key==='type')?.options||[];
   if(!accIsSelected(s,x))return [];
   const vals=fieldsForPrefix(s,'accessory.'+x);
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
function applyAuto(s,key,id){
 if(locked(s,key)||!id)return s;
 const r=selectField(s,key,id,{manual:false,autoLock:false});return r.ok?r.state:s;
}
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
export function rerollField(s,key,rng=Math.random){
 if(key==='preset'){for(const p of shuffled(importedPresets,rng)){const r=applyPreset(s,p.id);if(r.ok)return r;}return reject(s,'固定中の設定に合う見本がありません。');}
 if(locked(s,key))return reject(s,'固定中です。鍵を解除すると引き直せます。');
 const current=valueOf(s,key),options=preferredOptions(s,key).filter(x=>x.id!==current);
 for(const o of shuffled(options,rng)){
  const result=selectField(s,key,o.id,{manual:false,autoLock:false});if(result.ok)return result;
 }
 return reject(s,'条件に合う別の候補がありません。');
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
function pickMaterial(g,dir,rng){
 if(g.ensemble||g.id==='brocade_vest')return null; // base already specifies material or comprises several garments
 if(/shirt|blouse/.test(g.id)&&!/tshirt|sweatshirt/.test(g.id))return pick(['cotton','silk','linen'],rng);
 if(g.kind==='cb_kind_armor')return g.id==='chainmail_tunic'?'chainmail':g.id==='quilted_gambeson'?'cotton':pick(['plate_armor','leather'],rng);
 if(/biker_jacket/.test(g.id))return 'leather';if(/jeans|denim/.test(g.id))return 'denim';
 if(/hoodie|sweatshirt|tshirt|joggers/.test(g.id))return pick(['cotton','jersey','fleece'],rng);
 if(/sweater|knitted/.test(g.id))return pick(['wool','cashmere','rib_knit'],rng);
 if(/kimono|haori|changshan|hanfu/.test(g.id))return pick(['silk','brocade','linen'],rng);
 if(g.kind==='cb_kind_pants')return pick(['wool','cotton','linen','twill'],rng);
 const valid=(dir?.preferMaterialIds||['cotton','wool','silk']).filter(id=>!['plate_armor','chainmail','polished_metal','rubberized_fabric','lace'].includes(id));
 return pick(valid.length?valid:['cotton'],rng);
}
export function rerollAll(original,rng=Math.random,{firstDirection=null}={}){
 const availableRecipes=firstDirection?recipes:allRecipes;
 const base=copy(original);
 const dependencies=new Set(base.locks);
 for(const k of base.locks){
  if(valueOf(base,k)===null)continue;
  const [t,x,y,z]=k.split('.');
  if(t==='special'&&y!=='type')dependencies.add('special.'+x+'.type');
  if(t==='accessory'&&y!=='type')for(const p of Object.keys(base.values).filter(q=>q.startsWith('accessory.'+x+'.')))dependencies.add(p);
  if(t==='decor'&&z)dependencies.add('decor.'+x+'.'+y);
  if(t==='part')for(const p of Object.keys(base.values).filter(q=>q.startsWith('part.'+x+'.'+y+'.')))dependencies.add(p);
  if(t==='styling'){
   const feature=byId(styling,valueOf(base,k))?.requiresFeature;
   const required={tie:'cb_acc_tie',scarf:'cb_acc_scarf',belt:'cb_acc_belt',sash:'cb_acc_belt'}[feature];
   if(required)dependencies.add('accessory.'+required+'.type');
   if(feature==='hood'||feature==='sash')for(const p of Object.keys(base.values).filter(q=>q.includes('.cb_hood.')||q.endsWith('.waist.sash')))dependencies.add(p);
  }
 }
 const keep=(k)=>dependencies.has(k);
 // Preserve fixed fields and their current base-dependencies for candidate evaluation.
 for(const k of Object.keys(base.values))if(!keep(k)&&!k.startsWith('garment.'))delete base.values[k];
 let dir=byId(styleDirections,valueOf(base,'direction'));
 if(!locked(base,'direction')){
   const w=valueOf(base,'worldview'),available=w?styleDirections.filter(d=>d.worldviewIds.includes(w)||availableRecipes.some(r=>r.direction===d.id&&r.worlds.includes(w))):styleDirections;
   dir=byId(styleDirections,firstDirection)||pick(available.length?available:styleDirections,rng);
   if(dir)base.values.direction=dir.id;
 }
 const w=valueOf(base,'worldview')||pick(dir?.worldviewIds||worldviews.map(x=>x.id),rng);
 if(!locked(base,'worldview')&&w)base.values.worldview=w;
 let chosenWorld=valueOf(base,'worldview');
 if(!locked(base,'style')){const a=pick(dir?.styleIds||styles.map(x=>x.id),rng);if(a)base.values.style=a;}
 let rs=availableRecipes.filter(r=>!chosenWorld||r.worlds.includes(chosenWorld));
 if(!rs.length)return reject(original,'指定した世界観に対応する仕立て例がありません。フルオーダーで自由に選択できます。');
 const same=rs.filter(r=>r.direction===dir?.id);
 rs=[...shuffled(same,rng),...shuffled(rs.filter(r=>r.direction!==dir?.id),rng)];
 // If locks exclude all recipes in the proposed world, try a different world
 // only when the user has not fixed it. Never return a lone outer garment
 // just because it displaced a complete ensemble.
 if(!locked(base,'worldview')){
  const fallback=availableRecipes.filter(r=>!rs.includes(r));
  rs.push(...shuffled(fallback.filter(r=>r.direction===dir?.id),rng),...shuffled(fallback.filter(r=>r.direction!==dir?.id),rng));
 }
 const allowsEmpty=slot=>locked(original,'garment.'+slot)&&!garmentOf(original,slot);
 let s=null,chosenRecipe=null;
 for(const rec of rs){
  const candidate=copy(base);
  if(chosenWorld&&!rec.worlds.includes(chosenWorld)){
   if(locked(candidate,'worldview'))continue;
   candidate.values.worldview=pick(rec.worlds,rng);
  }
  if(!locked(candidate,'direction')&&rec.direction!==dir?.id){
   candidate.values.direction=rec.direction;
   if(!locked(candidate,'style')){
    const d=byId(styleDirections,rec.direction);
    const style=pick(d?.styleIds||styles.map(x=>x.id),rng);
    if(style)candidate.values.style=style;
   }
  }
  for(const slot of SLOT_ORDER){
   const k='garment.'+slot;if(locked(candidate,k))continue;
   const dependent=candidate.locks.some(l=>dependsOnSlot(l,slot)&&valueOf(candidate,l)!==null);
   const next=rec.garments[slot]||null;
   if(dependent){
    const old=garmentOf(original,slot);
    if(old)candidate.values[k]=old.id;else if(next)candidate.values[k]=next;else delete candidate.values[k];
   }else if(next)candidate.values[k]=next;else delete candidate.values[k];
  }
  // If a fixed base blocks a recipe, remove only the unlocked incompatible side.
  for(const pair of conflicts(candidate)){
   const must=k=>locked(candidate,k)||candidate.locks.some(l=>dependsOnSlot(l,k.split('.')[1])&&valueOf(candidate,l)!==null);
   if(must(pair[0])&&must(pair[1]))continue;
   if(must(pair[0]))delete candidate.values[pair[1]];
   else if(must(pair[1]))delete candidate.values[pair[0]];
  }
  if(conflicts(candidate).length)continue;
  const clean=prune(candidate);
  if(!clean.ok||!selectedSlots(candidate).length)continue;
  const complete=!!garmentOf(candidate,'full')||((!!garmentOf(candidate,'upper')||allowsEmpty('upper'))&&(!!garmentOf(candidate,'lower')||allowsEmpty('lower')));
  if(!complete)continue;
  s=candidate;chosenRecipe=rec;break;
 }
 if(!s)return reject(original,'固定項目に合う衣装案を見つけられませんでした。固定を見直すか手動で調整してください。');
 chosenWorld=valueOf(s,'worldview');
 const effectiveDir=directionOf(s);
 const chosenPreset=chosenRecipe?.presetId&&byId(importedPresets,chosenRecipe.presetId);
 if(chosenPreset){
  // Retain the preset's distinctive context and supported sewing details;
  // existing random palette/material/accessory logic below remains in control.
  for(const [key,id] of Object.entries(chosenPreset.values)){
   const [t,slot]=key.split('.');
   if(['direction','worldview','style','garment','palette','material','colorRole','subColorRole','decor','accessory'].includes(t))continue;
   if(dependsOnSlot(key,slot)&&valueOf(s,'garment.'+slot)!==chosenPreset.values['garment.'+slot])continue;
   s=applyAuto(s,key,id);
  }
 }

 for(const role of ROLES){
  const baseColor=effectiveDir?.palette[role];
  const variants=baseColor?[baseColor,...familyColors(baseColor)]:catalog.colors.map(x=>x.id);
  const id=baseColor&&rng()<0.68?baseColor:pick(variants,rng);
  s=applyAuto(s,'palette.'+role,id);
 }
 const presetRole={outer:'primary',middle:'accent',upper:'secondary',lower:'primary',full:'primary',inner:'secondary'};
 for(const slot of selectedSlots(s)){
  const g=garmentOf(s,slot);
  s=applyAuto(s,'colorRole.'+slot,presetRole[slot]);
  s=applyAuto(s,'material.'+slot,pickMaterial(g,effectiveDir,rng));
  if(!g.ensemble&&['cb_jacket','cb_frock_coat','long_coat','cb_tailcoat','cb_trousers'].includes(g.id))s=applyAuto(s,'fit.'+slot,'tailored');
 }
 const target=selectedSlots(s).find(slot=>!garmentOf(s,slot).ensemble&&['outer','middle','upper','full'].includes(slot));
 if(target&&effectiveDir&&rng()<0.90){
  const ds=effectiveDir.preferDecorationIds;
  const d=pick(ds,rng);
  s=applyAuto(s,'decor.'+target+'.1',d);
  if(valueOf(s,'decor.'+target+'.1')){
   const chosen=getDecoration(valueOf(s,'decor.'+target+'.1'));
   const places=garmentLocations(garmentOf(s,target).id);
   const preferred=(chosen?.recommendedPlacements||[]).filter(id=>places.some(x=>x.id===id));
   if(preferred.length)s=applyAuto(s,'decor.'+target+'.1.location',pick(preferred,rng));
  }
 }
 const prefs=accessoryPrefs(effectiveDir?.id,chosenWorld);
 for(const [cat,ids] of Object.entries(prefs)){
  const isShoes=cat==='cb_acc_shoes';
  if(isShoes||rng()<0.63){
   const allowed=choices(s,'accessory.'+cat+'.type');
   s=applyAuto(s,'accessory.'+cat+'.type',pick(ids.filter(id=>allowed.some(o=>o.id===id)),rng));
   if(accIsSelected(s,cat))s=applyAuto(s,'accessory.'+cat+'.color',getAccessoryType(cat)?.color?.metal?'metal':cat==='cb_acc_shoes'?'primary':'accent');
  }
 }
 // Choose a modest compatible detail rather than independently randomizing every sewing axis.
 const upper=selectedSlots(s).find(slot=>['upper','outer','full'].includes(slot)&&!garmentOf(s,slot).ensemble);
 if(upper){
  const g=garmentOf(s,upper);
  if(['cb_shirt','cb_blouse','cb_jacket','long_coat','cb_frock_coat'].includes(g.id)){
   const collars=effectiveDir?.id==='atelier_gothic'?['high_standing_collar','ruffled_collar']:effectiveDir?.id==='atelier_royal'?['high_standing_collar','wing_collar']:['point_collar','notched_lapels'];
   s=applyAuto(s,'part.'+upper+'.collar.shape',pick(collars.filter(id=>choices(s,'part.'+upper+'.collar.shape').some(o=>o.id===id)),rng));
  }
 }
 if(rng()<0.5)s=applyAuto(s,'styling.1',pick(choices(s,'styling.1').filter(d=>['neatly_arranged','casually_worn','coat_worn_open','jacket_worn_open','sleeves_rolled_up'].includes(d.id)).map(d=>d.id),rng));
 if(!validateState(s).ok)return reject(original,'仕立て案を確定できなかったため、前の設定を保持しました。');
 // Verify that every locked value, including explicitly empty fields, remains exactly the same.
 for(const k of original.locks)if(valueOf(original,k)!==valueOf(s,k))return reject(original,'固定項目を保持できないため、前の設定を保持しました。');
 return success(s,'未固定の項目を仕立て直しました。');
}
export function initialState(){const s=rerollAll(emptyState('semi'),()=>0.15,{firstDirection:'atelier_royal'}).state;delete s.values['styling.1'];return s;}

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
export function detailFields(s,slot){
 const g=garmentOf(s,slot);if(!g)return [];
 const {core,more}=partTypesFor(g.id);
 return [{key:'fit.'+slot,label:'シルエット'},{key:'length.'+slot,label:'丈'},...Object.entries(detailExtras).map(([k,d])=>({key:k+'.'+slot,label:d.label})),...[...core,...more].flatMap(t=>getPartType(t).axes.map(a=>({key:'part.'+slot+'.'+t+'.'+a.key,label:getPartType(t).labelJa+'・'+a.labelJa})))].filter(x=>choices(s,x.key).length);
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
