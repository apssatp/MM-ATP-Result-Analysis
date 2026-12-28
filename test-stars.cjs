const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:950}});
 p.on('pageerror',e=>console.error(e));p.setDefaultTimeout(6500);
 await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/index.html').href);
 await p.waitForSelector('.card');
 await p.evaluate(()=>go(3));
 assert.deepEqual(await p.evaluate(()=>[o.high,o.mid,o.low,o.starTotal]),[5503,6991,3946,16440]);
 if(await p.evaluate(()=>D.publicOnly))await p.selectOption('select[aria-label=Round]','Round 1');
 else await p.evaluate(()=>{F.round=['Round 1'];render()});
 assert.deepEqual(await p.evaluate(()=>[o.high,o.mid,o.low,o.starTotal]),[5390,6969,4054,16413]);
 const slide=p.locator('.starSlide');
 assert.equal(await p.evaluate(()=>jobs.find(j=>j.type==='starSlide').items.length),14);
 const [dl]=await Promise.all([p.waitForEvent('download'),slide.getByText('Download slide').click()]);
 if(!process.argv[2])await dl.saveAs('Mission-March-Star-Ratings.pdf');
 console.log('Slide export',dl.suggestedFilename(),await dl.failure());
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 }finally{await browser.close()}
})();
