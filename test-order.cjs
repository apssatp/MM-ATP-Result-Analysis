const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs');
const expected=['Telugu','Hindi','English','Mathematics','Physical Science','Biological Science','Social Studies'];
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage();p.setDefaultTimeout(7000);
for(const url of process.argv[2]?[process.argv[2]]:[require('url').pathToFileURL(process.cwd()+'/index.html').href,'http://127.0.0.1:8727/']){
 await p.goto(url,{timeout:30000});await p.waitForSelector('#star-chart canvas');
 await p.evaluate(()=>showAllRounds());
 assert.deepEqual(await p.evaluate(()=>[...new Set(jobs.find(x=>x.type==='starChart').items.map(x=>x.subject))]),expected);
 assert.deepEqual(await p.evaluate(()=>jobs.find(x=>x.type==='subjectBars').data.map(x=>x.subject)),expected);
 await p.evaluate(()=>{if(D.publicOnly)changePublic('round','Round 1');else{F.round=['Round 1'];render()}go(5)});
 const options=await p.evaluate(()=>D.publicOnly?[...document.querySelectorAll('select[aria-label="Subject"] option')].slice(1).map(x=>x.value):window.options('subject'));
 assert.deepEqual(options,expected);
 const id=await p.evaluate(()=>tables.find(x=>x.title.includes('by subject')||x.title==='Subject summary').id);
 assert.deepEqual(await p.evaluate(id=>tables[id].list.map(x=>x.subject),id),expected);
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(id=>download(id,1),id)]);
 const csv=fs.readFileSync(await dl.path(),'utf8');
 const lines=csv.split('\n').filter(r=>expected.some(name=>r.includes('"'+name+'"')));
 assert.deepEqual(lines.map(r=>expected.find(name=>r.includes('"'+name+'"'))),expected);
 console.log('Verified chart, round comparison, filter, subject summary and CSV order',url);
}
}finally{await b.close()}
})();
