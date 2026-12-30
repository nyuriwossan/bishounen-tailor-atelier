import {normalizeGachaSettings} from './gacha/concept.js?v=1.2.0-rc.1';
import {gachaChoices,createGachaView} from './gacha/view.js?v=1.2.0-rc.1';
import {catalog,imageManifest,styleDirections,worldviews,styles,styling,STORAGE_KEY,SLOT_ORDER,SLOT_LABEL,ROLE_LABEL,ROLES,MODES,emptyState,initialState,loadState,valueOf,locked,selectedSlots,garmentOf,directionOf,choices,fieldLabel,labelFor,imageFor,selectField,removeField,toggleLock,setMode,unlockAll,rerollField,rerollAll,rerollCategory,raffleDictionary,RAFFLE_CATEGORIES,RAFFLE_OPTIONS,DEFAULT_RAFFLE,outputPrompts,detailFields,accessoryFields,getGarment,getAccessoryType,contextFields,contextLabels,detailExtras,materialExtras,conditionOptions,specialGroups,specialFields} from './core.js?v=1.2.0-rc.1';
import {installChoiceTouch} from './touch.js?v=1.2.0-rc.1';
import {EXCLUSION_STORAGE_KEY,entryKey,loadExclusions,raffleEnabled,DICTIONARY_CATEGORIES} from './dictionary.js?v=1.2.0-rc.1';
import {createDictionaryView,dictionaryScope,initialDictionaryView} from './dictionary-view.js?v=1.2.0-rc.1';

const app=document.getElementById('app');
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const attr=esc;
const iconPaths={
 ban:'<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
 spool:'<path d="M5 5h12v3H5zm0 11h12v3H5zm2-8v8m8-8v8M7 10h8m-8 2h8m-8 2h8M18 21 23 5M23 5q1-2 1 0M7 19q-3 4-6 0"/>',
 book:'<path d="M12 7v14M3 5c4-2 7-1 9 2 2-3 5-4 9-2v14c-4-2-7-1-9 2-2-3-5-4-9-2Z"/>',
 shirt:'<path d="m8 4-5 3-2 5 4 2 2-3v10h10V11l2 3 4-2-2-5-5-3a4 4 0 0 1-8 0Z"/>',
 scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3M14 10l2 2"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18h1.5a1.9 1.9 0 0 0 1.4-3.2c-1-1-.3-2.8 1.1-2.8h2a3 3 0 0 0 3-3 9 9 0 0 0-9-9Z"/><circle cx="7.2" cy="10" r="1"/><circle cx="11" cy="6.8" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="6.7" cy="15" r="1"/>',
 gem:'<path d="m3 8 4-5h10l4 5-9 13L3 8Zm0 0h18M7 3l5 18 5-18"/>',
 hat:'<path d="M3 17h18M5 17l2-10h10l2 10M6 14h12M2 17v2h20v-2"/>',
 hanger:'<path d="M10 7a2 2 0 1 1 2 2c0 1-1 2-2 3l-7 5a1.5 1.5 0 0 0 .8 2h16.4a1.5 1.5 0 0 0 .8-2l-9-6"/>',
 note:'<path d="M4 19 16 7l3 3L7 22l-4 1 1-4ZM15 8l2-6 4 4-2 4M2 16h5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
 unlock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7-3M12 14v3"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="7.5" cy="7.5" r=".8"/><circle cx="16.5" cy="7.5" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="7.5" cy="16.5" r=".8"/><circle cx="16.5" cy="16.5" r=".8"/>',
 check:'<path d="m5 12 4 4L19 6"/>',undo:'<path d="M9 3 3 9l6 6M3 9h11a6 6 0 1 1 0 12h-4"/>',
 reset:'<path d="M20 6a9 9 0 1 0 1 11M20 3v5h-5"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 question:'<circle cx="12" cy="12" r="9"/><path d="M9.5 8.4A2.7 2.7 0 1 1 12 13v1m0 3h.01"/>',
 arrow:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 file:'<path d="M7 3h7l5 5v13H5V3h2Zm7 0v6h5M8 13h8m-8 4h8"/>',
 spark:'<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>'
};
const icon=(name,cls='')=>'<svg class="icon '+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+(iconPaths[name]||iconPaths.file)+'</svg>';
const NAV=[
 {id:'gacha',label:'衣装ガチャ',icon:'dice'},
 {id:'world',label:'世界観',heading:'世界観・衣装系統',icon:'book'},
 {id:'garment',label:'衣装',heading:'衣装見本帳',icon:'shirt'},
 {id:'detail',label:'ディテール',heading:'仕立てのディテール',icon:'scissors'},
 {id:'palette',label:'配色・素材',heading:'色と生地の見本帳',icon:'palette'},
 {id:'decor',label:'装飾',heading:'装飾見本帳',icon:'gem'},
 {id:'accessory',label:'小物',heading:'小物見本帳',icon:'hat'},
 {id:'styling',label:'着こなし',heading:'着こなし',icon:'spark'},
 {id:'result',label:'仕立て上がり',heading:'仕立て上がり',icon:'hanger'}
];
let state,storageOk=true,history=[];
try{state=loadState(localStorage.getItem(STORAGE_KEY));}catch{storageOk=false;}
const dictionary=raffleDictionary();
const dictionaryView=initialDictionaryView();
const dictionaryUI=createDictionaryView(dictionary,esc,imageSrc);
let exclusions=new Set(),dictionaryReturn=null;
try{exclusions=loadExclusions(localStorage.getItem(EXCLUSION_STORAGE_KEY),dictionary);}catch{}
if(!state){
 const starter=initialState();
 state=Object.entries(starter.values).every(([key,id])=>raffleEnabled(exclusions,key,id))?starter:
  rerollAll(emptyState(),Math.random,{exclusions}).state;
}
const RAFFLE_STORAGE_KEY='bishounenTailor.rafflePreferences';
const GACHA_HASH='#/gacha', GACHA_STORAGE_KEY='bishounenTailor.gacha.v1';
const conceptOptions=gachaChoices(styles,worldviews);
const raffleOptions={...DEFAULT_RAFFLE,...normalizeGachaSettings(null,styles,worldviews)};
const gachaUI=createGachaView({dictionary,escape:esc,icon,imageSrc,
 styleNames:{...conceptOptions.primary,...Object.fromEntries(styleDirections.map(d=>[d.id,d.labelJa]))},
 colors:new Map(catalog.colors.map(c=>[c.id,c]))});
