const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const pub of process.argv[2]?[true]:[true,false]){
 const page=await b.newPage({viewport:{width:320,height:690},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url=process.argv[2]||(pub?'https://dashboard.test/':'http://127.0.0.1:8727/');
 let next=require('./district.json');
 if(pub&&!process.argv[2]){
 await page.route('https://dashboard.test/**',r=>r.request().url().includes('district.json')?r.fulfill({json:next}):r.fulfill({path:'index.html',contentType:'text/html'}));
 }
 await page.goto(url+'#day-wise');
 await page.waitForSelector('.daily-table');
 if(pub)await page.waitForFunction(()=>!checkingPublication);
 if(pub&&!process.argv[2])next={...next,checkedAt:new Date().toISOString()};
 await page.evaluate(()=>{if(D.publicOnly)changePublic('subject','Telugu');else{F.subject=['Telugu'];render()}});
 await page.locator('#syncNow').tap();
 await page.waitForFunction(()=>!document.getElementById('syncNow').disabled,null,{timeout:120000});
 const result=await page.evaluate(()=>[by('syncStatus').textContent,by('syncAdmin').hidden,F.subject[0],moduleId,document.body.scrollWidth,tables[0].list.at(-1).date]);
 console.log(pub?'Public':'Local',result);
 assert.match(result[0],pub?/Loaded the latest|No newer publication/:/Google Sheet checked/);
 assert.deepEqual(result.slice(1,5),[!pub,'Telugu',24,320]);
 if(!pub||process.argv[2])assert.equal(result[5],'2026-12-28');
 if(pub){
 assert.ok((await page.locator('#syncAdmin a').getAttribute('href')).endsWith('/actions/workflows/sync.yml'));
 await page.locator('#syncPanel button').tap();
 assert.ok(await page.locator('#syncPanel').isHidden());
 }
 assert.deepEqual(errors,[]);
 await page.close();
 }
 }finally{await b.close()}
})();