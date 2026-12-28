const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:1440,height:960}});p.setDefaultTimeout(9000);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
for(const url of process.argv[2]?[process.argv[2]]:[require('node:url').pathToFileURL(process.cwd()+'/index.html').href,'http://127.0.0.1:8727/']){
 await p.goto(url,{timeout:30000});await p.waitForSelector('.card');
 const pub=await p.evaluate(()=>!!D.publicOnly);
 await p.evaluate(()=>{if(D.publicOnly)changePublic('round','Round 1');else{F.round=['Round 1'];render()}go(3)});
 const pie=p.locator('article').filter({hasText:'Star ratings among attendees'}).first();
 const labels=await p.evaluate(()=>{
  const j=jobs.find(x=>x.type==='pie'),s=plots[j.id].getOption().series[0];
  return s.data.map((d,i)=>s.label.formatter({value:d.value,dataIndex:i}));
 });
 assert.ok(labels[0].includes('5,390')&&labels[1].includes('6,969')&&labels[2].includes('4,054'));
 if(!process.argv[2]){
 await pie.screenshot({path:'.local/pie.png'});
 await p.setViewportSize({width:375,height:812});await p.waitForTimeout(300);
 await pie.screenshot({path:'.local/pie-mobile.png'});await p.setViewportSize({width:1440,height:960});
 }
 await p.evaluate(()=>{if(D.publicOnly)changePublic('subject','Hindi');else{F.subject=['Hindi'];render()}});
 for(const id of pub?[0,1,2,3,4,5,13,17]:Array.from({length:18},(_,i)=>i)){
 const check=await p.evaluate(id=>{
 go(id);
 const ok=x=>(!x.round||x.round==='Round 1')&&(!x.subject||x.subject==='Hindi');
 return [F.round.join(),F.subject.join(),o.expected,rows.every(ok),tables.every(t=>t.rows.every(x=>ok(x)&&(!x._rows||x._rows.every(ok)))),jobs.every(j=>(j.items||j.groups||[]).every(x=>ok(x)&&(!x._rows||x._rows.every(ok)))),jobs.some(j=>j.type==='subjectBars')];
 },id);
 assert.deepEqual(check,['Round 1','Hindi',385,true,true,true,false],url+' module '+id+' '+check);
 }
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>download(0,1))]);
 const csv=fs.readFileSync(await dl.path(),'utf8');assert.ok(csv.includes('Round 1')&&csv.includes('Hindi')&&!csv.includes('Round 2'));
 await p.evaluate(()=>go(13));assert.equal(await p.evaluate(()=>tables[1].list.length),12);
 if(pub){
 await p.selectOption('select[aria-label=Mandal]',{index:1});
 await p.evaluate(()=>go(1));
 assert.ok(await p.evaluate(()=>F.mandal.length===1&&jobs.length===0&&tables[1].list.every(x=>x.mandal===F.mandal[0])));
 await p.getByText('Clear school filters',{exact:true}).click();
 assert.equal(await p.evaluate(()=>o.expected),385);
 await p.selectOption('select[aria-label=Round]','Round 2');assert.equal(await p.locator('.card').count(),0);
 }else{
 await p.evaluate(()=>{F.mandal=[rows[0].mandal];go(7)});
 assert.ok(await p.evaluate(()=>tables.every(t=>t.rows.every(x=>(x._rows||[]).every(z=>z.mandal===F.mandal[0])))));
 await p.evaluate(()=>{F.mandal=[];quick='Not Submitted';go(2)});
 assert.equal(await p.evaluate(()=>o.expected),12);
 await p.evaluate(()=>go(16));assert.ok(await p.evaluate(()=>note.includes('Hindi')&&note.includes('Not Submitted')));
 }
 console.log('Verified filters, doughnut labels, exports and navigation',url);
}
assert.deepEqual(errors,[]);
}finally{await b.close()}
})();
