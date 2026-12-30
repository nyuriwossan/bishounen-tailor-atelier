import {toHsv} from '../reference/src/core/color.js';

export const RAFFLE_CATEGORIES={
 garment:'衣装', detail:'ディテール', palette:'配色', material:'素材・柄',
 decor:'装飾', accessory:'小物', styling:'着こなし'
};
export const RAFFLE_OPTIONS={
 density:{none:'装飾なし', restrained:'控えめ', standard:'標準', festive:'華やか', lavish:'豪華絢爛', auto:'おまかせ'},
 boldness:{classic:'王道', personal:'個性的', bold:'大胆', experimental:'実験的'},
 palette:{auto:'おまかせ', same:'同系色', analogous:'類似色', complementary:'補色', monochrome:'モノトーン',
  pastel:'パステル', dark:'ダークトーン', jewel:'宝石色', japanese:'和色', vivid:'高彩度', metallic:'メタリック重視', surprise:'意外性重視'}
};
export const DEFAULT_RAFFLE={density:'standard',boldness:'personal',palette:'auto'};

const approaches={
 classic:{affinity:12, outside:0.35, substitutions:0.5, variety:0.8, accessories:2},
 personal:{affinity:6, outside:0.9, substitutions:0.85, variety:1.1, accessories:3},
 bold:{affinity:3, outside:1.7, substitutions:1.35, variety:1.35, accessories:3},
 experimental:{affinity:1.7, outside:2.8, substitutions:2.15, variety:1.6, accessories:4}
};
export function raffleSettings(options={}){
 const requested={...options,boldness:options.originality??options.boldness,palette:options.palettePolicy??options.palette};
 const settings=Object.fromEntries(Object.entries(DEFAULT_RAFFLE).map(([key,fallback])=>[
  key,Object.hasOwn(RAFFLE_OPTIONS[key],requested[key])?requested[key]:fallback
 ]));
 return {...settings,...approaches[settings.boldness]};
}

export function weightedPick(items,rng,weight){
 const weights=items.map(weight);
 const total=weights.reduce((sum,value)=>sum+value,0);
 if(!total)return null;
 let draw=rng()*total;
 for(let i=0;i<items.length;i++){
  draw-=weights[i];
  if(draw<0)return items[i];
 }
 return items[weights.findLastIndex(w=>w>0)];
}

const japanese=new Set([
 'warm_ivory','ink_black','vermilion','brick_red','oxblood','cherry_blossom_pink','dusty_rose','terracotta',
 'gold_ochre','mustard_yellow','matcha_green','moss_green','pine_green','celadon','deep_navy','navy','lapis_blue',
 'wisteria','plum_purple','chestnut_brown','warm_brown','antique_gold','oxidized_silver'
]);
const hueDistance=(a,b)=>180-Math.abs(180-Math.abs(a.h-b.h));
const metal=c=>c.family==='metal';
const gem=c=>c.family==='gem';
const neutral=c=>c.saturation==='none';
const chromatic=c=>!neutral(c)&&!metal(c);
const dark=c=>c.value==='dark'||c.tone==='deep';
const pastel=c=>c.value==='light'&&c.saturation!=='rich';
const vivid=c=>c.saturation==='rich'&&c.tone==='vivid';
const surpriseAngle=[95,145,215,265];
const colorIndex=new WeakMap();

