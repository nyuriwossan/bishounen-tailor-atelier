import {toHsv} from '../../reference/src/core/color.js';
import {FUSIONS} from './fusions.js';

export const AXES=['structure','style','era','culture','use','season','formality','material','motif','color','silhouette'];
const clothing=['garment','full'];
const dimensions={
 structure:new Set([...clothing,'detail','decor','accessory','special','styling','other']),
 style:new Set([...clothing,'world','detail','material','decor','accessory','special','styling','other']),
 era:new Set([...clothing,'world','accessory','other']),
 culture:new Set([...clothing,'world','accessory','other']),
 use:new Set([...clothing,'world','material','accessory','styling','other']),
 season:new Set([...clothing,'world','material','other']),
 formality:new Set([...clothing,'world','material','decor','accessory','styling','other']),
 material:new Set([...clothing,'material','decor','accessory','special','other']),
 motif:new Set([...clothing,'world','detail','material','decor','accessory','special','other']),
 color:new Set(['color']),
 silhouette:new Set([...clothing,'detail','styling','other'])
};
const tagGroups={
 textile:['lace','ribbon','frill','ruffle','braid','tassel','embroidery','brocade','damask','pleat','drap','rosette','textile'],
 metal:['metallic','metal','steel','silver','gold','brass','bronze','chrome','rivets','studs','chainmail'],
 mechanism:['gear','clockwork','circuit','mechanical','cyber','neon','holographic','visor','goggles'],
 organic:['floral','flower','botanical','leaf','vine','petal','rose','feather','animal','fur'],
 emblem:['heraldic','crest','emblem','insignia','epaulette','aiguillette','military'],
 geometry:['geometric','stripe','check','plaid','grid','diamond','zigzag'],
 jewel:['gem','crystal','pearl','rhinestone','sequin','bead']
};
const families={
 cb_style_modern:'modern',cb_style_historical:'historical',cb_style_fantasy:'fantasy',
 cb_style_ethnic:'cultural',cb_style_stage:'stage'
};
// Narrow vocabulary from dictionary identifiers, source groups and tags.
// These are design affinities and uses inferred from the labels.
const signals=[
 [/maid/,['maid'],'service',2],
 [/kimono|haori|hakama|geta|zori|tabi|obi|yukata/,['japanese','atelier_eastern'],'traditional',2],
 [/hanfu|changshan|chinese|frog_closure|mandarin/,['chinese','atelier_eastern'],'traditional',2],
 [/breastplate|gambeson|knight|lamellar|armor|gauntlet|chainmail/,['knight','atelier_knight'],'armor',2],
 [/priest|cassock|choir|liturg|clergy|ritual_robe/,['clergy','atelier_magic'],'ceremonial',3],
 [/gothic|goth_/,['gothic','atelier_gothic'],'theatrical',3],
 [/military|officer|epaulette|aiguillette|campaign/,['military'],'uniform',3],
 [/royal|court|tailcoat|heraldic|ceremonial|crown|coronet/,['royal','atelier_royal'],'ceremonial',4],
 [/steampunk|clockwork|gear_ornament|gear_pattern/,['steampunk'],'fantasy',null],
 [/holographic|cyber|spacesuit|techwear|technical|future|cb_eye_visor|cyberpunk/,['sci_fi','atelier_future'],'technical',1],
 [/street|hoodie|denim|sneaker|cargo|bomber|jogger|track_suit|beanie|skate/,['street','atelier_street'],'casual',0],
 [/tuxedo|business_suit|dress_shirt|oxford|cravat|jabot|opera_glove|frock_coat/,['atelier_gentleman'],'formal',3],
 [/sports|swim|surf|running|athletic|fencing|cheerleader/,['modern','atelier_street'],'sport',0],
 [/school|academic|preppy/,['modern','atelier_gentleman'],'school',2],
 [/workwear|utility|coverall|apron/,['modern'],'work',1],
 [/stage|idol|performance|theatrical|cosplay/,['atelier_stage'],'theatrical',2],
 [/rococo|damask|baroque/,['rococo','royal'],'ceremonial',3],
 [/victorian|edwardian/,['historical','atelier_gothic'],'historical-inspiration',3]
];
const unique=v=>[...new Set(v.filter(Boolean))];
const words=(...values)=>values.flat(Infinity).filter(x=>typeof x==='string').join(' ').toLowerCase();
const add=(record,name,value,status,evidence)=>{
 if(value==null||Array.isArray(value)&&!value.length)return;
 record[name]={status,value,evidence};
};
export function buildKnowledge(dictionary,directions,recipes){
 const observed=new Map(), supported=new Map();
 for(const r of recipes)for(const id of Object.values(r.garments)){
  if(!observed.has(id))observed.set(id,{directions:new Set(),worlds:new Set()});
  observed.get(id).directions.add(r.direction);
  r.worlds.forEach(w=>observed.get(id).worlds.add(w));
 }
 for(const d of directions)for(const id of [...d.preferGarmentIds.map(x=>'garment:'+x),...d.preferMaterialIds.map(x=>'material:'+x),...d.preferDecorationIds.map(x=>'decor:'+x)]){
  if(!supported.has(id))supported.set(id,[]);
  supported.get(id).push(d.id);
 }
 const result=new Map();
 for(const e of dictionary.values()){
  const src=e.source,cat=e.category,garment=clothing.includes(cat),record={};
  const text=words(e.id,src.tags,src.legacyCategory,src.matClasses);
  const matches=cat==='world'||garment||cat==='accessory'||cat==='decor'||cat==='material'?signals.filter(([rx])=>rx.test(text)):[];
  const motif=Object.entries(tagGroups).filter(([,tags])=>tags.some(t=>text.includes(t))).map(([tag])=>tag);
  const current=garment?observed.get(e.id):null;
  const prominent=unique(matches.flatMap(([,styles])=>styles));
  const style=unique([...prominent,...(src.styles||[]).map(x=>families[x]||x),...(current?.directions||[]),...(supported.get(e.key)||[]),
   ...(e.field==='style'||e.field==='direction'?[e.id]:[])]);
  const fusional=FUSIONS.filter(r=>garment&&r.bases.includes(e.id)).map(r=>r.primaryStyle);
  const profiles=unique([...style,...fusional]);
  add(record,'style',profiles,prominent.length||fusional.length||current?'inferred':'explicit',
   prominent.length||fusional.length||current?'実ID・辞書タグ・既存骨格・融合アンカー':'辞書の様式・系統推奨');
  add(record,'motif',motif,'inferred','既存ID・タグ・素材分類の語彙');
  if(matches.length){
   add(record,'use',unique(matches.map(m=>m[2])),'inferred','名称・タグの限定語彙');
   add(record,'formality',matches.find(m=>m[3]!=null)?.[3],'inferred','名称・用途から見たデザイン上の目安');
  }
  if(e.field==='era')add(record,'era',[e.id],'explicit','時代辞書');
  if(e.field==='season')add(record,'season',[e.id],'explicit','季節辞書');
  if(garment){
   add(record,'structure',{slot:e.field.split('.')[1],layer:src.layer,cover:src.cover,kind:src.kind,ensemble:src.ensemble},'explicit','衣装辞書');
   add(record,'silhouette',{kind:src.kind,layer:src.layer},'explicit','衣装辞書の形状分類');
   const cultures=prominent.filter(x=>['japanese','chinese'].includes(x));
   add(record,'culture',cultures,'inferred','衣装名に明示された文化語彙');
   const material=src.kind==='cb_kind_armor'?['rigid','leather','textile']:
    /cb_kind_(top|shirt|pants|dress|skirt|jumpsuit|underwear)/.test(src.kind)?['textile','knit']:null;
   add(record,'material',material,'inferred','衣装の構造分類と素材分類');
  }
  if(e.field==='preset')add(record,'structure',{references:Object.entries(src.values)},'explicit','既存プリセットの展開');
  if(cat==='detail'||cat==='accessory'||cat==='special'||cat==='styling'||cat==='decor'||e.field==='colorRole.outer'){
   add(record,'structure',{axis:e.field,group:e.group,condition:src.showWhen||src.requiresFeature,
    exclusive:src.exclusive||src.exclusiveGroup,placements:src.recommendedPlacements,weight:src.weight},'explicit','辞書の軸・適用条件・配置');
  }
  if(cat==='detail'&&(/^(fit|length|upperVolume|lowerVolume)\./.test(e.field)||/volume|asymmetry|shape|length/.test(e.field))){
   add(record,'silhouette',{id:e.id,axis:e.field,tags:src.tags},'explicit','ディテール辞書の形状軸');
  }
  if(e.field==='material.outer')add(record,'material',{classes:src.matClasses,tags:src.tags,
   worlds:src.recommendedWorldviews,garments:src.recommendedGarments,suggestions:src.suggestions},'explicit','素材辞書');
  if(cat==='material'&&e.field!=='material.outer')add(record,'material',{axis:e.field,tags:src.tags},'explicit','素材・柄・質感辞書');
  if(cat==='color')add(record,'color',{...toHsv(e.hex),family:src.family,tone:src.tone,temperature:src.temperature,
   value:src.value,saturation:src.saturation,recommendedWith:src.recommendedWith},'explicit','色辞書のHEX・色調・推奨');
  for(const axis of AXES)if(!record[axis])record[axis]={status:dimensions[axis].has(cat)?'unknown':'na'};
  result.set(e.key,{category:cat,label:e.label,attributes:record,styles:profiles,prominent,worlds:[...(current?.worlds||[])],
   formality:record.formality.value,motifs:motif,material:record.material.value,color:record.color.value});
 }
 return result;
}
