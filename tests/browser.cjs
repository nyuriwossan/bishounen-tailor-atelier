// Optional actual browser smoke test. Requires Playwright and an installed Chromium.
// Run: npm install --no-save playwright && npx playwright install chromium
//      python3 -m http.server 8000  (separate terminal)
//      node tests/browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[];
 try{
  for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){
   const page=await browser.newPage({viewport:{width,height},permissions:['clipboard-read','clipboard-write']});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
   await page.goto(process.env.ATELIER_URL||'http://127.0.0.1:8000');
   await page.locator('.choice-image').first().waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,name+' horizontal overflow');
   await page.locator('.choice[data-id]').first().click();
   const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bishounenTailor.v1.draft')));
   const before=await state();assert.ok(before.locks.includes('garment.outer'));
   await page.locator('[data-action="reroll-all"]').click();
   assert.equal((await state()).values['garment.outer'],before.values['garment.outer']);
   await page.locator('[data-action="nav"][data-id="palette"]').first().click();
   await page.locator('.color-choice').first().click();
   if(name==='mobile'){await page.locator('[data-action="open-board"]').click();await page.locator('.board.open').waitFor();await page.locator('.board-mobile-close').click();}
   await page.locator('.navbutton[data-id="result"]').click();
   const prompt=await page.locator('#prompt-text').inputValue();assert.ok(prompt);
   await page.locator('[data-action="copy"]').click();
   assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),prompt);
   const downloadPromise=page.waitForEvent('download');await page.locator('[data-action="download"]').click();assert.equal((await downloadPromise).suggestedFilename(),'衣装プロンプト.txt');
   const saved=await state();await page.reload();assert.deepEqual(await state(),saved);
   assert.equal(await page.evaluate(()=>[...document.images].filter(i=>i.complete&&!i.naturalWidth).length),0);
   await page.screenshot({path:'browser-'+name+'.png'});await page.close();
  }
  assert.deepEqual(errors,[]);console.log('actual browser smoke tests passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
