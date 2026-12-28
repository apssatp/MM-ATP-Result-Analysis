const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:950}});
 p.on('pageerror',e=>console.error(e));p.setDefaultTimeout(6500);
 await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/index.html').href);
 await p.waitForSelector('.card');
 await p.waitForSelector('#star-chart canvas');
 assert.equal(await p.getByText('Download slide').count(),0);
 assert.equal(await p.locator('#title').innerText(),'District Overview');
 await p.evaluate(()=>go(3));
 assert.deepEqual(await p.evaluate(()=>[o.high,o.mid,o.low,o.starTotal]),[5503,6991,3946,16440]);
 if(await p.evaluate(()=>D.publicOnly))await p.selectOption('select[aria-label=Round]','Round 1');
 else await p.evaluate(()=>{F.round=['Round 1'];render()});
 assert.deepEqual(await p.evaluate(()=>[o.high,o.mid,o.low,o.starTotal]),[5390,6969,4054,16413]);
 const slide=p.locator('.starChart');
 assert.equal(await p.evaluate(()=>jobs.find(j=>j.type==='starChart').items.length),7);
 await p.evaluate(()=>showAllRounds());
 assert.equal(await p.evaluate(()=>jobs.find(j=>j.type==='starChart').items.length),14);
 await slide.locator('button[title="Full screen"]').click();
 await p.waitForFunction(()=>document.fullscreenElement||document.querySelector('.starChart.expanded'));
 await p.evaluate(()=>document.fullscreenElement?document.exitFullscreen():document.querySelector('.starChart').classList.remove('expanded'));
 console.log('Web chart and fullscreen verified');
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth && document.querySelector('.starChart canvas').clientWidth<390));
 if(!process.argv[2])await slide.screenshot({path:'.local/web-stars.png'});
 }finally{await browser.close()}
})();
