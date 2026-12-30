// Creative combinations. Bases and motifs describe the listed fictional
// designs, and make no claims about historical use.
export const STYLE_DOMAINS={
 japanese:'和装', chinese:'中華衣装', maid:'メイド服', rococo:'ロココ', knight:'騎士',
 clergy:'聖職者風', sci_fi:'SF'
};

const provenance='統合仕様書 §5・けだまの融合設計・Geminiの服飾設計を既存IDで実装';
export const FUSIONS=[
 {id:'japanese-gothic',primaryStyle:'japanese',secondaryStyle:'gothic',direction:'atelier_eastern',world:'japanese',
  bases:['kimono','haori_hakama','modern_kimono_outfit','kimono_apron'],
  bridge:'和装の縁とゴシックのレース',zones:['collar','cuffs','hem'],
  secondary:['decor:lace_trim','decor:lace_panels','part.sleeves.cuff:lace_cuffs','accessory.cb_acc_necklace.type:cb_neck_ribbon_choker'],
  support:['decor:silver_embroidery','decor:braided_trim','part.sleeves.shape:kimono_sleeves','accessory.cb_acc_belt.type:cb_belt_obi'],
  colors:['jet_black','deep_crimson','polished_silver']},
 {id:'military-court',primaryStyle:'military',secondaryStyle:'royal',direction:'atelier_royal',world:'historical_western',
  bases:['royal_uniform','marching_band_uniform','fictional_police_uniform'],
  bridge:'制服の肩まわりと礼装の金糸',zones:['shoulders','chest','collar'],
  secondary:['decor:gold_embroidery','decor:heraldic_panels','part.waist.sash:royal_sash'],
  support:['decor:epaulette_ornaments','decor:aiguillettes','decor:brass_buttons','decor:braided_trim'],
  colors:['deep_navy','deep_crimson','antique_gold']},
 {id:'maid-eastern',primaryStyle:'maid',secondaryStyle:'japanese',direction:'atelier_eastern',world:'japanese',
  bases:['maid_dress','classic_maid_dress','victorian_maid_dress','cafe_maid_outfit','gothic_maid_dress'],
  bridge:'前掛けの布縁と和装の結び・房',zones:['waist','hem','cuffs'],
  secondary:['part.sleeves.shape:kimono_sleeves','decor:tassels','decor:tassel_fringe','accessory.cb_acc_belt.type:cb_belt_obi'],
  support:['decor:ribbon_bow','decor:lace_trim','decor:ruffles','part.waist.sash:ribbon_tie'],
  colors:['warm_ivory','deep_navy','vermilion']},
 {id:'maid-chinese',primaryStyle:'maid',secondaryStyle:'chinese',direction:'atelier_eastern',world:'chinese',
  bases:['maid_dress','classic_maid_dress','victorian_maid_dress','cafe_maid_outfit','gothic_maid_dress'],
  bridge:'前掛けの布縁と中華風の組紐・房',zones:['collar','waist','hem'],
  secondary:['part.closure.type:frog_closures','decor:braided_trim','decor:tassels'],
  support:['decor:ribbon_bow','decor:lace_trim','decor:ruffles','part.waist.sash:ribbon_tie'],
  colors:['warm_ivory','vermilion','antique_gold']},
 {id:'street-rococo',primaryStyle:'street',secondaryStyle:'rococo',direction:'atelier_street',world:'modern',
  bases:['hoodie_and_cargo','cb_hoodie','cb_denim_jacket','cb_bomber_jacket'],
  bridge:'ストリートの縁とロココ風リボン・織柄',zones:['cuffs','hem','chest'],
  secondary:['decor:lace_trim','decor:ribbon_bow','pattern:damask','accessory.cb_acc_tie.type:cb_tie_jabot'],
  support:['decor:braided_trim','decor:layered_bows','part.sleeves.cuff:lace_cuffs','accessory.cb_acc_hair.type:cb_hair_ribbon'],
  colors:['ash_gray','pastel_pink','soft_lavender']},
 {id:'knight-steam',primaryStyle:'knight',secondaryStyle:'steampunk',direction:'atelier_knight',world:'historical_western',
  bases:['cb_breastplate','armored_vest','lamellar_armor_set'],
  bridge:'甲冑の金属と真鍮・機械部品の反復',zones:['chest','shoulders','waist'],
  secondary:['decor:gear_ornaments','pattern:gear_pattern','accessory.cb_acc_eyewear.type:cb_eye_goggles'],
  support:['decor:rivets','decor:brass_buttons','decor:metal_plates','decor:metal_studs'],
  colors:['antique_gold','bronze_metal','warm_brown']},
 {id:'clergy-sf',primaryStyle:'clergy',secondaryStyle:'sci_fi',direction:'atelier_magic',world:'sci_fi',
  bases:['priest_robe','choir_robe','cassock','layered_ritual_robes'],
  bridge:'ローブの縦線とSFの幾何学・銀の反復',zones:['chest','collar','hem'],
  secondary:['pattern:geometric_pattern','material:holographic_fabric','accessory.cb_acc_eyewear.type:cb_eye_visor'],
  support:['decor:silver_embroidery','decor:metal_plates','part.cutout.type:geometric_cutouts','decor:crystal_embroidery'],
  colors:['pure_white','polished_silver','ice_blue']}
].map(r=>({...r,provenance}));
