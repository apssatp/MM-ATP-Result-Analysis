const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage();p.setDefaultTimeout(5500);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const url of process.argv[2]?[process.argv[2]]:[require('node:url').pathToFileURL(process.cwd()+'/index.html').href,'http://127.0.0.1:8727/']){
 for(const width of [1440,375]){
 await p.setViewportSize({width,height:844});await p.goto(url,{timeout:24000});await p.waitForSelector('.card');
 const pub=await p.evaluate(()=>!!D.publicOnly);
 const menu=p.locator('#fschool');
 await menu.locator('summary').click();
 const count=await menu.locator('.choices label').count();
 assert.ok(pub?count===19:count===415);
 const find=pub?await menu.locator('.choices input').first().inputValue():await p.evaluate(()=>rows.find(x=>D.rows.some(y=>x.school===y.school&&x.code!==y.code)).code);
 await menu.locator('input[type=search]').fill(find);
 await menu.locator('.choices label:visible').first().click();
 if(pub){
 assert.equal(await p.evaluate(()=>F.school[0]),find);
 await p.getByText('Show all rounds',{exact:true}).click();
 assert.ok(await p.evaluate(()=>tables[1].list.length&&tables[1].list.every(x=>x.school===F.school[0])));
 }else{
 assert.equal(await p.evaluate(()=>o.schools),1);
 assert.ok(await p.evaluate(()=>rows.every(x=>x.schoolKey===F.school[0])));
 }
 await p.evaluate(()=>go(2));
 assert.equal(await p.evaluate(()=>F.school.length),1);
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 console.log(pub?'public':'private',width,count,'school search and navigation passed');
 }
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
