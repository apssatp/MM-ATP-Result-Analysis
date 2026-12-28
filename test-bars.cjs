const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const data=require('./district.json').totals;
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage({viewport:{width:1440,height:950}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
 const urls=process.argv[2]?[process.argv[2]]:[require('node:url').pathToFileURL(process.cwd()+'/index.html').href,'http://127.0.0.1:8727/'];
 for(const url of urls){
 await p.goto(url,{timeout:25000});
 const graph=p.locator('article').filter({hasText:'Subject-wise round comparison'}).first();
 await p.waitForSelector('.card');
 await graph.waitFor();
 await p.evaluate(()=>{barBase='Round 1';barRound='Round 2';render()});
 const values=()=>p.evaluate(()=>{
 const j=jobs.find(j=>j.type==='subjectBars'),opt=plots[j.id].getOption();
 return {subjects:opt.xAxis[0].data,series:opt.series.map(x=>({name:x.name,data:x.data}))};
 });
 for(const k of ['shine','bloom','raise','attendance','submission','pass','absence']){
 await graph.locator('select').last().selectOption(k);
 const v=await values();
 assert.ok(await p.evaluate(()=>{
  const j=jobs.find(j=>j.type==='subjectBars'),series=plots[j.id].getOption().series;
  const count={shine:'high',raise:'mid',bloom:'low',pass:'above',attendance:'appeared',absence:'absent',submission:'sent'}[j.measure];
  return series.every((s,i)=>s.data.every((value,d)=>value==null||s.label.formatter({value,dataIndex:d,seriesIndex:i})===(value<15?num(j.data[d].stats[i][count])+'\n'+percent(value):'{rate|'+percent(value)+'}\n{count|'+num(j.data[d].stats[i][count])+'}')));
 }));
 assert.equal(v.subjects.length,7);assert.equal(v.series.length,2);
 for(const series of v.series) v.subjects.forEach((s,i)=>assert.equal(series.data[i],data.find(x=>x.round===series.name&&x.subject===s)?.[k]??null));
 }
 await graph.locator('select').nth(1).selectOption('Round 3');await graph.locator('select').first().selectOption('Round 2');assert.equal((await values()).series[0].name,'Round 2');
 await graph.locator('select').first().selectOption('Round 1');await graph.locator('select').nth(1).selectOption('Round 2');
 await graph.locator('select').last().selectOption('shine');
 if(!process.argv[2]){
 await graph.screenshot({path:'.local/bar.png'});
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(350);
 await graph.screenshot({path:'.local/bar-phone.png'});
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 await p.setViewportSize({width:1440,height:950});
 }
 if(url.startsWith('http://127.')){
 await p.evaluate(()=>go(10));
 const matched=await values();assert.ok(matched.series[0].data.some(x=>x!==null));
 }
 console.log('Chart verified',url);
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
})();
