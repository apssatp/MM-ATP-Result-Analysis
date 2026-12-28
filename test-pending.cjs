const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
try{
const p=await browser.newPage();p.setDefaultTimeout(7500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:8727/');
await p.waitForSelector('.card');
await p.getByRole('button',{name:'Not Submitted Schools',exact:true}).click();
assert.equal(await p.evaluate(()=>tables[0].list.length),0);
await p.getByText('All rounds and subjects',{exact:true}).click();
assert.deepEqual(await p.evaluate(()=>tables.slice(0,2).map(t=>t.list.length)),[19,27]);
for(const [subject,n] of [['Hindi',12],['Telugu',15]]){
 await p.evaluate(subject=>{F.subject=[subject];render()},subject);
 assert.equal(await p.evaluate(()=>tables[1].list.length),n);
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>download(1,1))]);
 const csv=fs.readFileSync(await dl.path(),'utf8');
 assert.equal(csv.split('\r\n').filter(row=>row.includes('"Not Submitted"')).length,n);
 await p.evaluate(()=>{F.mandal=[tables[0].rows[0].mandal];render()});
 assert.ok(await p.evaluate(()=>tables[0].list.length>0&&tables[1].list.every(x=>x.mandal===F.mandal[0]&&x.subject===F.subject[0])));
 await p.evaluate(()=>reset(true));
}
await p.evaluate(()=>{F.round=['Round 2'];render()});
assert.equal(await p.evaluate(()=>tables[0].list.length),0);
assert.deepEqual(errors,[]);
console.log('19 schools / 27 explicit rows. Hindi, Telugu, Mandal, CSV and empty Round 2 verified.');
}finally{await browser.close()}
})();
