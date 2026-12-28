const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 const url=process.argv[2]||require('url').pathToFileURL(process.cwd()+'/index.html').href;
 await page.goto(url+'#submissions',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#t0 tbody',{timeout:15000});
 console.log(await page.locator('#t0 tr').first().innerText());
 assert.deepEqual(await page.evaluate(()=>[moduleId,tables[0].list.length,tables[0].list.every(x=>x.totalSchools===415&&x.schoolsSent+x.schoolsPending===415),tables[0].list[0].schoolsSent]),[20,40,true,386]);
 await page.selectOption('[aria-label="Exam date"]','2026-12-08');
 await page.selectOption('[aria-label="Subject"]','English');
 assert.deepEqual(await page.evaluate(()=>tables[0].list.map(x=>x.missing)),[388,38]);
 await page.selectOption('[aria-label="Round"]','Round 2');
 await page.click('#fschool summary');await page.locator('#fschool input[type=radio]').first().check();
 assert.equal(await page.evaluate(()=>tables[0].list[0].totalSchools),1);
 await page.evaluate(()=>{resetPending();go(18)});
 assert.equal(await page.evaluate(()=>tables[0].list.length),415);
 await page.evaluate(()=>go(13));
 assert.equal(await page.evaluate(()=>tables[1].list.length),8544);
 await page.evaluate(()=>go(19));
 assert.equal(await page.evaluate(()=>tables[0].list.reduce((n,x)=>n+x.undatedCount,0)),413);
 for(const id of [0,1,2,3,4,5,17,20])await page.evaluate(i=>go(i),id);
 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(350);
 console.log('Mobile width',await page.evaluate(()=>document.body.scrollWidth));
 assert.deepEqual(errors,[]);
 console.log('Report, date, school and status checks passed');
 }finally{await browser.close()}
})();