const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    p.on('pageerror', (e) => console.error(e));
    p.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text().slice(0, 160));
    });
    await p.goto('http://127.0.0.1:8727/');
    await p.waitForSelector('.card');
    console.log(await p.locator('#notice').textContent());
    await p.screenshot({ path: '.local/desk.png' });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(300);
    await p.screenshot({ path: '.local/phone.png' });
    if (process.argv.includes('all')) {
      await p.setViewportSize({ width: 1360, height: 900 });
      for (let i = 0; i < 21; i++) {
        console.log(
          i,
          await p.evaluate((i) => {
            go(i);
            return [tables.length, jobs.length, document.body.scrollWidth];
          }, i),
        );
      }
    }
  } finally {
    await browser.close();
  }
})();
