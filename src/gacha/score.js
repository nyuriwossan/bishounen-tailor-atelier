import {entryKey} from '../dictionary.js?v=1.2.0-rc.1';
import {FUSIONS} from './fusions.js';

export const THRESHOLDS={strict:0.75,flexible:0.58,free:0};
export const NOVELTY={classic:0.1,personal:0.3,bold:0.6,experimental:0.85};
export const SCORE_WEIGHTS={style:0.25,color:0.20,formality:0.15,material:0.15,motif:0.15,silhouette:0.10};
export const RULES={
 styleCollision:{axis:'style',grade:'discouraged',reason:'用途や様式が離れた要素に共通意匠が少ない',source:'統合仕様書 §4・§6'},
 formalityGap:{axis:'formality',grade:'discouraged',reason:'主衣装と目立つ小物の格式に大きな差',source:'けだま 相性規則・Gemini 用途と格式'},
 paletteClash:{axis:'color',grade:'discouraged',reason:'強い色を広い役割に重ね、橋渡しが少ない',source:'Gemini 配色設計'},
 competingMotifs:{axis:'motif',grade:'discouraged',reason:'柄や装飾の主題が多く、焦点が分散',source:'けだま 装飾と焦点'},
 competingVolume:{axis:'silhouette',grade:'conditional',reason:'複数の大きなシルエットが競合',source:'Gemini シルエット'},
 materialPair:{axis:'material',grade:'compatible',reason:'衣装構造と素材・表面特性を照合',source:'既存素材辞書・Gemini 素材'},
 realizedFusion:{axis:'style',grade:'recommended',reason:'主衣装・副様式の要素・橋渡しが実際に採用された',source:'統合仕様書 §5'},
 sparseKnowledge:{axis:'all',grade:'unknown',reason:'相性を評価する属性が不足',source:'統合仕様書 §6'}
};
const mean=values=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
const clamp=n=>Math.max(0,Math.min(1,n));
const intersects=(a,b)=>a.some(x=>b.includes(x));
const hue=(a,b)=>180-Math.abs(180-Math.abs(a.h-b.h));
const stableRoles=['primary','secondary','accent'];

const baseFields=['garment.full','garment.outer','garment.middle','garment.upper','garment.lower','garment.inner'];
export function judgeFusion(state,recipe){
 if(!recipe)return null;
 const base=baseFields.map(k=>state.values[k]).find(id=>id&&recipe.bases.includes(id));
 if(!base)return null;
 const rows=Object.entries(state.values);
 const secondary=rows.filter(([k,id])=>recipe.secondary.includes(entryKey(k,id)));
 const support=rows.filter(([k,id])=>recipe.support.includes(entryKey(k,id)));
 if(!secondary.length||!support.length)return null;
 return {id:recipe.id,primaryStyle:recipe.primaryStyle,secondaryStyle:recipe.secondaryStyle,
  bridge:recipe.bridge,base,elements:[...secondary,...support].map(([k,id])=>({field:k,id}))};
}

