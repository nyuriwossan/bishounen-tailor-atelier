import {catalog} from '../reference/src/catalog/index.js';
import {worldviews,styles,styling} from '../reference/src/data/legacy/reserve.js';
import {styleDirections} from './phase2-data.js?v=1.1.0-rc.4';
import {contextFields,contextLabels,detailExtras,materialExtras,conditionOptions,specialGroups} from './expanded-data.js';
import {importedPresets} from './preset-data.js';

export const EXCLUSION_STORAGE_KEY='bishounenTailor.raffleExclusions.v1';
export const DICTIONARY_CATEGORIES={
 world:'世界観・衣装系統', garment:'基本衣装', full:'全身・セット衣装', detail:'ディテール',
 decor:'装飾', color:'色', material:'素材・柄・質感', accessory:'小物', styling:'着こなし',
 special:'特殊パーツ', other:'その他'
};

// IDs identify a dictionary entry across the slots that use it. Axes in
// different part/accessory definitions remain distinct even if IDs coincide.
const fieldFamilies=new Map();
export function entryFamily(field){
 const known=fieldFamilies.get(field);
 if(known)return known;
 const [type,x,y,z]=field.split('.');
 let family=type;
 if(type==='part')family=[type,y,z].join('.');
 if(type==='special'||type==='accessory')family=[type,x,y].join('.');
 if(type==='decor'&&z)family='decor.'+z;
 if(type==='colorRole'||type==='subColorRole'||type==='decor'&&z==='color'||type==='accessory'&&(y==='color'||y==='color2'))family='colorRole';
 if(type==='decor'&&z==='material'||type==='accessory'&&y==='materialRole')family='material';
 fieldFamilies.set(field,family);
 return family;
}
export const entryKey=(field,id)=>entryFamily(field)+':'+id;

export const raffleEnabled=(exclusions,field,id)=>!exclusions?.size||!exclusions.has(entryKey(field,id));
export const searchText=text=>String(text).normalize('NFKC').toLowerCase().replace(/[_-]+/g,' ').trim();

export function buildDictionary({slotsFor,slotLabel,fieldLabel,imageFor}){
 const entries=new Map();
 function add(category,group,field,options,axis=''){
  for(const o of options){
   const key=entryKey(field,o.id);
   const label=o.labelJa||o.id;
   const image=imageFor(field,o.id);
   const english=o.en||o.promptEn||o.shortPrompt||o.mod||o.noun||o.bare||o.at||o.suffix||o.id;
   entries.set(key,{source:o,key,category,group,field,id:o.id,label,axis,english,image,hex:o.hex,
    search:searchText([label,english,o.id,o.groupJa,o.summaryJa,axis,group,...(o.aliases||[]),...(o.searchAliases||[])].filter(Boolean).join(' '))});
  }
 }
 add('world','衣装系統','direction',styleDirections);
 add('world','世界観','worldview',worldviews);
 add('world','様式','style',styles);
 for(const [key,options] of Object.entries(contextFields))add('world',contextLabels[key],key,options);
 for(const g of [...catalog.singleGarments,...catalog.ensembles]){
  const slot=slotsFor(g)[0];
  add(slot==='full'?'full':'garment',g.ensemble?(g.legacyCategoryJa||'セット衣装'):slot==='full'?'全身単品':slotLabel[slot],'garment.'+slot,[g]);
 }
 add('detail','シルエット','fit.outer',catalog.fits);
 add('detail','丈','length.outer',catalog.lengths);
 for(const part of catalog.partTypes){
  for(const a of part.axes)add('detail',part.labelJa,'part.outer.'+part.id+'.'+a.key,a.options,a.labelJa);
 }
 for(const [key,d] of Object.entries(detailExtras))add('detail',d.label,key+'.outer',d.options);
 for(const o of catalog.decorations)add('decor',o.groupJa||'装飾の種類','decor.outer.1',[o]);
 for(const [axis,options] of Object.entries({location:catalog.locations,arrangement:catalog.arrangements,quantity:catalog.decorationQuantities,size:catalog.decorationSizes})){
  const key='decor.outer.1.'+axis;
  add('decor',fieldLabel(key),key,options);
 }
 const colorFamilies=new Map(catalog.colorFamilies.map(f=>[f.id,f.labelJa]));
 for(const o of catalog.colors)add('color',colorFamilies.get(o.family)||'その他の色','palette.primary',[o]);
 add('other','連動色の役割','colorRole.outer',catalog.colorRoles);
 add('material','素材','material.outer',catalog.materials);
 add('material','柄','pattern.outer',catalog.patterns);
 for(const [key,d] of Object.entries(materialExtras))add('material',d.label,key+'.outer',d.options);
 for(const d of catalog.accessoryTypes){
  for(const a of d.axes)add('accessory',d.labelJa,'accessory.'+d.id+'.'+a.key,a.options,a.labelJa);
  if(d.side){
   const sides=[{id:'left',labelJa:'左'},{id:'right',labelJa:'右'}];
   if(d.side.mode==='pair')sides.unshift({id:'both',labelJa:'左右両方'});
   add('accessory',d.labelJa,'accessory.'+d.id+'.side',sides,'左右');
  }
 }
 for(const o of styling)add('styling',o.groupJa||'着こなし','styling.1',[o]);
 for(const [key,options] of Object.entries(conditionOptions))add('styling',fieldLabel(key+'.outer'),key+'.outer',options);
 for(const d of specialGroups){
  for(const a of d.axes)add('special',d.labelJa,'special.'+d.id+'.'+a.key,a.options,a.labelJa);
 }
 for(const p of importedPresets)add('other',p.complete?'完成衣装プリセット':'主衣装プリセット','preset',[p]);
 return entries;
}

export function loadExclusions(raw,dictionary){
 try{
  const ids=typeof raw==='string'?JSON.parse(raw):raw;
  return new Set(Array.isArray(ids)?ids.filter(id=>dictionary.has(id)):[]);
 }catch{return new Set();}
}
