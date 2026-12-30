import {searchText} from '../dictionary.js?v=1.2.0-rc.1';
import {RULES} from './score.js?v=1.2.0-rc.1';
import {STYLE_DOMAINS} from './fusions.js';
import {COHESION_OPTIONS} from './concept.js?v=1.2.0-rc.1';

export function gachaChoices(styles,worldviews){
 const main=Object.fromEntries([...styles.map(s=>[s.id,s.labelJa]),...Object.entries(STYLE_DOMAINS)]);
 return {world:{auto:'おまかせ',...Object.fromEntries(worldviews.map(w=>[w.id,w.labelJa]))},
  primary:{auto:'おまかせ',...main},secondary:{auto:'おまかせ',none:'なし',...main},cohesion:COHESION_OPTIONS};
}

export function createGachaView({dictionary,escape,icon,imageSrc,styleNames,colors}){
 const bases=[...dictionary.values()].filter(e=>e.field.startsWith('garment.'));
 const styleLabel=id=>styleNames[id]||null;
 function baseResults(query,limit,base){
  const words=searchText(query).split(/\s+/).filter(Boolean);
  const matches=bases.filter(e=>words.every(word=>e.search.includes(word)));
  const cards=matches.slice(0,limit).map(e=>'<button type="button" class="choice gacha-base-choice" data-action="gacha-base" data-key="'+escape(e.field)+'" data-id="'+
   escape(e.id)+'" aria-pressed="'+(base?.id===e.id&&base.fixed)+'">'+
   (e.image?'<img class="choice-image" src="'+escape(imageSrc(e.image))+'" alt="" width="384" height="384" loading="lazy" decoding="async">':'')+
   '<span class="choice-label">'+escape(e.label)+'</span></button>').join('');
  return '<p class="gacha-count" role="status">'+matches.length+'件'+(matches.length>limit?' ／ '+limit+'件表示':'')+'</p>'+
   (cards?'<div class="grid-art gacha-base-grid">'+cards+'</div>':'<p class="empty-panel">条件に合う衣装がありません。</p>')+
   (matches.length>limit?'<button type="button" class="secondary-btn" data-action="gacha-more">さらに表示</button>':'');
 }
 function basePicker(base,query,limit,open){
  return '<section class="gacha-panel" aria-labelledby="gacha-base-title"><h3 id="gacha-base-title">ベース衣装</h3>'+
   '<div class="gacha-base-current"><strong>'+escape(base?.fixed?base.label:'おまかせ')+'</strong>'+
   (base?.fixed?'<span>'+icon('lock','sm')+'固定中</span><button type="button" class="secondary-btn" data-action="gacha-release-base" data-key="'+escape(base.key)+'">おまかせに戻す</button>':
    base?'<button type="button" class="secondary-btn" data-action="gacha-anchor" data-key="'+escape(base.key)+'">現在の衣装を固定</button>':'')+'</div>'+
   '<details id="gacha-base-picker" '+(open?'open':'')+'><summary id="gacha-base-summary">見本帳から選んで固定</summary>'+
   (open?'<label class="searchbox"><input id="gacha-base-search" type="search" autocomplete="off" placeholder="衣装名を日英で検索" aria-label="ベース衣装を検索" value="'+escape(query)+'"></label>'+
    '<div id="gacha-base-results">'+baseResults(query,limit,base)+'</div>':'<div id="gacha-base-results"></div>')+'</details></section>';
 }
 function conceptCard(state,metadata){
  const concept=metadata?.concept,score=metadata?.score;
  const primary=styleLabel(concept?.primary||state.values.style||state.values.direction);
  const secondary=styleLabel(concept?.secondary);
  const swatches=['primary','secondary','accent','metal','gem'].map(role=>colors.get(state.values['palette.'+role])).filter(Boolean)
   .map(c=>'<span class="gacha-swatch"><i style="background:'+escape(c.hex)+'"></i>'+escape(c.labelJa)+'</span>').join('');
  return '<section class="gacha-panel gacha-concept" aria-labelledby="gacha-concept-title"><h3 id="gacha-concept-title">コンセプト</h3>'+
   '<p><strong>'+escape(primary||'おまかせ')+'</strong>'+(secondary?' × '+escape(secondary):'')+'</p>'+
   (score?.fusion?'<p class="gacha-bridge">橋渡し　'+escape(score.fusion.bridge)+'</p>':'')+
   (swatches?'<div class="gacha-swatches" aria-label="主な配色">'+swatches+'</div>':'')+
   (score?.anchored?.length?'<p class="section-note">固定・維持した項目の確認点　'+escape(score.anchored.map(r=>RULES[r]?.reason).filter(Boolean).join('。'))+'</p>':'')+
   (score?.coverage<0.5?'<p class="section-note">相性を判定できる属性が限られています。</p>':'')+'</section>';
 }
 return {basePicker,baseResults,conceptCard};
}
