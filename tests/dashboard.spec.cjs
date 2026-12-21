const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const screenshotDir = process.env.SCREENSHOT_OUTPUT_DIR || path.join(root, 'screenshots');
const pages = ['overview','collections','credit','products','operations','finance','quality','orders','calculations','guide','metrics'];
const topics = ['portfolio','repayment','products','schedule'];

(async () => {
  const options = {headless:true};
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) options.executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (process.env.PLAYWRIGHT_SINGLE_PROCESS === '1') options.args=['--single-process','--no-zygote','--disable-gpu'];
  const browser=await chromium.launch(options);
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  async function ready(){await page.waitForFunction(()=>window.__chartsReady && window.__dashboard);await page.evaluate(()=>window.__chartsReady); await page.waitForTimeout(300); const e=await page.evaluate(()=>window.__chartErrors); assert.deepEqual(e,[]);}
  try {
    await page.goto(pathToFileURL(path.join(root,'dashboard/index.html')).href);
    await ready();
    assert.equal(await page.evaluate(()=>window.__integrity.pass),true);
    const actual=await page.evaluate(()=>window.__dashboard);
    const expected=await page.evaluate(()=>{const cutoff='2026-06-09',r=DATA.installments,o=DATA.orders,late=r.filter(x=>x[1]<cutoff&&!x[3]);return {orders:o.length,installments:r.length,credit:o.reduce((n,x)=>n+x.credit,0)/100,strictUnpaid:late.length,gross:late.reduce((n,x)=>n+x[2],0)/100,affected:new Set(late.map(x=>x[0])).size}});
    for(const [key,value] of Object.entries(expected)) assert.equal(actual[key],value,key);
    const openView=async i=>page.locator('.dx-tabs [data-view="'+i+'"]').click();
    const viewText=()=>page.locator('#dx').innerText();
    assert.match(await viewText(),/64.16%/);
    await openView(1);
    assert.match(await viewText(),/7,720/);
    const queueReady=page.waitForEvent('download');
    await page.click('#dx-export');
    const file=await queueReady;
    const queueRows=require('node:fs').readFileSync(await file.path(),'utf8').trim().split(/\r?\n/).slice(1);
    assert.equal(queueRows.length,20);
    assert.equal(queueRows.reduce((v,row)=>v+Number(row.split(',')[2].replaceAll('"','')),0),7720);
    await page.selectOption('#dx-priority','age');
    const ages=await page.locator('.dx-list .dx-line').allInnerTexts();
    const days=ages.map(t=>Number(t.match(/(\d+)d/)[1]));
    assert.deepEqual(days,[...days].sort((a,b)=>b-a));
    await page.focus('#dx-staff');await page.keyboard.press('Home');
    assert(await page.isDisabled('#dx-export'));
    await page.click('#dx-reset');
    await openView(2);
    assert.match(await viewText(),/17.88%/);
    assert.match(await viewText(),/23.47%/);
    assert.match(await viewText(),/38 \/ 76/);
    for(const key of ['device','load','store','plan']){
      await page.selectOption('#dx-segment',key);
      assert.equal(await page.locator('#dx tbody tr').evaluateAll(rr=>rr.reduce((a,r)=>a+Number(r.cells[1].innerText),0)),96);
    }
    await openView(3);
    assert.equal(await page.locator('#dx .dx-card').count(),4);
    await openView(0);
    const ranked=page.locator('[data-queue-go="half"]');
    assert.match(await ranked.innerText(),/22 orders/i);
    await ranked.click(); await ready();
    assert.equal(await page.locator('[data-queue="half"]').getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('[data-queue="half"]').innerText(),/^22/);
    await page.locator('[data-queue="all"]').click(); await ready();
    for(let i=0;i<pages.length;i++){
      await page.locator(`[data-page="${i}"]`).click(); await ready();
      assert.equal(await page.evaluate(()=>window.__dashboard.page),i);
      assert(await page.locator('#page-heading').isVisible());
      if ([1,2,5,6].includes(i)){
        const ids=await page.locator('.example [data-order]').evaluateAll(nodes=>nodes.map(n=>n.dataset.order));
        assert.equal(ids.length,({1:4,2:4,5:1,6:3})[i]);
        assert.equal(new Set(ids).size,ids.length);
        if(i===5)assert.deepEqual(ids,['SYN-0004']);
      }
      const imageName=pages[i]==='metrics'?'metrics-portfolio':pages[i];
      await page.screenshot({path:path.join(screenshotDir,imageName+'.jpg'),type:'jpeg',quality:85,fullPage:true,animations:'disabled'});
      console.log('Captured',pages[i]);
    }
    for(const topic of topics){
      await page.locator(`[data-pm-topic="${topic}"]`).click(); await ready();
      assert.equal(await page.locator(`[data-pm-topic="${topic}"]`).getAttribute('aria-selected'),'true');
      await page.screenshot({path:path.join(screenshotDir,`metrics-${topic}.jpg`),type:'jpeg',quality:85,fullPage:true,animations:'disabled'});
      console.log('Captured metrics:',topic);
    }
    await page.locator('[data-page="0"]').click(); await ready();
    await page.locator('.filters summary').click();
    await page.locator('[data-filter="brand"]').selectOption('Nova'); await ready();
    assert.equal(await page.evaluate(()=>window.__dashboard.orders),32);
    await page.locator('[data-reset-all]').first().click(); await ready();
    assert.equal(await page.evaluate(()=>window.__dashboard.orders),96);
    await page.locator('[data-page="7"]').click(); await ready();
    assert.equal(await page.locator('#order-input').inputValue(), 'SYN-0001');
    assert((await page.locator('#order_timeline-body tbody tr').count()) > 0);
    await page.locator('[data-page="8"]').click(); await ready();
    await page.locator('#metric-search').fill('orders');
    assert((await page.locator('#metric-result-area').innerText()).includes('Orders'));
    const downloadPromise=page.waitForEvent('download'); await page.locator('#metric-download').click();
    const download=await downloadPromise; assert(download.suggestedFilename().endsWith('.csv'));
    assert.deepEqual(errors,[]);
    console.log('PASS: navigation, charts, filters, order lookup, reference search and CSV export.');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
