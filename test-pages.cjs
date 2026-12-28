const {chromium}=require('playwright-core'),XLSX=require('xlsx-js-style'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage();
p.setDefaultTimeout(6000);
p.on('pageerror',e=>console.log(e.message));
p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,240))});
const url=process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href;
await p.goto(url,{timeout:30000});
console.log(await p.title(),await p.evaluate(()=>[typeof XLSX,typeof echarts,typeof lucide]));
await p.waitForSelector('#pickBook');
const wb=XLSX.utils.book_new();
require('./.local/snapshot.json').forEach((rows,i)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),['Master','List'][i]));
const buffer=XLSX.write(wb,{type:'buffer',bookType:'xlsx'});
const req=[];p.on('request',r=>req.push(r.resourceType()));
await p.setInputFiles('#bookInput',{name:'invalid.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from('bad')});
await p.waitForSelector('#pickBook:enabled');
console.log(await p.locator('#feedback').innerText());
await p.setInputFiles('#bookInput',{name:'review.xlsx',mimeType:'application/octet-stream',buffer});
await p.waitForSelector('.card');
console.log(await p.evaluate(()=>[o.schools,o.appeared,o.attendance,plots.length]),req);
assert.equal(await p.evaluate(()=>D.rows.length),wb.Sheets.Master['!ref'].split(':')[1].replace(/\D/g,'')-3);
assert.ok(!req.some(x=>['xhr','fetch','ping','websocket'].includes(x)));
await p.setViewportSize({width:390,height:844});
await p.click('header button');await p.click('nav button:nth-of-type(2)');
console.log(await p.locator('#title').innerText());
}finally{await b.close()}
})();
