// ATELIER_URL=http://127.0.0.1:3888 CHROMIUM_PATH=/usr/bin/chromium node tests/dictionary-browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:320,height:720},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const url=process.env.ATELIER_URL||'http://127.0.0.1:8000';
  const action=(name,key='')=>page.locator('[data-action="'+name+'"]'+(key?'[data-key="'+key+'"]':''));
  const headerDictionary=page.locator('.header-actions [data-action="dictionary-open"]');
  const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bishounenTailor.v1.draft')));
  const excluded=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bishounenTailor.raffleExclusions.v1'))||[]);
  const category=page.locator('#dictionary-category');
  const search=page.locator('#dictionary-search');
  const board=page.locator('.board.open');
  await page.goto(url);
  const initial=await draft();

  await headerDictionary.tap();
  assert.equal(await page.locator('.dictionary-card').count(),24);
  assert.ok(await page.locator('.dictionary-card img[loading="lazy"]').count());
  await action('dictionary-more').tap();
  assert.equal(await page.locator('.dictionary-card').count(),48);
  for(const width of [320,375,390,430]){
   await page.setViewportSize({width,height:720});
   const bounds=await page.evaluate(()=>({
    width:innerWidth,document:document.documentElement.scrollWidth,
    brand:document.querySelector('.brand h1').getBoundingClientRect().right,
    actions:document.querySelector('.header-actions').getBoundingClientRect().left,
    toggle:document.querySelector('.dictionary-toggle').getBoundingClientRect().height
   }));
   assert.equal(bounds.document,bounds.width);
   assert.ok(bounds.brand<=bounds.actions);
   assert.ok(bounds.toggle>=44);
  }

  await category.selectOption('accessory');
  await page.locator('#dictionary-group').selectOption('帽子・頭飾り');
  await search.fill('beret');
  const beret=page.locator('.dictionary-card [data-id="accessory.cb_acc_headwear.type:cb_hat_beret"]');
  assert.equal(await beret.count(),1);
  await action('dictionary-group-off').tap();
  assert.ok((await excluded()).length>1);
  assert.equal(await beret.getAttribute('aria-pressed'),'false');
  await beret.tap();
  assert.equal(await beret.getAttribute('aria-pressed'),'true');
  assert.ok(!(await excluded()).includes('accessory.cb_acc_headwear.type:cb_hat_beret'));
  await search.fill('ベレー帽');
  assert.equal(await beret.count(),1);
  await page.locator('#dictionary-excluded').tap();
  assert.equal(await beret.count(),0);
  await search.clear();
  assert.ok(await page.locator('.dictionary-card [aria-pressed="false"]').count());
  await action('dictionary-group-on').tap();
  assert.deepEqual(await excluded(),[]);
  await action('dictionary-group-off').tap();
  await action('dictionary-reset-category').tap();
  assert.deepEqual(await excluded(),[]);
  assert.deepEqual(await draft(),initial);
  await action('dictionary-back').tap();

  const outer='garment.outer',coat=initial.values[outer],coatId='garment:'+coat;
  await action('open-board').tap();
  const memoExclude=()=>board.locator('[data-action="board-exclude"][data-key="'+outer+'"]');
  await board.locator('[data-action="board-lock"][data-key="'+outer+'"]').tap();
  const locked=await draft();
  await memoExclude().tap();
  assert.ok(await page.getByRole('dialog').isVisible());
  await page.getByRole('button',{name:'キャンセル',exact:true}).tap();
  assert.deepEqual(await excluded(),[]);
  assert.deepEqual(await draft(),locked);
  await memoExclude().tap();
  await action('confirm-exclusion').tap();
  assert.equal((await draft()).values[outer],undefined);
  assert.ok(!(await draft()).locks.includes(outer));
  assert.ok((await excluded()).includes(coatId));
  await board.locator('[data-action="board-undo"]').tap();
  assert.deepEqual(await draft(),locked);
  assert.deepEqual(await excluded(),[]);
  await board.locator('[data-action="board-lock"][data-key="'+outer+'"]').tap();
  await memoExclude().tap();
  assert.equal((await draft()).values[outer],undefined);
  assert.ok((await excluded()).includes(coatId));
  assert.ok(await board.isVisible());

  await board.locator('#raffle-summary').tap();
  await board.locator('[data-action="dictionary-open"]').tap();
  await category.selectOption('garment');
  await page.locator('#dictionary-excluded').uncheck();
  await search.fill('long coat');
  assert.equal(await page.locator('.dictionary-card [data-id="'+coatId+'"]').getAttribute('aria-pressed'),'false');
  await action('dictionary-back').tap();
  assert.ok(await board.isVisible());
  await action('close-board').first().tap();
  const manual=page.locator('.choice[data-key="'+outer+'"][data-id="'+coat+'"]');
  const direct=page.locator('.choice-raffle-toggle[data-id="'+coatId+'"]');
  assert.equal(await direct.getAttribute('aria-pressed'),'false');
  await manual.tap();
  assert.equal((await draft()).values[outer],coat);
  assert.ok((await draft()).locks.includes(outer));
  assert.equal(await direct.getAttribute('aria-pressed'),'false');
  await action('reroll-all').tap();
  assert.equal((await draft()).values[outer],coat);
  await page.reload();
  assert.ok((await excluded()).includes(coatId));
  assert.equal(await direct.getAttribute('aria-pressed'),'false');
  await direct.tap();
  assert.equal(await direct.getAttribute('aria-pressed'),'true');
  await direct.tap();
  assert.equal(await direct.getAttribute('aria-pressed'),'false');

  await page.locator('.header-actions [data-action="reset"]').tap();
  await action('confirm-reset').tap();
  assert.deepEqual((await draft()).values,{});
  assert.deepEqual(await excluded(),[coatId]);
  await headerDictionary.tap();
  await category.selectOption('garment');
  await action('dictionary-group-off').tap();
  await category.selectOption('full');
  await action('dictionary-group-off').tap();
  await action('dictionary-back').tap();
  await action('reroll-all').tap();
  assert.deepEqual((await draft()).values,{});
  assert.match(await page.locator('#toast').textContent(),/候補がありません/);
  await headerDictionary.tap();
  await action('dictionary-reset-all').tap();
  await action('confirm-dictionary-reset').tap();
  assert.deepEqual(await excluded(),[]);
  assert.deepEqual((await draft()).values,{});
  assert.deepEqual(errors,[]);
  console.log('Dictionary browser tests passed at 320, 375, 390 and 430 px');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