export function drawPalette(colors, roles, current, isFixed, direction, settings, rng, enabled=()=>true){
 const profile=settings.palette==='auto'?weightedPick(
  ['same','analogous','complementary','monochrome','pastel','dark','jewel','japanese','vivid','metallic','surprise'],
  rng,p=>p==='japanese'&&direction?.id==='atelier_eastern'?7:
   ['same','analogous','dark'].includes(p)?4:p==='surprise'?settings.variety:1.6
 ):settings.palette;
 if(!colorIndex.has(colors))colorIndex.set(colors,new Map(colors.map(c=>[c.id,{...c,...toHsv(c.hex)}])));
 const byId=colorIndex.get(colors);
 const bank=[...byId.values()];
 const result={};
 const fixedColors=roles.filter(isFixed).map(role=>byId.get(current(role))).filter(Boolean);
 const used=new Set(fixedColors.map(c=>c.id));
 const eligible={
  same:chromatic, analogous:chromatic, complementary:chromatic, monochrome:neutral, pastel,
  dark, jewel:gem, japanese:c=>japanese.has(c.id)&&!metal(c), vivid,
  metallic:c=>metal(c)||neutral(c), surprise:chromatic
 };
 const angle=weightedPick(surpriseAngle,rng,()=>1);
 for(const role of roles){
  if(isFixed(role)){result[role]=current(role);continue;}
  const primary=byId.get(result.primary);
  const anchor=primary&&chromatic(primary)?primary:byId.get(result.secondary)||fixedColors.find(chromatic)||primary;
  const dh=c=>anchor?hueDistance(anchor,c):0;
  const offset=role==='secondary'?angle:(angle+90)%360;
  const offAxis=c=>Math.min(Math.abs((c.h-anchor.h+360)%360-offset),360-Math.abs((c.h-anchor.h+360)%360-offset));
  let rule=eligible[profile];
  if(role==='metal')rule=c=>metal(c)&&(profile!=='monochrome'||c.s<0.15);
  else if(role==='gem')rule=c=>gem(c)&&(profile!=='monochrome'||c.s<0.15);
  else if(role==='primary'&&profile==='metallic')rule=metal;
  else if(role!=='primary'&&anchor){
   if(profile==='same')rule=chromatic(anchor)?c=>chromatic(c)&&dh(c)<=(c.family===anchor.family?30:16):neutral;
   if(profile==='analogous'&&chromatic(anchor))rule=c=>chromatic(c)&&dh(c)>16&&dh(c)<=65;
   if(profile==='complementary'&&chromatic(anchor)){
    rule=role==='secondary'?c=>chromatic(c)&&dh(c)<=30:c=>chromatic(c)&&dh(c)>=145;
   }
   if(profile==='metallic'&&role==='secondary')rule=c=>!metal(c)&&neutral(c);
   if(profile==='surprise'&&chromatic(anchor))rule=c=>chromatic(c)&&dh(c)>=55&&offAxis(c)<=55;
  }
  const available=bank.filter(c=>!used.has(c.id)&&enabled(role,c.id));
  let candidates=available.filter(rule);
  if(settings.palette==='auto'){
   if(!candidates.length)candidates=available.filter(eligible[profile]);
   if(!candidates.length)candidates=available;
  }
  const preferred=byId.get(direction?.palette?.[role]);
  const previous=current(role);
  const chosen=weightedPick(candidates,rng,c=>{
   let weight=c.id===previous?0.025:1;
   if(preferred&&(preferred.id===c.id||preferred.family===c.family))weight*=1+settings.affinity/4;
   if(settings.concept?.recipe?.colors.includes(c.id))weight*=3;
   if(anchor&&role!=='primary'){
    // Lightness separates adjacent base colors. Accent targets the opposite
    // hue for complements and an off-axis hue for unexpected palettes.
    weight*=1+Math.abs(anchor.v-c.v);
    if(profile==='surprise'&&chromatic(c)&&chromatic(anchor)){
     weight*=1+9/(1+offAxis(c)/20);
    }else if(profile==='complementary'&&role==='accent'){
     weight*=1+180/(20+Math.abs(180-dh(c)));
    }else if(role==='gem'||role==='metal'||!['same','analogous','complementary'].includes(profile)){
     weight*=1+2/(1+dh(c)/45);
    }
    if(anchor.recommendedWith?.includes(c.id))weight*=2;
   }else if(role==='primary'&&fixedColors.some(f=>f.recommendedWith?.includes(c.id)))weight*=2;
   return weight;
  });
  if(chosen){result[role]=chosen.id;used.add(chosen.id);}
 }
 return result;
}