let gachaResult=null,drawHistory=[],pendingProposal=null,lastWorkshop=null;
try{
 const saved=JSON.parse(localStorage.getItem(RAFFLE_STORAGE_KEY));
 Object.assign(raffleOptions,normalizeGachaSettings(saved,styles,worldviews));
 for(const [key,options] of Object.entries(RAFFLE_OPTIONS))if(Object.hasOwn(options,saved?.[key]))raffleOptions[key]=saved[key];
 if(Object.hasOwn(RAFFLE_OPTIONS.boldness,saved?.originality))raffleOptions.boldness=saved.originality;
}catch{}
try{
 const saved=JSON.parse(localStorage.getItem(GACHA_STORAGE_KEY));
 if(saved?.draft===JSON.stringify(state.values))gachaResult=saved.result||null;
 if(Array.isArray(saved?.recent))drawHistory=saved.recent.filter(v=>v&&typeof v==='object'&&!Array.isArray(v)).slice(-5);
}catch{}
const view={baseOpen:false,baseSearch:'',baseLimit:16,raffleSettingsOpen:false,memoDetailsOpen:false,section:window.location?.hash===GACHA_HASH?'gacha':'garment',field:'garment.outer',slot:'outer',acc:'cb_acc_tie',accPickerOpen:false,special:'wings',accTab:'normal',decorNum:'1',paletteTab:'set',search:'',filter:'all',limit:24,output:'detailed',includeContext:true,includeHex:false,boardOpen:false};
let toastTimer=0;
let touchChoice=false;
const currentModeHelp=()=>({auto:'仕立て直すと、固定していない項目をおまかせで提案します。',semi:'選んだ項目は自動で固定。残りは仕立て屋におまかせ。',full:'自由に選び、必要な項目だけ鍵で固定できます。'}[state.mode]);
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));storageOk=true;}catch{storageOk=false;}}
function notice(message,error=false){
 const el=document.getElementById('toast');if(!el)return;
 clearTimeout(toastTimer);el.textContent=message;el.classList.toggle('error',error);el.classList.add('show');
 toastTimer=setTimeout(()=>el.classList.remove('show'),3500);
}
function saveExclusions(){
 try{localStorage.setItem(EXCLUSION_STORAGE_KEY,JSON.stringify([...exclusions]));return true;}catch{return false;}
}
function saveGacha(){
 try{localStorage.setItem(GACHA_STORAGE_KEY,JSON.stringify({draft:JSON.stringify(state.values),result:gachaResult,recent:drawHistory}));}catch{}
}
function commit(next,message='',exclusion=null,draw=null){
 if(exclusion||JSON.stringify(next)!==JSON.stringify(state)){
  history.push({state,exclusion,gachaResult,drawHistory});if(history.length>60)history.shift();
  if(draw?.score&&draw.concept){
   gachaResult={score:draw.score,concept:draw.concept};
   drawHistory=[...drawHistory,next.values].slice(-5);
  }else if(JSON.stringify(next.values)!==JSON.stringify(state.values))gachaResult=null;
  state=next;save();saveGacha();
 }
 render();if(message)notice(message);
}
function apply(result,message=''){
 if(result.proposal){
  pendingProposal={original:state,proposal:result.proposal};
  dialog('<p>'+esc(result.message)+'</p><ul>'+result.lost.map(key=>'<li>'+esc(fieldLabel(key)+'　'+labelFor(state,key))+'</li>').join('')+'</ul>',
   '関連する未固定の指定を解除',
   '<button type="button" class="secondary-btn" data-action="close-dialog">キャンセル</button><button type="button" class="primary-btn" data-action="confirm-related">解除して引き直す</button>');
  return;
 }
 if(!result.ok){notice(result.message,true);return;}
 commit(result.state,result.message||message,null,result);
}
function runDraw(draw,message){
 const start=performance.now();
 const result=draw();
 const generated=performance.now();
 apply(result,message);
 const rendered=performance.now();
 for(const [name,from,to] of [['atelier:draw-engine',start,generated],['atelier:draw-ui',generated,rendered]]){
  performance.clearMeasures(name);performance.measure(name,{start:from,end:to});
 }
}
function currentRaffleOptions(category=null){
 return {...raffleOptions,exclusions,history:drawHistory,concept:category?gachaResult?.concept:null,timeBudgetMs:240};
}
function undo(){
 if(!history.length)return;
 const previous=history.pop();
 state=previous.state;gachaResult=previous.gachaResult;drawHistory=previous.drawHistory;
 let exclusionSaved=true;
 if(previous.exclusion){
  exclusions.delete(previous.exclusion);
  exclusionSaved=saveExclusions();
 }
 save();saveGacha();render();
 notice(exclusionSaved?'ひとつ前の設定に戻しました。':'設定を戻しましたが、抽選対象を端末に保存できませんでした。');
}
function updateExclusions(entries,off,message){
 const changed=new Set();
 for(const {key} of entries){
  if(exclusions.has(key)===off)continue;
  if(off)exclusions.add(key);else exclusions.delete(key);
  changed.add(key);
 }
 // An explicit dictionary edit supersedes the corresponding memo undo.
 for(const record of history)if(changed.has(record.exclusion))record.exclusion=null;
 const saved=saveExclusions();
 render();notice(saved?message:'この画面の抽選対象を更新しましたが、端末に保存できませんでした。');
}
function openDictionary(){
 if(view.section!=='dictionary')dictionaryReturn={section:view.section,field:view.field,boardOpen:view.boardOpen};
 view.section='dictionary';view.boardOpen=false;view.accPickerOpen=false;render();
 window.scrollTo({top:0,behavior:'instant'});
 document.getElementById('dictionary-heading')?.focus?.({preventScroll:true});
}
function closeDictionary(){
 if(!dictionaryReturn){navTo('garment');return;}
 Object.assign(view,dictionaryReturn);
 dictionaryReturn=null;
 render();
 document.querySelector(view.boardOpen?'.board-raffle-settings [data-action="dictionary-open"]':'.header-actions [data-action="dictionary-open"]')?.focus?.({preventScroll:true});
}
function excludeMemo(key,confirmedId=null){
 const id=valueOf(state,key),entry=id&&dictionary.get(entryKey(key,id));
 if(!entry||confirmedId&&confirmedId!==id)return;
 const result=removeField(state,key);
 if(!result.ok){notice(result.message,true);return;}
 const released=state.locks.filter(k=>!result.state.locks.includes(k));
 if(released.length&&!confirmedId){
  dialog('<p>「'+esc(entry.label)+'」を仕立てメモから取り除き、今後の抽選から除外します。</p><p>関連項目を含め、固定を'+released.length+'件解除します。</p>',
   '固定を解除して抽選除外',
   '<button type="button" class="secondary-btn" data-action="close-dialog">キャンセル</button><button type="button" class="primary-btn" data-action="confirm-exclusion" data-key="'+attr(key)+'" data-id="'+attr(id)+'">固定解除して除外</button>');
  return;
 }
 const wasOff=exclusions.has(entry.key);
 exclusions.add(entry.key);
 const saved=saveExclusions();
 commit(result.state,'「'+entry.label+'」を抽選から除外しました。「元に戻す」で取り消せます。'+
  (saved?'':' 抽選設定を端末に保存できませんでした。'),wasOff?null:entry.key);
}
function resetSearch(){view.search='';view.filter='all';view.limit=24;}
function setField(key){view.accPickerOpen=false;view.field=key;resetSearch();render();}
function chosenSlot(){const arr=selectedSlots(state);if(!arr.includes(view.slot))view.slot=arr[0]||'outer';return view.slot;}
function preferredDetail(slot){const list=detailFields(state,slot);return list.find(x=>x.key.includes('.collar.shape'))?.key||list.find(x=>x.key.includes('.sleeves.shape'))?.key||list[0]?.key||null;}
function normalizeView(){
 if(['detail','decor'].includes(view.section)||view.section==='palette'&&view.paletteTab==='garment'){
  chosenSlot();
  if(view.section==='detail'){const f=detailFields(state,view.slot);if(!f.some(x=>x.key===view.field))view.field=preferredDetail(view.slot);}
  if(view.section==='palette'&&view.paletteTab==='garment'&&!['material','pattern','colorRole','subColorRole',...Object.keys(materialExtras)].some(x=>view.field===x+'.'+view.slot))view.field='material.'+view.slot;
  if(view.section==='decor'){
   const base='decor.'+view.slot+'.'+view.decorNum;
   if(!view.field?.startsWith(base)||!choices(state,view.field).length)view.field=base;
  }
 }
 if(view.section==='styling'&&/^(condition|treatment)\./.test(view.field||'')){const slot=chosenSlot();view.field=selectedSlots(state).length?view.field.split('.')[0]+'.'+slot:'styling.1';}
 if(view.section==='accessory'&&view.accTab==='special'){
  const fields=specialFields(state,view.special);if(!fields.some(x=>x.key===view.field))view.field='special.'+view.special+'.type';
 }else if(view.section==='accessory'){
  const fields=accessoryFields(state,view.acc);
  if(!fields.some(x=>x.key===view.field))view.field='accessory.'+view.acc+'.type';
 }
}
function baseSelection(){
 const keys=['full','outer','upper','middle','lower','inner'].map(slot=>'garment.'+slot).filter(k=>valueOf(state,k));
 const key=keys.find(k=>locked(state,k))||keys[0];
 return key?{key,id:valueOf(state,key),label:labelFor(state,key),fixed:locked(state,key)}:null;
}
function setGachaRoute(on){
 if(!window.location)return;
 if(on&&window.location.hash!==GACHA_HASH)window.history.pushState(null,'',GACHA_HASH);
 else if(!on&&window.location.hash===GACHA_HASH)window.history.pushState(null,'',window.location.pathname+window.location.search);
}
function openGacha({remember=true}={}){
 if(remember&&view.section!=='gacha'&&view.section!=='dictionary'&&view.section!=='result')lastWorkshop={section:view.section,field:view.field};
 view.section='gacha';view.boardOpen=false;view.accPickerOpen=false;
 setGachaRoute(true);render();window.scrollTo({top:0,behavior:'instant'});
 document.getElementById('gacha-title')?.focus?.({preventScroll:true});
}
function closeGacha(){
 const previous=lastWorkshop||{section:'garment',field:'garment.outer'};
 navTo(previous.section,previous.field);
}
function selectBase(key,id){
 const result=selectField(state,key,id,{autoLock:false});
 if(!result.ok){notice(result.message,true);return;}
 view.baseOpen=false;
 const picker=document.getElementById('gacha-base-picker');if(picker)picker.open=false;
 commit(locked(result.state,key)?result.state:toggleLock(result.state,key),'ベース衣装を固定しました。');
 if(!touchChoice)document.getElementById('gacha-base-summary')?.focus?.({preventScroll:true});
}
function navTo(section,key=null){
 if(section==='gacha'){openGacha();return;}
 setGachaRoute(false);
 view.section=section;view.boardOpen=false;view.accPickerOpen=false;
 if(key)view.field=key;
 else switch(section){
 case 'world':view.field='direction';break;
 case 'garment':view.field='garment.outer';break;
 case 'detail':view.field=preferredDetail(chosenSlot());break;
 case 'palette':view.paletteTab='set';view.field='palette.primary';break;
 case 'decor':view.decorNum='1';view.field='decor.'+chosenSlot()+'.1';break;
 case 'accessory':view.accTab='normal';view.field='accessory.'+view.acc+'.type';break;
 case 'styling':view.field='styling.1';break;
 }
 resetSearch();render();
 window.scrollTo({top:0,behavior:'instant'});
 const nav=document.querySelector('.navbutton.active');if(nav&&window.innerWidth<=1000)nav.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
}
function navigateKey(key){
 const [t,x,y]=key.split('.');
 if(['direction','worldview','style','preset',...Object.keys(contextFields)].includes(t))navTo('world',key);
 else if(t==='garment')navTo('garment',key);
 else if(t==='palette'){view.paletteTab='set';navTo('palette',key);}
 else if(['material','pattern','colorRole','subColorRole',...Object.keys(materialExtras)].includes(t)){view.paletteTab='garment';view.slot=x;navTo('palette',key);}
 else if(['part','length','fit',...Object.keys(detailExtras)].includes(t)){view.slot=x;navTo('detail',key);}
 else if(t==='decor'){view.slot=x;view.decorNum=y;navTo('decor',key);}
 else if(t==='accessory'){view.accTab='normal';view.acc=x;navTo('accessory',key);}
 else if(t==='special'){view.accTab='special';view.special=x;navTo('accessory',key);}
 else if(t==='styling')navTo('styling',key);
 else if(t in conditionOptions){view.slot=x;navTo('styling',key);}
}
function imageSrc(path){return window.__ATELIER_EMBEDDED_ASSETS?.[path]||'./'+path;}
const byId=(list,id)=>list.find(x=>x.id===id);
const getColor=id=>byId(catalog.colors,id);
const colorHex=id=>getColor(id)?.hex||'#e1d5be';
function labelWithRole(key){
 const name=labelFor(state,key);
 const [t,,,z]=key.split('.');
 if(['colorRole','subColorRole'].includes(t)||t==='decor'&&z==='color'||t==='accessory'&&/\.(color|color2)$/.test(key)){
  const role=valueOf(state,key),c=getColor(valueOf(state,'palette.'+role));if(c)return name+'（'+c.labelJa+'）';
 }
 return name;
}
function renderHeader(){
 return '<header class="topbar"><div class="brand"><div class="brand-mark">'+icon('spool')+'</div><div><h1>美青年衣装仕立て工房</h1><div class="subbrand">Bishounen Tailor Atelier</div></div></div><div class="modes" role="group" aria-label="オーダー方式">'+Object.entries(MODES).map(([id,label])=>'<button type="button" class="mode '+(state.mode===id?'active':'')+'" aria-pressed="'+(state.mode===id)+'" data-action="mode" data-id="'+id+'">'+esc(label)+'</button>').join('')+'</div><div class="header-actions"><button type="button" class="icon-button dictionary-button" data-action="dictionary-open" aria-label="抽選辞書" title="抽選辞書">'+icon('book')+'</button><button type="button" class="icon-button reset-button" data-action="reset" aria-label="設計内容をリセット" title="新しい伝票（リセット）">'+icon('reset')+'<span class="reset-label">リセット</span></button><button type="button" class="icon-button help-button" data-action="help" aria-label="操作ガイド" title="操作ガイド">'+icon('question')+'</button></div></header>';
}
function renderNav(){
 return '<nav class="sidebar" aria-label="仕立て工程">'+NAV.map(n=>'<button type="button" class="navbutton '+(view.section===n.id?'active':'')+'" aria-current="'+(view.section===n.id?'page':'false')+'" data-action="nav" data-id="'+n.id+'">'+icon(n.icon)+'<span>'+n.label+'</span></button>').join('')+'<div class="side-bottom"><button data-action="reset">'+icon('file','sm')+'新しい伝票</button><button data-action="locks">'+icon('lock','sm')+'固定項目一覧</button><div class="saved">'+(storageOk?'この端末に自動保存':'端末保存が無効です')+'</div></div></nav>';
}
function renderHeading(){
 const n=NAV.find(x=>x.id===view.section);
 return '<div class="work-heading"><div class="heading-text"><h2>'+esc(n.heading)+'</h2><p class="kicker">'+esc(currentModeHelp())+'</p></div><div class="work-actions"><button class="icon-button" data-action="undo" '+(!history.length?'disabled':'')+' aria-label="元に戻す" title="元に戻す">'+icon('undo')+'</button><button class="primary-btn" data-action="reroll-all" title="固定していない項目を仕立て直す">'+icon('dice')+'仕立て直す</button></div></div><div class="gold-line"></div>';
}
function chip(key,label,{active=view.field===key,chosen=Boolean(valueOf(state,key)),action='field',id=key}={}){
 return '<button type="button" data-action="'+action+'" data-id="'+attr(id)+'" class="'+(active?'active':'')+'" aria-pressed="'+active+'">'+(chosen?'<span class="mini-dot"></span>':'')+esc(label)+'</button>';
}
function slotSelector(){
 const arr=selectedSlots(state);
 if(!arr.length)return '';
 return '<div class="select-group"><label for="target-garment">編集する衣装</label><select id="target-garment" data-selector="slot">'+arr.map(slot=>'<option value="'+slot+'" '+(view.slot===slot?'selected':'')+'>'+esc(SLOT_LABEL[slot]+'：'+garmentOf(state,slot).labelJa)+'</option>').join('')+'</select></div>';
}
function fieldSelector(fields,id='field-selector'){
 return '<div class="select-group"><label for="'+id+'">選択項目</label><select id="'+id+'" data-selector="field">'+fields.map(f=>'<option value="'+attr(f.key)+'" '+(view.field===f.key?'selected':'')+'>'+esc(f.label+(valueOf(state,f.key)?' ✓':''))+'</option>').join('')+'</select></div>';
}
function renderAccessoryCategory(){
 const current=getAccessoryType(view.acc),selected=d=>Boolean(valueOf(state,'accessory.'+d.id+'.type'));
 return '<div class="select-group accessory-picker"><label id="accessory-category-label" for="accessory-category">小物の種類</label><button type="button" id="accessory-category" class="accessory-picker-trigger" data-action="acc-picker" aria-labelledby="accessory-category-label accessory-category-value" aria-expanded="'+view.accPickerOpen+'" aria-controls="accessory-category-options"><span id="accessory-category-value">'+esc(current?.labelJa||'選択')+(current&&selected(current)?' ✓':'')+'</span><svg class="icon sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div id="accessory-category-options" class="accessory-picker-menu" role="group" aria-label="小物の種類の候補" '+(view.accPickerOpen?'':'hidden')+'>'+catalog.accessoryTypes.map(d=>'<button type="button" data-action="acc-category" data-id="'+attr(d.id)+'" aria-pressed="'+(d.id===view.acc)+'"><span>'+esc(d.labelJa+(selected(d)?' ✓':''))+'</span>'+(d.id===view.acc?icon('check','sm'):'')+'</button>').join('')+'</div></div>';
}
function closeAccessoryPicker(){
 if(!view.accPickerOpen)return;
 view.accPickerOpen=false;
 const menu=document.getElementById('accessory-category-options'),trigger=document.getElementById('accessory-category');
 if(menu)menu.hidden=true;
 trigger?.setAttribute?.('aria-expanded','false');
}
function fieldControls(){
 switch(view.section){
 case 'world':return '<div class="subnav">'+['direction','worldview','style','preset',...Object.keys(contextFields)].map(k=>chip(k,fieldLabel(k))).join('')+'</div><p class="section-note">衣装系統は仕立て屋のおすすめ。完成見本を採用すると未固定の設定を入れ替えます。</p>';
 case 'garment':return '<div class="subnav">'+SLOT_ORDER.map(s=>chip('garment.'+s,SLOT_LABEL[s])).join('')+'</div><p class="section-note">全身・セット衣装と単品は重複しないように構成します。画像は衣装の参考見本です。</p>';
 case 'detail':return selectedSlots(state).length?'<div class="selector-row">'+slotSelector()+fieldSelector(detailFields(state,view.slot))+'</div><p class="section-note">選択した衣装に付けられる形状・長さ・部位を表示しています。</p>':'';
 case 'palette':{
  const tabs='<div class="subnav">'+chip('set','セット共通配色',{active:view.paletteTab==='set',chosen:false,action:'palette-tab'})+chip('garment','衣装ごとの素材・色',{active:view.paletteTab==='garment',chosen:false,action:'palette-tab'})+'</div>';
  if(view.paletteTab==='set')return tabs+'<div class="subnav">'+ROLES.map(r=>chip('palette.'+r,ROLE_LABEL[r])).join('')+'</div><p class="section-note">色を選ぶと、連動させた衣装や小物のプロンプトに反映されます。見本画像の色自体は変わりません。</p>';
  return tabs+(selectedSlots(state).length?'<div class="selector-row">'+slotSelector()+'</div><div class="subnav">'+['material','pattern','colorRole','subColorRole',...Object.keys(materialExtras)].map(t=>chip(t+'.'+view.slot,fieldLabel(t+'.'+view.slot))).join('')+'</div><p class="section-note">衣装単位で素材・柄を設定し、共通配色から主色・副色を割り当てます。</p>':'');
 }
 case 'decor':{
  if(!selectedSlots(state).length)return '';
  const prefix='decor.'+view.slot+'.'+view.decorNum;
  const fields=[{key:prefix,label:'装飾の種類'},...['location','arrangement','quantity','size','color','material'].map(k=>({key:prefix+'.'+k,label:fieldLabel(prefix+'.'+k)}))].filter(f=>choices(state,f.key).length);
  return '<div class="selector-row">'+slotSelector()+'</div><div class="subnav">'+['1','2'].map(n=>chip('decor.'+view.slot+'.'+n,'装飾 '+n,{active:view.decorNum===n,action:'decor-num',id:n})).join('')+'</div><div class="selector-row">'+fieldSelector(fields)+'</div><p class="section-note">衣装ごとに2種類まで装飾を指定できます。種類を選ぶと位置・色などの設定が開きます。</p>';
 }
 case 'accessory':{
  const tabs='<div class="subnav">'+chip('normal','服飾小物',{active:view.accTab==='normal',chosen:false,action:'acc-tab'})+chip('special','特殊パーツ',{active:view.accTab==='special',chosen:false,action:'acc-tab'})+'</div>';
  if(view.accTab==='special')return tabs+'<div class="selector-row"><div class="select-group"><label for="special-category">特殊パーツの種類</label><select id="special-category" data-selector="special">'+specialGroups.map(d=>'<option value="'+attr(d.id)+'" '+(d.id===view.special?'selected':'')+'>'+esc(d.labelJa+(valueOf(state,'special.'+d.id+'.type')?' ✓':''))+'</option>').join('')+'</select></div>'+fieldSelector(specialFields(state,view.special))+'</div><p class="section-note">衣装の補助的な幻想・物語装飾です。種類を選ぶと対応する細部を指定できます。</p>';
  return tabs+'<div class="selector-row">'+renderAccessoryCategory()+fieldSelector(accessoryFields(state,view.acc))+'</div><p class="section-note">種類を選ぶと細部・素材・色なども設定できます。不要な小物は「指定なし」を選択。</p>';
 }
 case 'styling':{
  const g=selectedSlots(state);if(!g.includes(view.slot))view.slot=g[0]||'outer';
  return '<div class="subnav">'+['1','2'].map(x=>chip('styling.'+x,'着こなし '+x)).join('')+(g.length?['condition','treatment'].map(t=>chip(t+'.'+view.slot,fieldLabel(t+'.'+view.slot))).join(''):'')+'</div>'+(view.field?.startsWith('condition.')||view.field?.startsWith('treatment.')?'<div class="selector-row">'+slotSelector()+'</div>':'')+'<p class="section-note">着こなし、衣装ごとの状態・加工を選べます。状態と加工はそれぞれ1種類です。</p>';
 }
 default:return '';
 }
}
function currentFieldTitle(){const k=view.field;if(!k)return '';if(k.startsWith('garment.'))return SLOT_LABEL[k.split('.')[1]];return fieldLabel(k);}
function hasColorCard(key,o){
 if(key.startsWith('palette.'))return getColor(o.id)?.hex;
 if(['colorRole','subColorRole'].includes(key.split('.')[0])||/^(decor\..+\.color|accessory\..+\.color2?)$/.test(key))return colorHex(valueOf(state,'palette.'+o.id));
 return null;
}
function chooseCard(o,key,type){
 const selected=valueOf(state,key)===o.id;
 const marker=selected?'<span class="checkmark">'+icon('check')+'</span>':'';
 const bindings=' type="button" data-action="choose" data-key="'+attr(key)+'" data-id="'+attr(o.id)+'" aria-pressed="'+selected+'" aria-label="'+attr(o.labelJa)+'"';
 if(key==='preset'&&type==='plain')return '<button class="choice choice-plain preset-choice"'+bindings+'>'+esc(o.labelJa)+'<small>'+esc((o.complete?'完成衣装':'主衣装例')+' · '+(o.summaryJa||'')+(o.omitted?.length?'（一部設定を簡略化）':''))+'</small></button>';
 if(type==='art'){const path=imageFor(key,o.id),note=key==='preset'&&o.omitted?.length?'<small class="preset-art-note">一部設定を簡略化</small>':'';return '<button class="choice"'+bindings+'>'+marker+'<img class="choice-image" src="'+attr(imageSrc(path))+'" alt="" loading="lazy" decoding="async" width="384" height="384"><span class="choice-label">'+esc(o.labelJa)+'</span>'+note+'</button>';}
 if(type==='color'){const hex=hasColorCard(key,o);return '<button class="choice color-choice"'+bindings+'>'+marker+'<span class="color-swatch" style="background:'+attr(hex)+'"></span><span class="choice-label">'+esc(o.labelJa)+'</span>'+(key.startsWith('palette.')?'<small>'+esc(hex)+'</small>':'')+'</button>';}
 return '<button class="choice choice-plain"'+bindings+'>'+marker+esc(o.labelJa)+'</button>';
}
function choiceWithRaffle(o,key,type){
 const id=entryKey(key,o.id),entry=dictionary.get(id);
 const card=chooseCard(o,key,type);
 if(!entry)return card;
 const enabled=!exclusions.has(id);
 return '<div class="choice-with-raffle">'+card+
  '<button type="button" class="choice-raffle-toggle" data-action="dictionary-toggle" data-id="'+attr(id)+'" aria-label="'+attr(o.labelJa+'の抽選')+'" aria-pressed="'+enabled+'">抽選 '+(enabled?'ON':'OFF')+'</button></div>';
}
function choiceList(){
 const key=view.field,all=choices(state,key);
 const q=view.search.trim().toLocaleLowerCase(),find=o=>[o.labelJa,o.id,o.en,o.promptEn,o.shortPrompt,o.groupJa,o.summaryJa,...(o.searchAliases||[])].filter(Boolean).join(' ').toLocaleLowerCase().includes(q);
 const selectable=all.filter(o=>!q||find(o));
 const filtered=view.filter==='art'?selectable.filter(o=>imageFor(key,o.id)):selectable;
 const dir=directionOf(state),isGarment=key?.startsWith('garment.');
 const weight=o=>((valueOf(state,key)===o.id)?-100:0)+(imageFor(key,o.id)?-20:0)+(isGarment&&dir?.preferGarmentIds.includes(o.id)?-5:0);
 const sorted=filtered.slice().sort((a,b)=>weight(a)-weight(b));
 const page=sorted.slice(0,view.limit);
 const arts=page.filter(o=>imageFor(key,o.id)),colors=page.filter(o=>!imageFor(key,o.id)&&hasColorCard(key,o)),plain=page.filter(o=>!imageFor(key,o.id)&&!hasColorCard(key,o));
 let content='<div class="results-meta"><span>'+filtered.length+' 件'+(view.filter==='art'?'（絵付き）':'')+(filtered.length>view.limit?' ／ '+page.length+'件表示':'')+'</span>'+(key==='preset'?'':'<button data-action="choose" data-key="'+attr(key)+'" data-id="" aria-label="この項目を指定なしにする">'+(valueOf(state,key)?'指定なしにする':'指定なし')+'</button>')+'</div>';
 if(!page.length)return content+'<div class="empty-panel">'+icon('search','lg')+'<span>条件に合う見本がありません。</span>'+(view.search||view.filter!=='all'?'<button class="secondary-btn" data-action="clear-search">絞り込みを解除</button>':'')+'</div>';
 if(arts.length)content+='<div class="grid-art">'+arts.map(o=>choiceWithRaffle(o,key,'art')).join('')+'</div>';
 if(colors.length)content+='<div class="grid-color">'+colors.map(o=>choiceWithRaffle(o,key,'color')).join('')+'</div>';
 if(plain.length)content+=(arts.length?'<div class="choice-more-label">その他の辞書候補</div>':'')+'<div class="grid-text">'+plain.map(o=>choiceWithRaffle(o,key,'plain')).join('')+'</div>';
 if(filtered.length>view.limit)content+='<button class="secondary-btn more-button" data-action="more">さらに表示（'+Math.min(24,filtered.length-view.limit)+'件）</button>';
 return content;
}
function renderField(){
 const key=view.field;if(!key||!choices(state,key).length&&['detail','decor','palette'].includes(view.section)&&!selectedSlots(state).length)
  return '<div class="empty-panel">'+icon('shirt','lg')+'<span>まず衣装を1着選んでください。</span><button class="secondary-btn" data-action="nav" data-id="garment">衣装見本帳へ</button></div>';
 const isLocked=locked(state,key),current=key==='preset'?'衣装見本を選んで採用':labelWithRole(key),hasImages=choices(state,key).some(o=>imageFor(key,o.id));
 return '<div class="field-head"><div class="field-info"><h3 class="field-title">'+esc(currentFieldTitle())+'</h3><div class="field-current">選択中：<strong>'+esc(current)+'</strong></div></div><div class="actions">'+(key==='preset'?'':'<button type="button" class="icon-button lock-btn '+(isLocked?'active':'')+'" data-action="lock" data-key="'+attr(key)+'" aria-label="'+(isLocked?'固定を解除':'この項目を固定')+'" aria-pressed="'+isLocked+'" title="'+(isLocked?'固定を解除':'この項目を固定')+'">'+icon(isLocked?'lock':'unlock')+(isLocked?'固定中':'固定')+'</button>')+'<button class="icon-button roll-btn" data-action="reroll-field" data-key="'+attr(key)+'" '+(isLocked?'disabled':'')+' aria-label="この項目を引き直す" title="この項目を引き直す">'+icon('dice')+'引き直し</button></div></div>'+
 '<div class="filters"><label class="searchbox">'+icon('search')+'<input id="search-choices" type="search" autocomplete="off" aria-label="見本を検索" placeholder="名前で検索" value="'+attr(view.search)+'"></label>'+(hasImages?'<div class="filter-toggle" role="group" aria-label="見本の表示">'+['all','art'].map(v=>'<button data-action="filter" data-id="'+v+'" class="'+(view.filter===v?'active':'')+'" aria-pressed="'+(view.filter===v)+'">'+(v==='all'?'すべて':'絵付き')+'</button>').join('')+'</div>':'')+'</div><div id="choice-list">'+choiceList()+'</div>';
}
function boardLock(key){
 const fixed=locked(state,key),label=fieldLabel(key)+'：'+labelFor(state,key),action=fixed?'の固定を解除':'を固定';
 return '<button type="button" class="board-lock-toggle '+(fixed?'active':'')+'" data-action="board-lock" data-key="'+attr(key)+'" aria-pressed="'+fixed+'" aria-label="'+attr(label+action)+'" title="'+attr(label+action)+'">'+icon(fixed?'lock':'unlock','sm')+'</button>';
}
function boardToolbar(){
 return '<div class="board-toolbar" role="group" aria-label="仕立てメモの抽選操作"><button type="button" class="primary-btn board-reroll" data-action="board-reroll" title="固定していない項目を仕立て直す">'+icon('dice','sm')+'仕立て直す</button><button type="button" class="secondary-btn board-undo" data-action="board-undo" '+(!history.length?'disabled':'')+' title="元に戻す">'+icon('undo','sm')+'元に戻す</button></div>';
}
const raffleLabels={density:'装飾密度',boldness:'独創性',palette:'配色方針',cohesion:'統一感',world:'世界観',primary:'主様式',secondary:'副様式'};
const configuration={world:conceptOptions.world,primary:conceptOptions.primary,secondary:conceptOptions.secondary,
 cohesion:conceptOptions.cohesion,...RAFFLE_OPTIONS};
