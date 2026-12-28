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
 assert.deepEqual(await page.evaluate(()=>[moduleId,tables[0].list.length,tables[0].list.every(x=>x.totalSchools===415&&x.schoolsSent+x.schoolsPending===415),tables[0].list[0].schoolsSent]),[20,20,true,386]);
 await page.selectOption('[aria-label="Exam date"]','2026-12-08');
 await page.selectOption('[aria-label="Subject"]','English');
 assert.deepEqual(await page.evaluate(()=>tables[0].list.map(x=>x.missing)),[11]);
 await page.selectOption('[aria-label="Round"]','Round 2');
 await page.click('#fschool summary');await page.locator('#fschool input[type=radio]').first().check();
 assert.equal(await page.evaluate(()=>tables[0].list[0].totalSchools),1);
 await page.evaluate(()=>{resetPending();go(18)});
 assert.equal(await page.evaluate(()=>tables[0].list.length),415);
 await page.evaluate(()=>go(13));
 assert.equal(await page.evaluate(()=>tables[0].list.reduce((n,x)=>n+x.pending,0)),263);
 assert.deepEqual(await page.evaluate(()=>tables.map(x=>x.title)),['Not Submitted schools','Submission by examination']);
 await page.evaluate(()=>go(19));
 assert.equal(await page.evaluate(()=>tables[0].list.reduce((n,x)=>n+x.undatedCount,0)),413);
 await page.evaluate(()=>go(21));
 assert.deepEqual(await page.evaluate(()=>[tables[0].list.length,tables[0].total.totalSchools]),[32,415]);
 await page.locator('#t0 tbody .pending-link').first().click();
 await page.waitForSelector('dialog[open] tbody');await page.keyboard.press('Escape');
 await page.evaluate(()=>go(22));
 assert.equal(await page.evaluate(()=>tables[0].total.enrolled),19753);
 assert.equal(await page.evaluate(()=>tables[0].list.every((x,i,a)=>!i||x.shine<=a[i-1].shine)),true);
 await page.selectOption('[aria-label="Exam date"]','2026-12-08');
 assert.equal(await page.evaluate(()=>tables[0].total.coveredExams),1);
 await page.selectOption('[aria-label="Division"]',{index:1});
 await page.selectOption('[aria-label="Mandal"]',{index:1});
 assert.equal(await page.evaluate(()=>tables[0].list.length),1);
 const selected=await page.evaluate(()=>tables[0].total.enrolled);
 await page.evaluate(()=>go(0));
 assert.equal(await page.evaluate(()=>o.enrolled),selected);
 await page.evaluate(()=>resetPending());
 for(const id of [0,1,2,3,4,5,17,20]){
   await page.evaluate(i=>go(i),id);
   assert.ok(await page.evaluate(()=>tables.every(t=>!t.cols.some(k=>['reported','appeared','absent'].includes(k)))));
 }
 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(350);
 console.log('Mobile width',await page.evaluate(()=>document.body.scrollWidth));
 assert.deepEqual(errors,[]);
 console.log('Report, date, school and status checks passed');
 }finally{await browser.close()}
})();