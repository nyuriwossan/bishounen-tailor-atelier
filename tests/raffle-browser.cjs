// Run against the app with Playwright and Chromium installed.
// ATELIER_URL=http://127.0.0.1:3888 CHROMIUM_PATH=/usr/bin/chromium node tests/raffle-browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const url=process.env.ATELIER_URL||'http://127.0.0.1:8000';
  const page=await browser.newPage({viewport:{width:320,height:700},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bishounenTailor.v1.draft')));
  const board=page.locator('.board.open');
  const open=()=>page.locator('[data-action="open-board"]').tap();
  await page.goto(url);
  await open();
  assert.equal(await board.locator('[data-action="reroll-category"]').count(),7);
  assert.equal(await board.locator('#raffle-settings').getAttribute('open'),null);
  for(const width of [320,375,390,430]){
   await page.setViewportSize({width,height:720});
   const layout=await board.evaluate(el=>({
    width:innerWidth,screen:document.documentElement.scrollWidth,
    scrolls:el.querySelector('.board-body').scrollWidth>el.querySelector('.board-body').clientWidth,
    buttons:[...el.querySelectorAll('[data-action="reroll-category"]')].map(b=>b.getBoundingClientRect().height)
   }));
   assert.equal(layout.screen,layout.width);
   assert.equal(layout.scrolls,false);
   assert.ok(layout.buttons.every(h=>h>=44));
  }
  const before=await state();
  await board.locator('#raffle-summary').tap();
  assert.equal(await board.locator('#raffle-density option').count(),6);
  assert.equal(await board.locator('#raffle-boldness option').count(),4);
  assert.equal(await board.locator('#raffle-palette option').count(),12);
  await board.locator('#raffle-density').selectOption('none');
  await board.locator('#raffle-boldness').selectOption('experimental');
  await board.locator('#raffle-palette').selectOption('complementary');
  assert.deepEqual(await state(),before);
  await board.locator('[data-action="board-lock"][data-key="palette.primary"]').tap();
  const locked=await state();
  assert.ok(locked.locks.includes('palette.primary'));
  await board.locator('[data-action="reroll-category"][data-id="palette"]').tap();
  const colors=await state();
  assert.notDeepEqual(colors,locked);
  assert.equal(colors.values['palette.primary'],locked.values['palette.primary']);
  const outside=s=>Object.fromEntries(Object.entries(s.values).filter(([k])=>!k.startsWith('palette.')));
  assert.deepEqual(outside(colors),outside(locked));
  assert.ok(await board.isVisible());
  assert.ok(await board.locator('#raffle-settings').evaluate(el=>el.open));
  await board.locator('[data-action="board-undo"]').tap();
  assert.deepEqual(await state(),locked);
  await board.locator('[data-action="reroll-category"][data-id="decor"]').tap();
  assert.ok(!Object.keys((await state()).values).some(k=>k.startsWith('decor.')));
  await board.locator('[data-action="board-reroll"]').tap();
  const rolled=await state();
  assert.equal(rolled.values['palette.primary'],locked.values['palette.primary']);
  assert.ok(!Object.keys(rolled.values).some(k=>k.startsWith('decor.')));
  await page.reload();
  assert.deepEqual(await state(),rolled);
  await open();
  await board.locator('#raffle-summary').tap();
  assert.equal(await board.locator('#raffle-density').inputValue(),'none');
  assert.equal(await board.locator('#raffle-boldness').inputValue(),'experimental');
  assert.equal(await board.locator('#raffle-palette').inputValue(),'complementary');
  await board.locator('.board-end [data-id="result"]').tap();
  assert.ok(await page.locator('#prompt-text').inputValue());
  assert.deepEqual(errors,[]);
  const desktop=await browser.newPage({viewport:{width:1440,height:900}});
  await desktop.goto(url);
  const button=desktop.locator('[data-action="reroll-category"][data-id="palette"]');
  await button.focus();
  await desktop.keyboard.press('Enter');
  assert.equal(await button.evaluate(el=>document.activeElement===el),true);
  assert.ok(await desktop.getByRole('status').getByText('配色を引き直しました。').count());
  console.log('Raffle browser tests passed at 320, 375, 390, 430 and 1440 px');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
