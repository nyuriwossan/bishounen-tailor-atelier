import {FUSIONS,STYLE_DOMAINS} from './fusions.js';

export const COHESION_OPTIONS={strict:'厳格',flexible:'柔軟',free:'自由'};
export const DEFAULT_CONCEPT={world:'auto',primary:'auto',secondary:'auto',cohesion:'flexible'};
export const normalizeGachaSettings=(raw,styles,worlds)=>{
 const valid=new Set([...styles.map(o=>o.id),...Object.keys(STYLE_DOMAINS)]);
 const primary=valid.has(raw?.primary)?raw.primary:'auto';
 const secondary=raw?.secondary==='none'||valid.has(raw?.secondary)?raw.secondary:'auto';
 return {
  primary,secondary,world:worlds.some(w=>w.id===raw?.world)?raw.world:'auto',
  cohesion:Object.hasOwn(COHESION_OPTIONS,raw?.cohesion)?raw.cohesion:'flexible'
 };
};

const recipesFor=(p,s)=>FUSIONS.filter(r=>r.primaryStyle===p&&r.secondaryStyle===s||r.primaryStyle===s&&r.secondaryStyle===p);
const failure=(code,message)=>({code,message});
export function planConcept(state,pins,options,knowledge,styles,worlds,category,enabled){
 const request=normalizeGachaSettings(options,styles,worlds);
 const preserved=category?options.concept:null;
 const lockedGarments=Object.entries(state.values).filter(([k])=>k.startsWith('garment.')&&pins.has(k)).map(([,id])=>id);
 const anchorStyles=lockedGarments.map(id=>knowledge.get('garment:'+id)?.prominent||[]).filter(styles=>styles.length);
 const fixedStyle=pins.has('style')?state.values.style:null;
 const fixedWorld=pins.has('worldview')?state.values.worldview:null;
 let primary=preserved?.primary||fixedStyle||(request.primary!=='auto'?request.primary:null);
 let secondary=preserved?.secondary||(request.secondary!=='auto'&&request.secondary!=='none'?request.secondary:null);
 const requestedWorld=preserved?.world||(request.world!=='auto'?request.world:null);
 const conflict=()=>failure('fixed-conflict','固定または現在のコンセプトと指定が競合しています。衣装・世界観・様式の固定を確認してください。');
 if(!category&&(request.primary!=='auto'&&pins.has('style')&&fixedStyle!==request.primary||
  requestedWorld&&pins.has('worldview')&&fixedWorld!==requestedWorld))return conflict();
 if(!primary&&anchorStyles.length&&anchorStyles.every(s=>s.includes(anchorStyles[0][0])))primary=anchorStyles[0][0];
 if(!primary&&lockedGarments.length)primary=FUSIONS.find(r=>lockedGarments.every(id=>r.bases.includes(id)))?.primaryStyle||null;
 if(category&&!primary)primary=state.values.style||null;
 if(!primary&&secondary){
  const suitable=FUSIONS.find(r=>(r.primaryStyle===secondary||r.secondaryStyle===secondary)&&(!lockedGarments.length||lockedGarments.some(id=>r.bases.includes(id))));
  primary=suitable&&(suitable.primaryStyle===secondary?suitable.secondaryStyle:suitable.primaryStyle);
 }
 if(!category&&request.primary!=='auto'&&lockedGarments.length&&primary&&anchorStyles.length&&lockedGarments.includes(state.values['garment.full'])){
  const a=knowledge.get('garment:'+state.values['garment.full']);
  const variants=FUSIONS.filter(r=>(r.primaryStyle===primary||r.secondaryStyle===primary)&&r.bases.includes(state.values['garment.full']));
  if(a?.prominent.length&&!a.styles.includes(primary)&&!variants.length)return conflict();
 }
 let recipes=[];
 if(secondary){
  recipes=recipesFor(primary,secondary).filter(r=>!pins.has('garment.full')||!state.values['garment.full']||r.bases.includes(state.values['garment.full']));
  if(!recipes.length)return failure('fusion-unavailable','指定した主様式・副様式を現在の衣装でつなぐ融合レシピがありません。副様式や固定を確認してください。');
 }else if(!category&&request.secondary==='auto'){
  recipes=FUSIONS.filter(r=>(!primary||[r.primaryStyle,r.secondaryStyle].includes(primary))&&
    (!lockedGarments.length||lockedGarments.some(id=>r.bases.includes(id))));
 }
 const knownPrimary=styles.some(s=>s.id===primary);
 const explicitStyle=knownPrimary&&request.primary!=='auto'&&!category;
 if(explicitStyle&&!pins.has('style')&&!enabled('style',primary)||requestedWorld&&!fixedWorld&&!category&&!enabled('worldview',requestedWorld)){
  return failure('excluded','指定した世界観・様式が抽選辞書で除外されています。');
 }
 return {primary,secondary,world:fixedWorld||requestedWorld||(category?state.values.worldview:null),cohesion:request.cohesion,
  explicitStyle,explicitPrimary:request.primary!=='auto',requiresFusion:!!secondary,recipes,
  anchorStyles,allowAutoFusion:request.secondary==='auto'&&!category,category};
}
