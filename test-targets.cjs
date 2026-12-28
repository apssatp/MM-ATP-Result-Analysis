const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:1360,height:900}});
p.setDefaultTimeout(6000);
p.on('pageerror',e=>console.error(e));
for(const url of process.argv[2]?[process.argv[2]]:[require('url').pathToFileURL(process.cwd()+'/index.html').href,'http://127.0.0.1:8727/']){
 await p.goto(url,{timeout:30000});
 const panel=p.locator('article').filter({hasText:'Achievement and planning targets'});
 await panel.waitFor();
 const inspect=()=>p.evaluate(()=>{
 const j=jobs.find(x=>x.type==='bullet'),opt=plots[j.id].getOption(),i=opt.yAxis[0].data.indexOf('Raising Stars');
 return [i,opt.series.length,opt.series[0].data[i].value.toFixed(2),opt.series[1].data[i].value];
 });
 assert.deepEqual(await inspect(),[4,2,'42.52',35]);
 if(!process.argv[2]){
 await panel.screenshot({path:'.local/targets.png'});
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(350);await panel.screenshot({path:'.local/targets-mobile.png'});
 await p.setViewportSize({width:1360,height:900});
 }
 await p.evaluate(()=>{D.targets.raise=36;render()});
 assert.deepEqual(await inspect(),[4,2,'42.52',36]);
 console.log('Verified Raising Stars, planning reference and edits',url);
}
}finally{await b.close()}
})();
