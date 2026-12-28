// Phase 2 planning only: no image generation. All candidates are dictionary IDs,
// non-existing, unique and mapped to future manifest key. Keep all 99 originals.
import fs from 'node:fs';import * as c from '../src/core.js';
const rows=[];
function add(category,key,field,ids,options){
 for(const id of ids.trim().split(/\s+/)){
  const o=options.find(x=>x.id===id);if(!o)throw new Error('unknown '+field+' '+id);
  if(c.imageFor(field,id))throw new Error('already illustrated '+key+id);
  rows.push({category,key:key+id,id,labelJa:o.labelJa,english:field==='preset'?c.outputPrompts(c.applyPreset(c.emptyState('full'),id).state).detailed:o.en||o.shortPrompt||o.promptEn||o.base||o.summaryJa,source:'existing dictionary',field});
 }
}
const garment=(category,ids,all)=>add(category,'garment:','garment.full',ids,all);
garment('基本衣装',`
pannier_court_gown gothic_dress lolita_dress qipao cb_kirtle
furisode yukata kaftan deel boubou houppelande
bib_front_shirt cb_blouse casual_shirt overbust_corset
double_breasted_vest longline_vest knitted_vest utility_vest
quilted_gambeson chainmail_tunic cb_breastplate armored_vest
culottes cb_blazer cb_denim_jacket cb_bomber_jacket cb_puffer_jacket
trench_coat cb_peacoat cape_coat fur_coat woven_poncho happi_coat kariginu cb_tabard
`,c.catalog.singleGarments);
garment('セット衣装',`
business_suit tuxedo tailcoat_suit frock_coat_suit doublet_and_hose
fictional_police_uniform mafia_style_suit marching_band_uniform lamellar_armor_set light_combat_outfit
choir_robe nun_habit layered_ritual_robes eastern_cloak_robe adventurer_outfit
hakama_outfit haori_hakama modern_kimono_outfit modern_chinese_outfit tang_style_outfit
jinbei shinobi_outfit hanbok ao_dai kurta_set chiton_himation kilt_set mariachi
lederhosen_set kente folk idol_stage_outfit stage_magician_outfit suspender_shirt_trousers linen_shirt_wide_trousers buttoned_pajama_set
`,c.catalog.ensembles);
const part=(t,a,ids)=>add('ディテール','partOption:'+t+':'+a+':','part.outer.'+t+'.'+a,ids,c.getPartType(t).axes.find(x=>x.key===a).options);
part('collar','shape','stand_collar sailor_collar spread_collar button_down_collar peter_pan_collar shawl_collar peak_lapels fur_trimmed_collar asymmetric_lapels');
part('neckline','shape','boat_neck square_neckline sweetheart_neckline keyhole_neckline cowl_neckline surplice_neckline');
part('shoulders','shape','padded_shoulders puff_shoulders dropped_shoulders epaulettes cape_shoulders');
part('sleeves','shape','lantern_sleeves leg_of_mutton_sleeves trumpet_sleeves raglan_sleeves dolman_sleeves batwing_sleeves');
part('sleeves','structure','split_sleeves detached_sleeves');
part('sleeves','cuff','french_cuffs ruffled_cuffs buckled_cuffs split_cuffs');
part('closure','type','double_breasted frog_closures corset_lacing clasp_closure');
part('hem','shape','scalloped_hem handkerchief_hem high_low_hem fishtail_hem');
part('cb_bodice','construction','princess_seams corseted_structure');
add('装飾','decoration:','decor.outer.1',`
silver_embroidery crystal_embroidery rose_ornament cross_ornament metal_studs pearl_details feather_details ruffles piping tassels fur_trim sequins rhinestones gem_settings epaulette_ornaments fictional_insignia lace_panels gear_ornaments clockwork_details soutache smocking pintucks fringe rosettes ornamental_clasps
`,c.catalog.decorations);
const acc=(t,ids)=>add('小物','accessoryOption:'+t+':type:','accessory.'+t+'.type',ids,c.getAccessoryType(t).axes.find(x=>x.key==='type').options);
acc('cb_acc_headwear','cb_hat_top cb_hat_bowler cb_hat_beret officer_cap tricorn_hat witch_hat tall_crown');
acc('cb_acc_mask','masquerade_mask venetian_full_face_mask cb_mask_fox cb_mask_plague');
acc('cb_acc_hair','cb_hair_kanzashi cb_hair_comb');
acc('cb_acc_necklace','cb_neck_choker cb_neck_torc');
acc('cb_acc_tie','cb_tie_jabot cb_tie_ascot cb_tie_bolo');
acc('cb_acc_watch','cb_watch_pocket');
acc('cb_acc_belt','cb_belt_corset cb_belt_sword');
acc('cb_acc_earrings','cb_ear_chandelier cb_ear_cuff');
acc('cb_acc_shoes','cb_shoe_zori cb_shoe_platform');
add('素材・柄','material:','material.outer','organza flowing_chiffon jacquard tweed suede mesh chainmail',c.catalog.materials);
add('素材・柄','pattern:','pattern.outer','damask pinstripe tartan houndstooth paisley dragon_pattern gear_pattern',c.catalog.patterns);
const special=(t,ids)=>add('特殊パーツ','specialOption:'+t+':type:','special.'+t+'.type',ids,c.specialGroups.find(g=>g.id===t).axes.find(a=>a.key==='type').options);
special('wings','angel_wings fallen_angel_wings demon_wings mechanical_wings butterfly_wings dragon_wings');
special('horns','horn_ram horn_antler horn_crystal');
special('halo','halo_ring halo_gear');
special('tail','tail_fox tail_dragon');
special('magical','magic_circle');
add('完成プリセット','preset:','preset','royalty knight gothic_tailcoat clockwork_suit ritual_priest prince_half_cape recipe_dragon_robe recipe_space_captain circus_ringmaster',c.importedPresets);
const counts=Object.fromEntries([...new Set(rows.map(x=>x.category))].map(k=>[k,rows.filter(r=>r.category===k).length]));
if(new Set(rows.map(x=>x.key)).size!==rows.length||rows.length!==201)throw Error('plan '+JSON.stringify(counts));
const existingBytes=c.imageManifest.reduce((sum,x)=>sum+fs.statSync(new URL('../'+x.image,import.meta.url)).size,0);
fs.writeFileSync(new URL('../data/phase2-image-plan.json',import.meta.url),JSON.stringify({existing:99,existingBytes,targetTotal:300,newCount:201,estimatedSheets:23,counts,notesJa:'原本のIDをキーに付与。絵の品質・対応を確認し、近似する候補は置換・削除可能。既存99点は保持。3×3を22枚、3点を1枚（カテゴリ単位の混在を最小化）。完成衣装は素材見本でなく配色・装飾が分かる具体例、類似画像は作らない。',candidates:rows},null,2)+'\n');
console.log(counts,existingBytes)
