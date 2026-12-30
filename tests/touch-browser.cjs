// Run against the verification build served by a local HTTP server.
// ATELIER_ENGINE=webkit node tests/touch-browser.cjs
// ATELIER_ENGINE=chromium node tests/touch-browser.cjs
const assert=require('node:assert/strict');
const p=require('playwright');
(async()=>{
 const engine=process.env.ATELIER_ENGINE||'webkit';
 const executablePath=engine==='chromium'?process.env.CHROMIUM_PATH:undefined;
 const browser=await p[engine].launch({headless:true,executablePath});
 try{
  const phone=await browser.newContext({...p.devices['iPhone 13'],defaultBrowserType:undefined});
  const page=await phone.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url=process.env.ATELIER_URL||'http://127.0.0.1:8000';
  await page.goto(url);await page.locator('.choice[data-id]').first().waitFor();
  assert.equal(await page.evaluate(()=>matchMedia('(hover: hover) and (pointer: fine)').matches),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bishounenTailor.v1.draft')));
  const k='garment.outer',before=await state();
  const choice=page.locator('.choice[data-key="garment.outer"][aria-pressed="false"]').first();
  const id=await choice.getAttribute('data-id');assert.notEqual(id,before.values[k]);
  await choice.tap(); // no second tap
  let s=await state();assert.equal(s.values[k],id);assert.ok(s.locks.includes(k));
  assert.equal(await page.locator('.choice[data-key="garment.outer"][data-id="'+id+'"]').getAttribute('aria-pressed'),'true');
  await page.waitForTimeout(750);assert.deepEqual(await state(),s);
  await page.locator('[data-action="open-board"]').tap();
  await page.locator('.board.open').waitFor();
  assert.equal(await page.locator('.board.open [data-action="board-lock"][data-key="garment.outer"][aria-pressed="true"]').count(),1);
  await page.locator('.board-mobile-close').tap();
  await page.locator('.navbutton[data-id="palette"]').tap();
  const color=page.locator('.color-choice[aria-pressed="false"]').first(),cid=await color.getAttribute('data-id');
  await color.tap();assert.equal((await state()).values['palette.primary'],cid);
  await page.reload();assert.equal((await state()).values['palette.primary'],cid);
  assert.deepEqual(errors,[]);
  await phone.close();
  const desktop=await browser.newPage({viewport:{width:1440,height:900}});
  await desktop.goto(url);await desktop.locator('.choice[data-id]').first().waitFor();
  const btn=desktop.locator('.choice[data-key="garment.outer"][aria-pressed="false"]').first(),chosen=await btn.getAttribute('data-id');
  await btn.focus();await desktop.keyboard.press('Enter');
  assert.equal(await desktop.evaluate(()=>JSON.parse(localStorage.getItem('bishounenTailor.v1.draft')).values['garment.outer']),chosen);
  await desktop.close();console.log(engine+' touch and keyboard smoke passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
