import {DICTIONARY_CATEGORIES,searchText} from './dictionary.js?v=1.1.0-rc.6';

export const initialDictionaryView=()=>({category:'all',group:'',query:'',excludedOnly:false,limit:24});

export function dictionaryScope(dictionary,category,group=''){
 return [...dictionary.values()].filter(e=>(category==='all'||e.category===category)&&(!group||e.group===group));
}

export function createDictionaryView(dictionary,escape,imageSrc){
 const options=(items,current)=>items.map(([id,label])=>
  '<option value="'+escape(id)+'" '+(id===current?'selected':'')+'>'+escape(label)+'</option>').join('');

 function results(view,exclusions){
  const scope=dictionaryScope(dictionary,view.category,view.group);
  const off=scope.filter(e=>exclusions.has(e.key)).length;
  const query=searchText(view.query).split(/\s+/).filter(Boolean);
  const matches=scope.filter(e=>(!view.excludedOnly||exclusions.has(e.key))&&query.every(word=>e.search.includes(word)));
  const page=matches.slice(0,view.limit);
  const cards=page.map(e=>{
   const enabled=!exclusions.has(e.key);
   const visual=e.image?'<img src="'+escape(imageSrc(e.image))+'" alt="" width="384" height="384" loading="lazy" decoding="async">':
    e.hex?'<span class="dictionary-swatch" style="background:'+escape(e.hex)+'"></span>':'';
   return '<article class="dictionary-card">'+visual+'<div class="dictionary-card-text"><small>'+escape(e.axis?e.group+'・'+e.axis:e.group)+'</small><strong>'+escape(e.label)+'</strong><span lang="en">'+escape(e.english)+'</span></div>'+
    '<button type="button" class="secondary-btn dictionary-toggle" data-action="dictionary-toggle" data-id="'+escape(e.key)+'" aria-label="'+escape(e.label+'の抽選')+'" aria-pressed="'+enabled+'">抽選 '+(enabled?'ON':'OFF')+'</button></article>';
  }).join('');
  return '<p class="dictionary-count" role="status">この範囲の抽選対象 '+(scope.length-off)+'件 ／ 除外 '+off+'件'+
   ' <span>検索結果 '+matches.length+'件'+(matches.length>page.length?'（'+page.length+'件表示）':'')+'</span></p>'+
   (cards?'<div class="dictionary-grid">'+cards+'</div>':'<p class="empty-panel">表示条件に合う項目がありません。</p>')+
   (matches.length>page.length?'<button type="button" class="secondary-btn more-button" data-action="dictionary-more">さらに表示（'+Math.min(24,matches.length-page.length)+'件）</button>':'');
 }
 function screen(view,exclusions){
  const categoryEntries=dictionaryScope(dictionary,view.category);
  const groups=view.category==='all'?[]:[...new Set(categoryEntries.map(e=>e.group))];
  const inGroup=dictionaryScope(dictionary,view.category,view.group);
  const groupOff=inGroup.filter(e=>exclusions.has(e.key)).length;
  return '<div class="work-heading"><div class="heading-text"><h2 id="dictionary-heading" tabindex="-1">抽選辞書</h2>'+
   '<p class="kicker">抽選の対象を選べます。OFFにした項目も、見本帳から手動で選べます。</p></div>'+
   '<button type="button" class="secondary-btn dictionary-back" data-action="dictionary-back">見本帳へ戻る</button></div><div class="gold-line"></div>'+
   '<section class="dictionary-tools" aria-label="抽選辞書の表示と設定">'+
   '<p class="dictionary-total">全体の抽選対象 '+(dictionary.size-exclusions.size)+'件 ／ 除外 '+exclusions.size+'件</p>'+
   '<div class="selector-row"><div class="select-group"><label for="dictionary-category">カテゴリ</label><select id="dictionary-category" data-selector="dictionary-category">'+
   options([['all','すべてのカテゴリ'],...Object.entries(DICTIONARY_CATEGORIES)],view.category)+'</select></div>'+
   (groups.length?'<div class="select-group"><label for="dictionary-group">サブカテゴリ</label><select id="dictionary-group" data-selector="dictionary-group">'+
    options([['','カテゴリ全体'],...groups.map(g=>[g,g])],view.group)+'</select></div>':'')+'</div>'+
   '<label class="searchbox"><input id="dictionary-search" type="search" autocomplete="off" placeholder="日本語・英語で検索" aria-label="抽選辞書を検索" value="'+escape(view.query)+'"></label>'+
   '<label class="dictionary-excluded"><input id="dictionary-excluded" type="checkbox" data-selector="dictionary-excluded" '+(view.excludedOnly?'checked':'')+'> 除外中のみ表示</label>'+
   '<div class="dictionary-bulk">'+
   (view.category!=='all'?'<button type="button" class="secondary-btn" data-action="dictionary-group-on" '+(!groupOff?'disabled':'')+'>範囲を一括ON</button>'+
    '<button type="button" class="secondary-btn" data-action="dictionary-group-off" '+(groupOff===inGroup.length?'disabled':'')+'>範囲を一括OFF</button>'+
    '<button type="button" class="secondary-btn" data-action="dictionary-reset-category" '+(!categoryEntries.some(e=>exclusions.has(e.key))?'disabled':'')+'>カテゴリを初期化</button>':'')+
   '<button type="button" class="secondary-btn" data-action="dictionary-reset-all" '+(!exclusions.size?'disabled':'')+'>全抽選対象を初期化</button>'+
   '</div></section><div id="dictionary-results">'+results(view,exclusions)+'</div>';
 }
 return {results,screen};
}
