import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {STORAGE_KEY,choices,initialState,valueOf,locked} from '../src/core.js';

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
 nav('accessory');assert.match(html,/小物の種類/);change('acc','cb_acc_shoes');assert.match(html,/靴/);verifyImages();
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
