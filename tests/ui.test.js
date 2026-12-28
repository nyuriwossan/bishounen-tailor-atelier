import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {STORAGE_KEY,choices,initialState,valueOf,locked,outputPrompts} from '../src/core.js';

// A minimal event/DOM adapter for exercising actual application handlers in Node.
// This does not perform browser layout or native dialog/clipboard validation.
let html='',dialogHtml='',choiceHtml='',stored=new Map(),handlers={},copied='',downloaded='';
const element=()=>({scrollTop:0,scrollLeft:0,style:{},classList:{add(){},remove(){},toggle(){}},getBoundingClientRect:()=>({height:95}),scrollIntoView(){},focus(){},select(){},setSelectionRange(){}});
const toast=element(),dialog=Object.assign(element(),{open:false,showModal(){this.open=true},close(){this.open=false}});
Object.defineProperty(dialog,'innerHTML',{set(v){dialogHtml=v},get(){return dialogHtml}});
const list={set innerHTML(v){choiceHtml=v},get innerHTML(){return choiceHtml}};
const app={set innerHTML(v){html=v;choiceHtml='';dialogHtml='';dialog.open=false;},get innerHTML(){return html},addEventListener(k,fn){handlers[k]=fn}};
const unescapeHtml=v=>v.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&amp;','&');
globalThis.document={getElementById(k){if(k==='app')return app;if(k==='toast')return toast;if(k==='dialog')return dialog;if(k==='choice-list')return list;if(k==='prompt-text'){const v=html.match(/<textarea[^>]*id="prompt-text"[^>]*>([\s\S]*?)<\/textarea>/)?.[1];return v===undefined?null:{...element(),value:unescapeHtml(v)};}return null;},querySelector(){return element()},createElement(){return {click(){downloaded=this.download}}},execCommand(){return true}};
globalThis.window={innerWidth:390,scrollTo(){},addEventListener(){}};
globalThis.localStorage={getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{async writeText(v){copied=v;}}}});
const state=()=>JSON.parse(stored.get(STORAGE_KEY));
const click=(action,{id,key}={})=>{
 assert.ok((html+choiceHtml+dialogHtml).includes('data-action="'+action+'"'),'rendered action missing: '+action);
 handlers.click({target:{closest(){return {dataset:{action,id,key},disabled:false}}}});
};
const change=(selector,value,checked)=>handlers.change({target:{dataset:{selector},value,checked}});
const nav=id=>click('nav',{id});
const field=id=>click('field',{id});
const select=(key,id)=>click('choose',{key,id});
const verifyImages=()=>{for(const m of html.matchAll(/<img[^>]+src="(\.\/assets\/[^"]+)"/g))assert.ok(fs.existsSync(new URL('../'+m[1],import.meta.url)),m[1]);};
test('UI描画・選択・固定・再抽選・保存・全工程のイベント',async()=>{
 await import('../src/app.js');
 assert.match(html,/衣装見本帳/);assert.match(html,/仕立てメモ/);assert.match(html,/class="choice-image"/);verifyImages();
 nav('world');assert.match(html,/衣装系統/);assert.match(html,/王宮・貴族/);verifyImages();
 select('direction','atelier_royal');assert.ok(locked(state(),'direction'));
 nav('garment');field('garment.outer');const id=choices(state(),'garment.outer').find(x=>x.id!==valueOf(state(),'garment.outer')).id;
 select('garment.outer',id);assert.equal(valueOf(state(),'garment.outer'),id);assert.ok(locked(state(),'garment.outer'));
 click('reroll-all');assert.equal(valueOf(state(),'garment.outer'),id);
 click('undo');assert.equal(valueOf(state(),'garment.outer'),id);
 click('lock',{key:'garment.outer'});assert.ok(!locked(state(),'garment.outer'));
 click('reroll-field',{key:'garment.outer'});assert.notEqual(valueOf(state(),'garment.outer'),id);
 nav('detail');assert.match(html,/仕立てのディテール/);verifyImages();
 nav('palette');assert.match(html,/color-swatch/);select('palette.primary','pure_white');assert.equal(valueOf(state(),'palette.primary'),'pure_white');
 click('palette-tab',{id:'garment'});assert.match(html,/素材/);verifyImages();
 nav('decor');assert.match(html,/装飾見本帳/);verifyImages();
 nav('accessory');assert.match(html,/小物の種類/);click('acc-picker');click('acc-category',{id:'cb_acc_shoes'});assert.match(html,/靴/);verifyImages();
 nav('styling');assert.match(html,/着こなし/);
 click('open-board');assert.match(html,/class="board open"/);click('close-board');assert.match(html,/class="board "/);
 click('locks');assert.match(dialogHtml,/固定項目一覧/);click('close-dialog');
 nav('result');assert.match(html,/英文・詳細版/);assert.ok(document.getElementById('prompt-text').value);
 click('output-tab',{id:'ja'});assert.match(document.getElementById('prompt-text').value,/配色/);
 click('output-tab',{id:'detailed'});change('includeHex',null,true);assert.match(document.getElementById('prompt-text').value,/#/);
 click('copy');await Promise.resolve();assert.equal(copied,document.getElementById('prompt-text').value);
 click('download');assert.equal(downloaded,'衣装プロンプト.txt');
 nav('garment');handlers.input({target:{id:'search-choices',value:'__no_match__'}});assert.match(choiceHtml,/条件に合う見本がありません/);
 click('clear-search');assert.match(html,/class="choice"/);
 const before=state();await import('../src/app.js?reload');assert.deepEqual(state(),before);
 click('reset');assert.match(dialogHtml,/新しい伝票/);click('confirm-reset');assert.deepEqual(state().values,{});assert.deepEqual(state().locks,[]);
 for(const section of ['detail','decor','palette','accessory','styling','result'])nav(section);
 nav('palette');assert.match(html,/color-swatch/);
 click('undo');assert.deepEqual(state(),before);
});

test('実際のUIハンドラ：タップ1回でセミ固定・仕立てメモ更新、連打・スクロール、追加辞書とプリセット',()=>{
 nav('garment');field('garment.outer');
 click('mode',{id:'semi'});
 click('unlock-all');
 const s=state(),id=choices(s,'garment.outer').find(o=>o.id!==valueOf(s,'garment.outer')).id;
 const card={dataset:{action:'choose',key:'garment.outer',id},disabled:false,getBoundingClientRect(){return {left:0,top:0,right:100,bottom:100}}};
 const event=(x=20,y=20,extra={})=>({target:{closest:()=>card},pointerType:'touch',pointerId:1,isPrimary:true,detail:1,clientX:x,clientY:y,cancelable:true,preventDefault(){},...extra});
 handlers.pointerdown(event());handlers.pointerup(event());
 assert.equal(valueOf(state(),'garment.outer'),id);assert.ok(locked(state(),'garment.outer'));
 const after=state();assert.match(html,/固定中/);assert.ok(html.includes('data-key="garment.outer"'));assert.ok(html.includes('data-id="'+id+'" aria-pressed="true"'));
 handlers.click(event());assert.deepEqual(state(),after);
 const other=choices(state(),'garment.outer').find(o=>o.id!==id).id;card.dataset.id=other;
 handlers.pointerdown(event());handlers.pointermove(event(20,65));handlers.pointercancel(event());handlers.pointerup(event(20,65));
 assert.deepEqual(state(),after);
 // A keyboard click has detail=0 and remains usable.
 handlers.click(event(0,0,{detail:0}));assert.equal(valueOf(state(),'garment.outer'),other);
 click('unlock-all');click('mode',{id:'full'});nav('world');field('preset');assert.match(html,/完成衣装プリセット/);assert.match(html,/王族・貴族/);
 select('preset','royalty');assert.equal(valueOf(state(),'garment.full'),'royal_uniform');
 assert.match(html,/追加の仕立て指定/);
 nav('styling');field('condition.full');select('condition.full','dust_stained');assert.equal(valueOf(state(),'condition.full'),'dust_stained');
 nav('accessory');click('acc-tab',{id:'special'});assert.match(html,/特殊パーツ/);select('special.wings.type','angel_wings');assert.equal(valueOf(state(),'special.wings.type'),'angel_wings');assert.match(html,/天使の翼/);
 change('field','special.wings.size');select('special.wings.size','wing_large');assert.equal(valueOf(state(),'special.wings.size'),'wing_large');nav('result');assert.match(document.getElementById('prompt-text').value,/large angel wings/);
});

test('小物カテゴリ1タップ、スクロール、互換click抑止・メモ削除・リセット確認と取り消し',()=>{
 nav('accessory');click('mode',{id:'semi'});click('acc-tab',{id:'normal'});
 const b=(action,opts={})=>({dataset:{action,...opts},disabled:false,getBoundingClientRect:()=>({left:0,top:0,right:100,bottom:100})});
 const ev=(button,x=20,y=20,detail=1)=>({target:{closest:()=>button},pointerType:'touch',pointerId:3,isPrimary:true,detail,clientX:x,clientY:y,cancelable:true,preventDefault(){}});
 const tap=button=>{handlers.pointerdown(ev(button));handlers.pointerup(ev(button));};
 const before=state(),trigger=b('acc-picker'),shoes=b('acc-category',{id:'cb_acc_shoes'});
 tap(trigger);assert.match(html,/id="accessory-category"[^>]*aria-expanded="true"/);
 handlers.click(ev(trigger));assert.match(html,/id="accessory-category"[^>]*aria-expanded="true"/);
 handlers.pointerdown(ev(shoes));handlers.pointermove(ev(shoes,20,65));handlers.pointercancel(ev(shoes));handlers.pointerup(ev(shoes,20,65));
 assert.match(html,/id="accessory-category"[^>]*aria-expanded="true"/);
 tap(shoes);assert.match(html,/id="accessory-category"[^>]*aria-expanded="false"/);
 assert.match(html,/id="accessory-category-value">靴/);assert.deepEqual(state(),before);
 handlers.click(ev(trigger));assert.match(html,/id="accessory-category"[^>]*aria-expanded="false"/);
 const key='accessory.cb_acc_shoes.type',id=choices(state(),key)[0].id;
 tap(b('choose',{key,id}));assert.equal(valueOf(state(),key),id);assert.ok(locked(state(),key));
 const anchor='palette.primary',color=choices(state(),anchor)[0].id;
 nav('palette');select(anchor,color);click('open-board');assert.match(html,/class="board open"/);
 const saved=state();assert.match(html,/data-action="board-remove" data-key="accessory.cb_acc_shoes.type"/);
 tap(b('board-remove',{key}));const deleted=state();assert.equal(valueOf(deleted,key),null);assert.ok(!locked(deleted,key));
 assert.equal(valueOf(deleted,anchor),color);assert.ok(locked(deleted,anchor));assert.match(html,/class="board open"/);
 handlers.click(ev(b('goto-key',{key:anchor})));assert.deepEqual(state(),deleted);assert.match(html,/class="board open"/);
 click('close-board');click('undo');assert.deepEqual(state(),saved);
 click('reset');assert.match(dialogHtml,/現在の衣装・配色・固定をすべて外して/);click('close-dialog');assert.deepEqual(state(),saved);
 click('reset');click('confirm-reset');assert.deepEqual(state().values,{});assert.deepEqual(state().locks,[]);assert.doesNotMatch(html,/data-action="board-remove"/);
 click('undo');assert.deepEqual(state(),saved);
});

test('仕立てメモだけで抽選・固定／解除・削除・履歴を操作し、保存とプロンプトを維持',()=>{
 click('reset');click('confirm-reset');click('mode',{id:'full'});
 select('garment.outer','long_coat');
 nav('palette');select('palette.primary','pure_white');
 nav('world');select('direction','atelier_royal');
 nav('result');click('open-board');
 const b=(action,key)=>({dataset:{action,key},disabled:false,getBoundingClientRect:()=>({left:0,top:0,right:100,bottom:100})});
 const ev=(button,x=20,y=20,detail=1)=>({target:{closest:()=>button},pointerType:'touch',pointerId:4,isPrimary:true,detail,clientX:x,clientY:y,cancelable:true,preventDefault(){}});
 const tap=button=>{handlers.pointerdown(ev(button));handlers.pointerup(ev(button));};
 const key='palette.primary',outer='garment.outer',dir='direction',start=state();
 assert.match(html,/class="board open"/);
 assert.match(html,/board-toolbar[\s\S]*data-action="board-reroll"[\s\S]*data-action="board-undo"[\s\S]*class="board-body"/);
 for(const k of [key,outer,dir]){
  const lock=b('board-lock',k);
  tap(lock);assert.ok(locked(state(),k));assert.match(html,new RegExp('data-action="board-lock" data-key="'+k+'" aria-pressed="true"'));
  handlers.click(ev(lock));assert.ok(locked(state(),k));assert.match(html,/class="board open"/);
 }
 const fixed=state(),lockButton=b('board-lock',key);
 handlers.pointerdown(ev(lockButton));handlers.pointermove(ev(lockButton,20,70));handlers.pointercancel(ev(lockButton));handlers.pointerup(ev(lockButton,20,70));
 assert.deepEqual(state(),fixed);
 const roll=b('board-reroll');tap(roll);const rerolled=state();
 assert.notDeepEqual(rerolled,fixed);assert.match(html,/class="board open"/);
 for(const k of fixed.locks){assert.equal(valueOf(rerolled,k),valueOf(fixed,k));assert.ok(locked(rerolled,k));}
 assert.equal(document.getElementById('prompt-text').value,outputPrompts(rerolled).detailed);
 handlers.click(ev(roll));assert.deepEqual(state(),rerolled);
 const undoBtn=b('board-undo');tap(undoBtn);assert.deepEqual(state(),fixed);assert.match(html,/class="board open"/);
 handlers.click(ev(undoBtn));assert.deepEqual(state(),fixed);
 tap(lockButton);assert.ok(!locked(state(),key));assert.ok(locked(state(),outer));assert.ok(locked(state(),dir));
 tap(b('board-remove',outer));assert.equal(valueOf(state(),outer),null);assert.ok(!locked(state(),outer));assert.ok(locked(state(),dir));assert.match(html,/class="board open"/);
 tap(undoBtn);assert.equal(valueOf(state(),outer),valueOf(start,outer));assert.ok(locked(state(),outer));assert.ok(!locked(state(),key));
 // Existing editing/navigation stays separate from the memo buttons.
 click('goto-key',{key});assert.match(html,/class="board "/);assert.match(html,/色と生地の見本帳/);
});