export function scoreOutfit(state,knowledge,concept={},pins=new Set()){
 const rows=Object.entries(state.values).map(([k,id])=>({key:k,id,a:knowledge.get(entryKey(k,id))})).filter(r=>r.a);
 const garments=rows.filter(r=>r.key.startsWith('garment.'));
 const base=garments.find(r=>r.key==='garment.full')||garments.find(r=>r.key==='garment.outer')||garments[0];
 const significant=rows.filter(r=>r.key.startsWith('garment.')||r.a.category==='material'||
  /^decor\.\w+\.[12]$|^accessory\..+\.type$|^special\..+\.type$/.test(r.key));
 let realFusion=judgeFusion(state,concept.recipe);
 if(!concept.recipe&&concept.discoverFusion!==false){
  for(const r of FUSIONS){realFusion=judgeFusion(state,r);if(realFusion)break;}
 }
 const established=base?.a.prominent?.length?base.a.prominent:base?.a.styles||[];
 const formal=base?.a.formality;
 const reasons=[],strong=[],anchored=[];
 const flag=(name,items)=>{
  if(reasons.includes(name))return;
  reasons.push(name);
  if(RULES[name].grade==='discouraged')(items.every(r=>pins.has(r.key))?anchored:strong).push(name);
 };
 const styleValues=[];
 for(const r of significant){
  if(!r.a.styles.length)continue;
  const recipe=realFusion&&FUSIONS.find(f=>f.id===realFusion.id);
  const key=entryKey(r.key,r.id);
  const bridge=recipe&&(recipe.bases.includes(r.id)||recipe.secondary.includes(key)||recipe.support.includes(key));
  const related=established.length&&intersects(r.a.styles,established);
  const central=r===base||bridge||related||r.a.styles.includes(concept.primary)||r.a.styles.includes(state.values.direction);
  const unlike=base&&r!==base&&r.a.prominent.length&&base.a.prominent.length&&!intersects(r.a.prominent,base.a.prominent);
  const shared=base&&intersects(r.a.motifs,base.a.motifs);
  if(unlike&&!central&&!shared&&formal!=null&&r.a.formality!=null&&Math.abs(formal-r.a.formality)>=2)flag('styleCollision',[base,r]);
  styleValues.push(central?0.97:shared?0.83:unlike?0.43:0.74);
 }
 const formality=[];
 for(const r of significant){
  if(!base||r===base||formal==null||r.a.formality==null)continue;
  const gap=Math.abs(formal-r.a.formality);
  const fusionElement=realFusion?.elements.some(e=>e.field===r.key&&e.id===r.id);
  if(gap>=3&&!fusionElement)flag('formalityGap',[base,r]);
  formality.push(fusionElement?0.92:1-gap*0.18);
 }
 const colors=stableRoles.map(role=>rows.find(r=>r.key==='palette.'+role));
 const [p,s,a]=colors.map(r=>r?.a.color);
 let color=null;
 if(p&&s&&a){
  const spread=hue(p,s),accent=hue(p,a),rich=[p,s,a].filter(c=>c.saturation==='rich').length;
  const neutral=[p,s,a].some(c=>c.saturation==='none'||c.s<0.16);
  const related=[s,a].some(c=>c.family===p.family||hue(c,p)<42);
  const complementary=accent>=135&&spread<60;
  const clash=rich===3&&!neutral&&!related&&!complementary&&!['vivid','surprise','jewel'].includes(concept.palette);
  if(clash)flag('paletteClash',colors);
  color=clash?0.47:neutral||related||complementary?0.94:0.79;
 }
 const surfaces=significant.filter(r=>r.key.startsWith('material.'));
 const materials=surfaces.map(r=>{
  const slot=r.key.split('.')[1],g=garments.find(g=>g.key==='garment.'+slot);
  const classes=r.a.material?.classes||[];
  const known=Array.isArray(g?.a.material)?g.a.material:[];
  const supported=known.length&&intersects(classes,known)||r.a.material?.worlds?.includes(state.values.worldview);
  return supported?0.96:classes.length?0.79:null;
 }).filter(v=>v!==null);
 if(materials.length)reasons.push('materialPair');
 const focal=significant.filter(r=>r.a.motifs.length&&!r.key.startsWith('garment.'));
 const repeated=focal.some((r,i)=>focal.slice(0,i).some(q=>intersects(q.a.motifs,r.a.motifs)));
 const motifs=new Set(focal.flatMap(r=>r.a.motifs));
 if(motifs.size>=5&&focal.length>=5&&!realFusion)flag('competingMotifs',focal);
 const volume=rows.filter(r=>/^(fit|upperVolume|lowerVolume|part)\./.test(r.key)&&/oversized|voluminous|huge|very_wide|balloon/.test(r.id));
 if(volume.length>=3)flag('competingVolume',volume);
 if(realFusion)reasons.push('realizedFusion');
 const scores={style:mean(styleValues),color,formality:mean(formality),material:mean(materials),
  motif:focal.length?realFusion?0.97:motifs.size>=5?0.55:repeated?0.91:0.77:null,
  silhouette:garments.length?volume.length>=3?0.58:0.91:null};
 let sum=0,weight=0;
 for(const [axis,w] of Object.entries(SCORE_WEIGHTS))if(scores[axis]!==null){sum+=scores[axis]*w;weight+=w;}
 const coverage=weight;
 if(coverage<0.50)reasons.push('sparseKnowledge');
 // Missing observations shrink the estimate towards a neutral prior. They
 // never give an outfit full marks or introduce a structural veto.
 const cohesion=clamp((sum+(1-weight)*0.74)-strong.length*0.025);
 const noveltySources=[];
 if(realFusion)noveltySources.push('fusion');
 if(cohesion>=0.72){
  if(color>=0.79&&p&&a&&(hue(p,a)>=130||concept.palette==='surprise'))noveltySources.push('palette');
  if(materials.some(v=>v>=0.96)&&surfaces.some(r=>r.a.motifs.some(t=>['metal','mechanism','jewel'].includes(t))))noveltySources.push('material');
  if(volume.length&&volume.length<3)noveltySources.push('silhouette');
  if(repeated&&motifs.size>=2&&motifs.size<=4)noveltySources.push('motif');
  if(significant.some(r=>r.key.startsWith('accessory.')&&r.a.motifs.includes('mechanism'))&&(realFusion||motifs.has('metal')))noveltySources.push('accessory');
 }
 return {cohesion,novelty:clamp(noveltySources.length/5),coverage,scores,reasons,strong,anchored,noveltySources,fusion:realFusion};
}

export function historySimilarity(state,history,pins,eligible){
 let penalty=0,total=0;
 for(const [i,values] of history.slice(-5).reverse().entries()){
  const keys=Object.keys(state.values).filter(key=>!pins.has(key)&&eligible(key));
  if(!keys.length)continue;
  const salience=key=>key.startsWith('garment.')?3:key.startsWith('palette.')?1.5:1;
  const matches=keys.reduce((sum,key)=>sum+(state.values[key]===values[key]?salience(key):0),0);
  penalty+=matches/keys.reduce((sum,key)=>sum+salience(key),0)/(i+1);
  total+=1/(i+1);
 }
 return total?penalty/total:0;
}