const dictionaryLink=()=>'<button type="button" class="secondary-btn board-dictionary" data-action="dictionary-open">'+icon('book','sm')+'抽選辞書'+(exclusions.size?'（除外 '+exclusions.size+'件）':'')+'</button>';
const settingsSummary=()=>['cohesion','boldness','density','palette',...['world','primary','secondary'].filter(k=>raffleOptions[k]!=='auto')]
 .map(k=>configuration[k][raffleOptions[k]]).join(' ・ ');
function raffleConfiguration(gacha=false){
 const controls=Object.entries(configuration).map(([key,options])=>
  '<label for="raffle-'+key+'">'+raffleLabels[key]+'<select id="raffle-'+key+'" data-selector="raffle-'+key+'">'+
  Object.entries(options).map(([id,label])=>'<option value="'+attr(id)+'" '+(raffleOptions[key]===id?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>').join('');
 return '<details id="raffle-settings" class="board-raffle-settings" '+(view.raffleSettingsOpen?'open':'')+'><summary id="raffle-summary">抽選設定'+
  (gacha?'<small id="gacha-settings-summary">'+esc(settingsSummary())+'</small>':'')+'</summary><div class="board-raffle-options">'+controls+'</div>'+dictionaryLink()+'</details>';
}
function boardRaffle(gacha=false){
 const buttons=Object.entries(RAFFLE_CATEGORIES).map(([id,label])=>
  '<button type="button" class="secondary-btn" data-action="reroll-category" data-id="'+id+'" aria-label="'+label+'を引き直す">'+label+'</button>').join('');
 return '<section class="board-raffle" aria-labelledby="raffle-category-title"><h3 id="raffle-category-title">カテゴリ別に引き直す</h3><div class="board-raffle-grid">'+buttons+'</div>'+
  (gacha?'':raffleConfiguration())+'</section>';
}
function renderGacha(){
 return '<div class="work-heading gacha-heading"><div><button type="button" class="secondary-btn" data-action="gacha-back">工房へ戻る</button><h2 id="gacha-title" tabindex="-1">衣装ガチャ</h2></div>'+dictionaryLink()+'</div><div class="gold-line"></div>'+
  gachaUI.basePicker(baseSelection(),view.baseSearch,view.baseLimit,view.baseOpen)+
  '<section class="gacha-panel gacha-settings">'+raffleConfiguration(true)+'</section>'+
  gachaUI.conceptCard(state,gachaResult)+renderBoard(true)+
  '<div class="gacha-dock" role="group" aria-label="衣装ガチャの操作"><button type="button" class="primary-btn" data-action="reroll-all">'+icon('dice')+'仕立て直す</button>'+
  '<button type="button" class="secondary-btn" data-action="undo" '+(!history.length?'disabled':'')+'>'+icon('undo','sm')+'元に戻す</button>'+
  '<button type="button" class="secondary-btn" data-action="nav" data-id="result">プロンプト出力</button></div>';
}
function boardRemove(key){
 if(!valueOf(state,key))return '';
 const label=fieldLabel(key)+'：'+labelFor(state,key);
 return '<button type="button" class="board-remove" data-action="board-remove" data-key="'+attr(key)+'" aria-label="'+attr(label+'を削除')+'" title="'+attr(label+'を削除')+'">'+icon('close','sm')+'</button>';
}
function boardExclude(key){
 const id=valueOf(state,key),entry=id&&dictionary.get(entryKey(key,id));
 if(!entry)return '';
 return '<button type="button" class="board-exclude '+(exclusions.has(entry.key)?'active':'')+'" data-action="board-exclude" data-key="'+attr(key)+'" aria-label="'+attr(entry.label+'を抽選から除外')+'" title="抽選除外">'+icon('ban','sm')+'</button>';
}
function boardTile(key){
 const id=valueOf(state,key),img=imageFor(key,id),label=labelFor(state,key);
 return '<div class="board-item '+(img?'':'board-item-text')+'"><button type="button" class="board-tile" data-action="goto-key" data-key="'+attr(key)+'" title="'+attr(label)+'を編集">'+(img?'<img src="'+attr(imageSrc(img))+'" alt="" width="384" height="384" loading="lazy" decoding="async">':'')+'<span class="tile-label">'+esc(label)+'</span></button>'+boardLock(key)+boardExclude(key)+boardRemove(key)+'</div>';
}
function boardStyleRow(key,label){
 return '<div class="board-style-row"><button type="button" class="board-style-edit" data-action="goto-key" data-key="'+attr(key)+'" title="'+attr(fieldLabel(key)+'を編集')+'">'+esc(label)+'</button>'+boardLock(key)+boardExclude(key)+boardRemove(key)+'</div>';
}
function renderBoard(gacha=false){
 const d=directionOf(state),dirImg=d&&imageFor('direction',d.id),garments=selectedSlots(state),acc=catalog.accessoryTypes.filter(a=>valueOf(state,'accessory.'+a.id+'.type')),decos=garments.flatMap(s=>['1','2'].map(i=>'decor.'+s+'.'+i).filter(k=>valueOf(state,k)));
 const extras=Object.keys(state.values);
 const details=extras.filter(k=>/^(fit|length|part)\./.test(k)||Object.hasOwn(detailExtras,k.split('.')[0]));
 const materials=extras.filter(k=>/^(material|pattern)\./.test(k)||Object.hasOwn(materialExtras,k.split('.')[0]));
 const wear=extras.filter(k=>/^(styling|condition|treatment)\./.test(k));
 const extraKeys=extras.filter(k=>Object.hasOwn(contextFields,k)||k.startsWith('special.'));
 const secondaryKeys=extras.filter(k=>/^(colorRole|subColorRole)\.|^decor\.\w+\.[12]\.|^accessory\.\w+\.(?!type$)/.test(k));
 const styleId=valueOf(state,'style');
 const memoGroup=(label,keys)=>keys.length?'<div class="board-title">'+label+'</div><div class="board-grid board-small">'+keys.map(k=>boardTile(k)).join('')+'</div>':'';
 const style=d?.labelJa||'衣装系統：未指定',w=byId(worldviews,valueOf(state,'worldview'))?.labelJa;
 const boardStart='<aside id="fitting-board" class="board '+(view.boardOpen?'open':'')+'" aria-label="仕立てメモ"><div class="board-header"><h2>仕立てメモ</h2>'+icon('note','lg')+'<button class="icon-button board-mobile-close" data-action="close-board" aria-label="仕立てメモを閉じる">'+icon('close')+'</button></div>'+boardToolbar();
 return (gacha?'<section class="gacha-panel gacha-result" aria-label="仕立て結果"><h3>仕立て結果</h3>':boardStart)+'<div class="board-body">'+boardRaffle(gacha)+
 '<div class="board-style">'+(dirImg?'<img src="'+attr(imageSrc(dirImg))+'" alt="" width="384" height="384" loading="lazy" decoding="async">':'')+'<div class="board-style-labels">'+boardStyleRow('direction',style)+(w||locked(state,'worldview')?boardStyleRow('worldview',w||'世界観：未指定'):'')+(styleId||locked(state,'style')?boardStyleRow('style',labelFor(state,'style')):'')+'</div></div>'+
 '<div class="board-title"><span>衣装 '+garments.length+'点</span><button data-action="nav" data-id="garment">編集</button></div>'+(garments.length?'<div class="board-grid">'+garments.map(slot=>boardTile('garment.'+slot)).join('')+'</div>':'<div class="board-empty">衣装はまだ選ばれていません。</div>')+
 '<div class="board-title"><span>配色</span><button data-action="nav" data-id="palette">編集</button></div><div class="board-pal">'+ROLES.map(role=>{const id=valueOf(state,'palette.'+role),c=getColor(id);return '<div class="board-color-item"><button type="button" class="board-color" data-action="goto-key" data-key="palette.'+role+'" title="'+attr(ROLE_LABEL[role]+'：'+(c?.labelJa||'未指定'))+'"><span style="background:'+attr(c?.hex||'#e4d8c2')+'"></span>'+esc(ROLE_LABEL[role])+'</button>'+boardLock('palette.'+role)+boardExclude('palette.'+role)+boardRemove('palette.'+role)+'</div>';}).join('')+'</div>'+
 '<div class="board-title"><span>装飾 '+decos.length+'点</span><button data-action="nav" data-id="decor">編集</button></div>'+(decos.length?'<div class="board-grid board-small">'+decos.map(k=>boardTile(k)).join('')+'</div>':'<div class="board-empty">未指定</div>')+
 '<div class="board-title"><span>小物 '+acc.length+'点</span><button data-action="nav" data-id="accessory">編集</button></div>'+(acc.length?'<div class="board-grid board-small">'+acc.map(d=>boardTile('accessory.'+d.id+'.type')).join('')+'</div>':'<div class="board-empty">未指定</div>')+
 memoGroup('ディテール',details)+memoGroup('素材・柄',materials)+memoGroup('着こなし',wear)+memoGroup('追加の仕立て指定',extraKeys)+(secondaryKeys.length?'<details id="memo-details" class="board-raffle-settings" '+(view.memoDetailsOpen?'open':'')+'><summary>装飾・小物・色の細部</summary><div class="board-grid board-small">'+secondaryKeys.map(k=>boardTile(k)).join('')+'</div></details>':'')+
 '</div><div class="board-end"><div class="board-locks"><button data-action="locks">'+icon('lock','sm')+'固定 '+state.locks.length+'件</button><button data-action="unlock-all" '+(!state.locks.length?'disabled':'')+'>全解除</button></div><button class="primary-btn" data-action="nav" data-id="result">プロンプト出力'+icon('arrow')+'</button></div>'+(gacha?'</section>':'</aside>');
}
function renderResult(){
 const prompts=outputPrompts(state,{includeContext:view.includeContext,includeHex:view.includeHex}),p=prompts[view.output]||'';
 const tabs=[['detailed','英文・詳細版'],['short','英語タグ・短縮版'],['ja','日本語設定']];
 return '<div class="subnav">'+tabs.map(([id,label])=>chip(id,label,{active:view.output===id,chosen:false,action:'output-tab'})).join('')+'</div>'+
 '<div class="result-box"><div class="result-options"><label><input type="checkbox" data-selector="includeContext" '+(view.includeContext?'checked':'')+'>世界観・様式を含める</label><label><input type="checkbox" data-selector="includeHex" '+(view.includeHex?'checked':'')+'>色のHEXを含める</label></div><textarea id="prompt-text" readonly aria-label="生成した衣装プロンプト" placeholder="衣装や小物を選ぶと、ここにプロンプトが表示されます。">'+esc(p)+'</textarea><div class="result-actions"><button class="secondary-btn" data-action="download" '+(!p?'disabled':'')+'>'+icon('download','sm')+'テキスト保存</button><button class="primary-btn" data-action="copy" '+(!p?'disabled':'')+'>'+icon('copy')+'コピーする</button></div></div>'+
 (prompts.warnings.length?'<div class="warnings"><h3>仕立ての確認事項</h3><ul>'+prompts.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>':'')+'<p class="result-tips">衣装や着こなしだけを出力します。人物の顔・髪型・体格などは、お使いのキャラクター設定と組み合わせてください。</p>';
}
function render(){
 normalizeView();
 const active=document.activeElement;
 const focused=!touchChoice&&active?.dataset&&active.dataset.action&&app.contains?.(active)?{action:active.dataset.action,id:active.dataset.id,key:active.dataset.key,cls:active.className}:null;
 const selectorFocus=!touchChoice&&active?.id&&app.contains?.(active)?active.id:null;
 const settings=document.getElementById('raffle-settings');
 if(settings)view.raffleSettingsOpen=settings.open;
 const picker=document.getElementById('gacha-base-picker');if(picker)view.baseOpen=picker.open;
 const memoDetails=document.getElementById('memo-details');
 if(memoDetails)view.memoDetailsOpen=memoDetails.open;
 const oldScroll=document.querySelector('.board-body')?.scrollTop||0;
 const navScroll=document.querySelector('.sidebar')?.scrollLeft||0;
 const gacha=view.section==='gacha';
 const content=gacha?renderGacha():view.section==='dictionary'?dictionaryUI.screen(dictionaryView,exclusions):
  renderHeading()+(view.section==='result'?renderResult():fieldControls()+renderField());
 const mobileBar='<div class="mobile-bar"><button class="secondary-btn" data-action="open-board" aria-controls="fitting-board" aria-expanded="'+view.boardOpen+'">'+icon('note')+'仕立てメモ</button><button class="secondary-btn" data-action="nav" data-id="gacha">'+icon('dice','sm')+'衣装ガチャ</button><button class="primary-btn" data-action="nav" data-id="result">プロンプト出力'+icon('arrow','sm')+'</button></div>';
 app.innerHTML='<a class="skip" href="#work" data-action="skip-work">見本帳に移動</a>'+renderHeader()+'<div class="shell '+(gacha?'gacha-shell':view.section==='dictionary'?'dictionary-shell':'')+'">'+renderNav()+'<main id="work" class="work" tabindex="-1">'+content+'</main>'+
  (gacha?'':renderBoard())+'</div>'+(gacha?'':'<div class="mobile-overlay '+(view.boardOpen?'open':'')+'" data-action="close-board"></div>'+mobileBar)+
  '<div id="toast" class="toast" role="status" aria-live="polite"></div><dialog id="dialog" aria-labelledby="dialog-title"></dialog>';
 const board=document.querySelector('.board-body');if(board)board.scrollTop=oldScroll;
 const nav=document.querySelector('.sidebar');if(nav)nav.scrollLeft=navScroll;
 // Keep the horizontal mobile navigation clear of the dynamic header height.
 const header=document.querySelector('.topbar');if(nav&&header&&window.innerWidth<=1000)nav.style.top=header.getBoundingClientRect().height+'px';
 // A complete rendering pass must not send keyboard users back to the page start.
 if(selectorFocus){document.getElementById(selectorFocus)?.focus?.({preventScroll:true});}
 else if(focused&&document.querySelectorAll){
  const candidates=[...document.querySelectorAll('[data-action]')].filter(e=>e.dataset.action===focused.action&&e.dataset.id===focused.id&&e.dataset.key===focused.key&&!e.disabled);
  const target=candidates.find(e=>e.className===focused.cls)||candidates[0]||(['board-remove','board-exclude','confirm-exclusion'].includes(focused.action)?document.querySelector('.board-remove')||document.querySelector('.board-reroll'):focused.action==='board-undo'?document.querySelector('.board-reroll'):null);
  target?.focus?.({preventScroll:true});
 }
}
function dialog(content,title,footer=''){
 const d=document.getElementById('dialog');
 d.innerHTML='<div class="dialog-header"><h3 id="dialog-title">'+esc(title)+'</h3><button class="icon-button" data-action="close-dialog" aria-label="閉じる">'+icon('close')+'</button></div><div class="dialog-body">'+content+'</div>'+(footer?'<div class="dialog-footer">'+footer+'</div>':'');
 if(!d.open)d.showModal();
}
function showLocks(){
 const rows=state.locks.map(key=>'<div class="locked-row"><div class="name">'+esc(fieldLabel(key))+'<small>'+esc(labelWithRole(key))+'</small></div><button class="icon-button" data-action="goto-locked" data-key="'+attr(key)+'" title="編集" aria-label="編集">'+icon('arrow','sm')+'</button><button class="secondary-btn" data-action="unlock-one" data-key="'+attr(key)+'" aria-label="この固定を解除">'+icon('unlock','sm')+'解除</button></div>').join('');
 dialog(rows||'<p>固定している項目はありません。</p>','固定項目一覧','<button class="secondary-btn" data-action="unlock-all-dialog" '+(!state.locks.length?'disabled':'')+'>すべて解除</button><button class="primary-btn" data-action="close-dialog">閉じる</button>');
}
function showHelp(){
 dialog('<p>美青年の衣装を、仕立て屋の見本帳から選びましょう。</p><ol><li><b>おまかせ</b>：仕立て直すボタンで一式を抽選します。</li><li><b>セミオーダー</b>：手で選んだ項目が自動で固定されます。</li><li><b>フルオーダー</b>：自由に選択。鍵は自分で設定します。</li><li>鍵は再抽選から選択を守ります。サイコロはその項目だけ変更します。衣装変更で固定中のパーツが使えなくなる場合は変更しません。</li><li>仕立てメモで全体やカテゴリ別に引き直せます。抽選設定から装飾密度・大胆さ・配色方針を選べます。各カードの鍵で固定／解除、×で削除、禁止マークで抽選除外ができます。抽選辞書では手動選択を保ったまま抽選対象を調整できます。</li><li>「衣装ガチャ」ではベースを固定し、統一感と独創性を選んで引き直せます。</li><li>「仕立て上がり」で衣装プロンプトをコピーします。</li></ol><p>画像は形・装飾・素材の参考例です。配色やパーツ変更は文章に反映され、画像は着せ替わりません。端末内だけに自動保存し、サーバーへ送信しません。</p><p>絵付き見本'+imageManifest.length+'点。ほかの辞書候補も文字カードで選べます。</p><p class="section-note">v1.2.0-rc.1（衣装ガチャ）</p>','工房の使い方','<button class="secondary-btn" data-action="reset">'+icon('file','sm')+'新しい伝票</button><button class="primary-btn" data-action="close-dialog">閉じる</button>');
}
function showReset(){
 dialog('<p>現在の衣装・配色・固定をすべて外して、新しい伝票を作ります。直後なら「元に戻す」で復元できます。</p>','新しい伝票','<button class="secondary-btn" data-action="close-dialog">キャンセル</button><button class="primary-btn" data-action="confirm-reset">新しく始める</button>');
}
async function copyPrompt(){
 const area=document.getElementById('prompt-text');if(!area?.value)return;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(area.value);notice('プロンプトをコピーしました。');return;}}catch{}
 area.focus();area.select();area.setSelectionRange(0,area.value.length);
 try{if(document.execCommand('copy')){notice('プロンプトをコピーしました。');return;}}catch{}
 notice('テキストを選択しました。端末のコピー操作をご利用ください。');
}
function downloadPrompt(){
 const area=document.getElementById('prompt-text');if(!area?.value)return;
 const url=URL.createObjectURL(new Blob([area.value],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='衣装プロンプト.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);notice('テキスト保存を開始しました。');
}
function activate(b){
 if(!b||b.disabled)return;const {action,id,key}=b.dataset;
 if(action!=='acc-picker'&&action!=='acc-category')closeAccessoryPicker();
 switch(action){
 case 'skip-work':document.getElementById('work')?.focus?.();break;
 case 'gacha-back':closeGacha();break;
 case 'gacha-anchor':selectBase(key,valueOf(state,key));break;
 case 'gacha-base':selectBase(key,id);break;
 case 'gacha-release-base':if(locked(state,key))commit(toggleLock(state,key),'ベース衣装の固定を解除しました。');break;
 case 'gacha-more':view.baseLimit+=16;render();break;
 case 'confirm-related':
  if(pendingProposal?.original===state){const {proposal}=pendingProposal;pendingProposal=null;apply(proposal);}
  break;
 case 'dictionary-open':openDictionary();break;
 case 'dictionary-back':closeDictionary();break;
 case 'dictionary-toggle':{
  const entry=dictionary.get(id);
  if(entry){
   const off=!exclusions.has(id);
   updateExclusions([entry],off,off?'抽選対象から除外しました。':'抽選対象に戻しました。');
  }
  break;
 }
 case 'dictionary-group-on':
 case 'dictionary-group-off':{
  const off=action==='dictionary-group-off';
  if(dictionaryView.category!=='all')updateExclusions(dictionaryScope(dictionary,dictionaryView.category,dictionaryView.group),off,off?'表示範囲の抽選を一括OFFにしました。':'表示範囲の抽選を一括ONにしました。');
  break;
 }
 case 'dictionary-reset-category':
  if(dictionaryView.category!=='all')updateExclusions(dictionaryScope(dictionary,dictionaryView.category),false,DICTIONARY_CATEGORIES[dictionaryView.category]+'の抽選対象を初期化しました。');
  break;
 case 'dictionary-reset-all':
  dialog('<p>すべての辞書項目を抽選ONに戻します。</p>','全抽選対象の初期化','<button type="button" class="secondary-btn" data-action="close-dialog">キャンセル</button><button type="button" class="primary-btn" data-action="confirm-dictionary-reset">すべてONに戻す</button>');
  break;
 case 'confirm-dictionary-reset':updateExclusions(dictionary.values(),false,'全抽選対象を初期化しました。');break;
 case 'dictionary-more':dictionaryView.limit+=24;render();break;
 case 'mode':commit(setMode(state,id));break;
 case 'nav':navTo(id);break;
 case 'field':setField(id);break;
 case 'palette-tab':view.paletteTab=id;setField(id==='set'?'palette.primary':'material.'+chosenSlot());break;
 case 'acc-picker':view.accPickerOpen=!view.accPickerOpen;render();break;
 case 'acc-category':
  if(!view.accPickerOpen||!getAccessoryType(id))break;
  view.acc=id;setField('accessory.'+id+'.type');
  if(!touchChoice)document.getElementById('accessory-category')?.focus?.({preventScroll:true});
  break;
 case 'acc-tab':view.accTab=id;setField(id==='special'?'special.'+view.special+'.type':'accessory.'+view.acc+'.type');break;
 case 'decor-num':view.decorNum=id;setField('decor.'+view.slot+'.'+id);break;
 case 'choose':apply(selectField(state,key,id||null));break;
 case 'board-lock':
 case 'lock':commit(toggleLock(state,key),locked(state,key)?'固定を解除しました。':'この項目を固定しました。');break;
 case 'reroll-field':runDraw(()=>rerollField(state,key,Math.random,currentRaffleOptions()),'この項目を引き直しました。');break;
 case 'board-reroll':
 case 'reroll-all':runDraw(()=>rerollAll(state,Math.random,currentRaffleOptions()));break;
 case 'reroll-category':runDraw(()=>rerollCategory(state,id,Math.random,currentRaffleOptions(id)));break;
 case 'board-undo':
 case 'undo':undo();break;
 case 'filter':view.filter=id;view.limit=24;render();break;
 case 'clear-search':resetSearch();render();break;
 case 'more':view.limit+=24;document.getElementById('choice-list').innerHTML=choiceList();break;
 case 'goto-key':navigateKey(key);break;
 case 'board-exclude':excludeMemo(key);break;
 case 'confirm-exclusion':excludeMemo(key,id);break;
 case 'board-remove':apply(removeField(state,key));break;
 case 'open-board':view.boardOpen=true;render();document.querySelector('.board-mobile-close')?.focus?.({preventScroll:true});break;
 case 'close-board':view.boardOpen=false;render();document.querySelector('[data-action="open-board"]')?.focus?.({preventScroll:true});break;
 case 'locks':showLocks();break;
 case 'unlock-all':commit(unlockAll(state),'すべての固定を解除しました。');break;
 case 'unlock-one':commit(toggleLock(state,key));showLocks();break;
 case 'unlock-all-dialog':commit(unlockAll(state));showLocks();break;
 case 'goto-locked':document.getElementById('dialog').close();navigateKey(key);break;
 case 'help':showHelp();break;
 case 'reset':showReset();break;
 case 'confirm-reset':setGachaRoute(false);view.section='garment';view.field='garment.outer';view.boardOpen=false;view.accPickerOpen=false;resetSearch();commit(emptyState(state.mode),'新しい伝票を作りました。');break;
 case 'close-dialog':pendingProposal=null;document.getElementById('dialog').close();break;
 case 'output-tab':view.output=id;render();break;
 case 'copy':copyPrompt();break;
 case 'download':downloadPrompt();break;
 }
}
const suppressTouchClick=installChoiceTouch(app,(b)=>{touchChoice=true;try{activate(b);}finally{touchChoice=false;}});
app.addEventListener('click',e=>{if(suppressTouchClick(e))return;const b=e.target.closest('[data-action]');if(b?.dataset.action==='skip-work')e.preventDefault();if(!b&&!e.target.closest('.accessory-picker'))closeAccessoryPicker();activate(b);});
app.addEventListener('error',e=>{if(e.target?.tagName==='IMG')e.target.hidden=true;},true);
app.addEventListener('toggle',e=>{
 if(e.target.id!=='gacha-base-picker')return;
 view.baseOpen=e.target.open;
 if(view.baseOpen&&!document.getElementById('gacha-base-search'))render();
},true);
app.addEventListener('input',e=>{
 if(e.target.id==='gacha-base-search'){
  view.baseSearch=e.target.value;view.baseLimit=16;
  document.getElementById('gacha-base-results').innerHTML=gachaUI.baseResults(view.baseSearch,view.baseLimit,baseSelection());
 }
 if(e.target.id==='dictionary-search'){
  dictionaryView.query=e.target.value;dictionaryView.limit=24;
  document.getElementById('dictionary-results').innerHTML=dictionaryUI.results(dictionaryView,exclusions);
 }

 if(e.target.id==='search-choices'){view.search=e.target.value;view.limit=24;const list=document.getElementById('choice-list');if(list)list.innerHTML=choiceList();}
});
app.addEventListener('change',e=>{
 const sel=e.target.dataset.selector;if(!sel)return;
 if(sel.startsWith('raffle-')){
  const key=sel.slice('raffle-'.length);
  if(Object.hasOwn(configuration,key)&&Object.hasOwn(configuration[key],e.target.value)){
   raffleOptions[key]=e.target.value;
   try{localStorage.setItem(RAFFLE_STORAGE_KEY,JSON.stringify({...raffleOptions,originality:raffleOptions.boldness}));}catch{}
   const summary=document.getElementById('gacha-settings-summary');
   if(summary)summary.textContent=settingsSummary();
  }
  return;
 }
 switch(sel){
 case 'dictionary-category':
  dictionaryView.category=e.target.value;dictionaryView.group='';dictionaryView.limit=24;render();break;
 case 'dictionary-group':
  dictionaryView.group=e.target.value;dictionaryView.limit=24;render();break;
 case 'dictionary-excluded':
  dictionaryView.excludedOnly=e.target.checked;dictionaryView.limit=24;render();break;
 case 'slot':view.slot=e.target.value;setField(view.section==='detail'?preferredDetail(view.slot):view.section==='decor'?'decor.'+view.slot+'.'+view.decorNum:view.section==='styling'?view.field.split('.')[0]+'.'+view.slot:'material.'+view.slot);break;
 case 'field':setField(e.target.value);break;
 case 'special':view.special=e.target.value;setField('special.'+view.special+'.type');break;
 case 'includeContext':view.includeContext=e.target.checked;render();break;
 case 'includeHex':view.includeHex=e.target.checked;render();break;
 }
});
app.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&view.accPickerOpen){e.preventDefault();closeAccessoryPicker();document.getElementById('accessory-category')?.focus?.({preventScroll:true});return;}
 if(e.key==='Escape'&&view.boardOpen&&!document.getElementById('dialog')?.open){view.boardOpen=false;render();document.querySelector('[data-action="open-board"]')?.focus?.({preventScroll:true});}
});
window.addEventListener('hashchange',()=>{
 if(window.location.hash===GACHA_HASH&&view.section!=='gacha')openGacha({remember:false});
 else if(window.location.hash!==GACHA_HASH&&(view.section==='gacha'||dictionaryReturn?.section==='gacha'&&view.section==='dictionary'))closeGacha();
});
window.addEventListener('resize',()=>{const h=document.querySelector('.topbar'),n=document.querySelector('.sidebar');if(h&&n)n.style.top=window.innerWidth<=1000?h.getBoundingClientRect().height+'px':'';});
save();render();
