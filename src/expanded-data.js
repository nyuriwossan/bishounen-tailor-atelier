// Existing costume-builder snapshot of outfit-prompt-workshop
// 068b1892dc209afb300b8a4eddaa62f825f9f2e0; preserve source IDs and prompts.
import {silhouette,partSlots} from '../reference/src/data/legacy/parts.js';
import {transparency,surfaces,thickness} from '../reference/src/data/legacy/materials.js';
import {conditions,specialParts,eras,roles,occasions,seasons,motifs} from '../reference/src/data/legacy/reserve.js';
export const contextFields={era:eras,role:roles,occasion:occasions,season:seasons,motif:motifs};
export const contextLabels={era:'時代',role:'役柄',occasion:'場面',season:'季節',motif:'モチーフ'};
const legacyPart=id=>partSlots.find(x=>x.id===id).options;
export const detailExtras={
 upperVolume:{label:'上半身のボリューム',options:silhouette.upperVolume,zone:'cb_zone_upper'},
 lowerVolume:{label:'下半身のボリューム',options:silhouette.lowerVolume,zone:'cb_zone_lower'},
 symmetry:{label:'左右のバランス',options:silhouette.symmetry},
 mermaidTail:{label:'人魚衣装の尾びれ',options:legacyPart('mermaid_tail_form'),ids:['mermaid_tail','shell_top_mermaid_set','sea_silk_mermaid_outfit']},
};
export const materialExtras={
 transparency:{label:'透け感',options:transparency},
 surface:{label:'表面の質感',options:surfaces},
 thickness:{label:'生地の厚さ',options:thickness}
};
// One state and one deliberate treatment per garment; no two mutually exclusive
// severities of the same state. The source's two synonymous "visibly repaired"
// entries use mend_marks, preserving repaired as an import alias in the mapping.
export const conditionOptions={
 condition:conditions.filter(x=>x.group==='state'&&x.id!=='repaired').map(x=>({...x,shortPrompt:x.base})),
 treatment:conditions.filter(x=>x.group==='treatment').map(x=>({...x,shortPrompt:x.base}))
};
export const specialGroups=[
 ...specialParts.slots.map(s=>({...s,axes:s.axes.map(a=>({...a,options:a.options.filter(o=>!o.individual)}))})),
 ...[['decorativeChains','飾り鎖'],['restraintChains','物語用の鎖・拘束具'],['floating','浮遊装飾'],['magical','魔法装飾']].map(([id,labelJa])=>({id,labelJa,axes:[{key:'type',labelJa:'種類',options:specialParts[id]}]}))
];
export const specialGroup=id=>specialGroups.find(x=>x.id===id);
export function conditionPhrase(item,material){
 if(!item)return '';
 for(const cls of material?.matClasses||[])if(item.byClass?.[cls])return item.byClass[cls];
 return item.base;
}
export function specialPhrase(group,values,colorName){
 const def=specialGroup(group);if(!def)return '';
 const o=k=>def.axes.find(a=>a.key===k)?.options.find(v=>v.id===values[k]);
 const type=o('type');if(!type)return '';
 const count=o('count'),color=o('color'),adjs=(def.phraseOrder||[]).map(k=>o(k)?.shortPrompt).filter(Boolean);
 let noun=type.shortPrompt;
 if(count?.plural&&group==='tail'&&noun.endsWith(' tail'))noun+='s';
 const link=color?.linkTo?.split('.')[1],c=link?colorName(link):'';
 return [count?.shortPrompt,...adjs,c,noun,o('position')?.shortPrompt,o('tip')?.shortPrompt&&'with '+o('tip').shortPrompt].filter(Boolean).join(' ');
}
