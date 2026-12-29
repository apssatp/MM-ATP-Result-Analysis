const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),xlsx=require('xlsx-js-style');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage({viewport:{width:1510,height:1000}});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const url=process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href;
 const local=url.startsWith('http://127.');
 await p.goto(url+'#day-wise',{waitUntil:'domcontentloaded'});
 if(local){await p.waitForSelector('.card');await p.evaluate(()=>go(24))}
 assert.equal(await p.getByRole('button',{name:'Open workbook'}).count(),0);
 await p.waitForSelector('.daily-table',{timeout:10000});
 const check=()=>p.evaluate(()=>[tables[0].list.length,tables[0].shownTotal.daySent,tables[0].shownTotal.dayPending,jobs[0]?.groups.length]);
 assert.deepEqual(await check(),[21,8450,265,21]);
 assert.ok(await p.evaluate(()=>tables[0].list.every(x=>x.daySent+x.dayPending===415&&x.dayHigh+x.dayMid+x.dayLow===x.dayPresent&&Math.abs(x.shine+x.raise+x.bloom-100)<.001)));
 if(!process.argv[2])await p.screenshot({path:'.local/day-screen.png'});
 const filter=async (k,v)=>local?p.evaluate(([k,v])=>{F[k]=[v];render()},[k,v]):p.selectOption('select[aria-label="'+k[0].toUpperCase()+k.slice(1)+'"]',v);
 await filter('subject','Hindi');
 assert.deepEqual(await check(),[3,1188,57,3]);
 await filter('round','Round 3');
 assert.deepEqual(await check(),[1,413,2,1]);
 assert.deepEqual(await p.evaluate(()=>tables[0].cols.map(k=>tables[0].list[0][k]).slice(6,8)),[16228,3870]);
 const dl=p.waitForEvent('download');await p.evaluate(()=>download(0,0));
 const sheet=xlsx.readFile(await (await dl).path()).Sheets.Report;
 const out=xlsx.utils.sheet_to_json(sheet,{header:1});
 assert.deepEqual(out.at(-2).slice(1,8),['26-12-2026',413,2,'Hindi','Round 3',16228,3870]);
 await filter('division','Anantapur');await filter('management','MPP_ZPP SCHOOLS');
 assert.ok(await p.evaluate(()=>tables[0].list[0].dayPresent>0&&tables[0].list[0].daySent<413));
 if(!local){
   await p.evaluate(()=>resetPending());
   await p.setViewportSize({width:390,height:844});await p.waitForTimeout(450);
   assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
   if(!process.argv[2])await p.screenshot({path:'.local/day-mobile.png'});
   await p.evaluate(()=>{const x=districtSnapshot.directory[0];changePublic('mandal',x.mandal);changePublic('school',schoolLabel(x))});
   assert.ok(await p.evaluate(()=>!tables[0].cols.includes('dayPresent')&&tables[0].list.every(x=>x.daySent+x.dayPending===1)));
 }
 assert.deepEqual(errors,[]);console.log('Day-wise report, filters, trends and Excel verified',url);
}finally{await b.close()}
})();