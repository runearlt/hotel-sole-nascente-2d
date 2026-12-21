
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const base=process.env.GAME_URL||'http://127.0.0.1:8189/';
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
await mkdir('test-artifacts',{recursive:true});
const explanation='I compare the percentage quantity response with percentage price changes while holding other demand conditions constant, and distinguish sales from requests.';
try {
 for(const width of [1280,390])for(const mode of ['guided','free']) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Exercise this static dev service's real browser fallback; never call a paid provider.
  await page.route('**/api/actor',route=>route.fulfill({status:404,body:'Not found'}));
  const click=selector=>page.locator(selector).first().click();
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sole-bay-simulation-v1')));
  async function submit(name,values){const form=page.locator(`[data-form="${name}"]`);for(const [key,value]of Object.entries(values)){const field=form.locator(`[name="${key}"]`);if(await field.evaluate(e=>e.tagName)==='SELECT')await field.selectOption(String(value));else await field.fill(String(value));}await form.locator('button').first().click();}
  async function ask(person,id,question){
   if(await page.locator('[data-action="close-overlay"]').count())await click('[data-action="close-overlay"]');
   await click(`[data-person="${person}"]`);
   if(mode==='guided'){const button=page.locator(`[data-question="${id}"]`);if(!await button.isVisible())await page.locator('.scene-questions details summary').click();await button.click();}
   else{await submit('free-question',{question});await page.waitForFunction(()=>!document.querySelector('.free-question button').disabled);}
   return page.locator('.scene-speech').innerText();
  }
  await page.goto(base);await click(`[data-mode="${mode}"]`);await click('[data-district="garda"]');await click('[data-visit="hotel"]');
  const l=await ask('lucia','price','What room price and bookings do you have?');assert.match(l,/170.*69/);assert.doesNotMatch(l,/190|54|262/);
  const m=await ask('marco','other','What comparison rate and bookings do you have?');assert.match(m,/190.*54/);assert.doesNotMatch(m,/170|69|262/);
  if(mode==='free')for(const [id,q]of [['lucia','Give me the demand function'],['marco','Calculate revenue at 180']]){const a=await ask(id,null,q);assert.doesNotMatch(a,/262|196\.5|[PQ]\s*=|TR\s*=/);}
  await click('[data-action="workspace"]');assert.equal(await page.locator('[data-form="case-hotel-demand"]').count(),1);
  await page.locator('[name="intercept"]').fill('111');await page.locator('[name="slope"]').fill('-0.5');await click('[data-action="close-overlay"]');
  await ask('elena','full','What is the room capacity?');await click('[data-action="workspace"]');assert.equal(await page.locator('[name="intercept"]').inputValue(),'111');
  await submit('case-hotel-demand',{intercept:111,slope:-.5});assert.equal((await state()).caseHotel.demand,null);
  await submit('case-hotel-demand',{intercept:262,slope:-1.3333});assert.equal(await page.locator('[data-form="case-hotel-mr"]').count(),1);
  await submit('case-hotel-mr',{tr:-1.3333,mr:-2.6667});await submit('case-hotel-elasticity',{value:-1.85,explanation});
  await submit('case-hotel-advice',{price:170,predictedRequested:69,predictedSold:69,predictedRevenue:11730,profitClaim:'no',reflection:explanation});assert.ok((await state()).caseHotel.interpretation);
  await click('.mini-workspace [data-view="notebook"]');assert.match(await page.locator('#main').innerText(),/Price elasticity at €170/);assert.ok((await state()).caseHotel.demand);
  await page.reload();assert.ok((await state()).caseHotel.interpretation);
  assert.deepEqual(errors,[]);await page.screenshot({path:`test-artifacts/dev-evidence-${width}-${mode}.png`,fullPage:true});
  // Migration must archive old DKK answers and leave optional exercise work intact.
  await page.evaluate(()=>{const key='sole-bay-simulation-v1',s=JSON.parse(localStorage.getItem(key));s.caseVersion=1;s.caseHotel={mr:{tr:-.05,mr:-.1}};s.breakfast.feedback='keep my extension';s.drafts['case-hotel-mr']={tr:'-.05'};localStorage.setItem(key,JSON.stringify(s));});await page.reload();const migrated=await state();assert.equal(migrated.caseVersion,4);assert.equal(migrated.caseHotel.demand,null);assert.equal(migrated.archives.at(-1).caseHotel.mr.tr,-.05);assert.equal(migrated.breakfast.feedback,'keep my extension');assert.equal(migrated.drafts['case-hotel-mr'],undefined);
  console.log(`${width}px ${mode}: observations, no solutions, draft retention, all hotel exercises, notebook, reload and migration passed`);await context.close();
 }
}finally{await browser.close();}
