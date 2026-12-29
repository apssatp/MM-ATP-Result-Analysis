const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (e) => e.accept());
    await page.goto('http://127.0.0.1:8727/');
    await page.waitForSelector('.card');
    await page.click('.card');
    await page.waitForSelector('dialog[open] table');
    await page.click('dialog button');
    await page.click('#fsubject summary');
    await page.click('#fsubject label');
    assert.ok(await page.evaluate(() => F.subject.length === 1 && rows.every(x=>x.subject===F.subject[0])));
    await page.getByText('Reset', { exact: true }).click();
    for (const i of [0, 1, 2]) {
      const [dl] = await Promise.all([
        page.waitForEvent('download'),
        page.evaluate((i) => download(0, i), i),
      ]);
      console.log(dl.suggestedFilename(), require('fs').statSync(await dl.path()).size);
    }
    await page.evaluate(() => {
      go(9);
      focusGroup('code', rows[0]);
    });
    assert.equal(await page.evaluate(() => o.schools), 1);
    await page.evaluate(() => {
      reset();
      go(17);
    });
    assert.equal(await page.getByText('Collector Review Report', {exact:true}).count(), 0);
    assert.equal(await page.locator('#title').textContent(), 'Download Reports');
    assert.ok((await page.locator('footer').textContent()).includes('Collector'));
    await page.setViewportSize({ width: 375, height: 812 });
    await page.click('header button');
    await page.click('nav button');
    assert.equal(await page.evaluate(() => moduleId), 0);
    assert.deepEqual(errors, []);
    console.log('Drill-down, filter, exports, school, report menu and mobile menu passed');
  } finally {
    await browser.close();
  }
})();
