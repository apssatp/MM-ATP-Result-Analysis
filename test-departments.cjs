const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs');
const {prepare_,analytics_,CONFIG}=Function(['Config','DataService','Analytics'].map(x=>fs.readFileSync(x+'.gs','utf8')).join('\n')+'\nreturn {prepare_,analytics_,CONFIG}')();
const snapshot=require('./district.json');
const d=prepare_(...require('./.local/snapshot.json'),snapshot.date,CONFIG),A=analytics_(d);
const metrics='enrolled avgPresent avgAbsent high mid low shine raise bloom'.split(' ');
const pick=(x,keys=metrics)=>keys.map(k=>x[k]);
for(const g of snapshot.departments){
 const schools=snapshot.directory.filter(x=>g.management===x.management&&(!g.division||g.division===x.division)&&(!g.mandal||g.mandal===x.mandal));
 if(schools.length===1)assert.equal(g.enrolled,null);
 assert.ok(g.results.every(t=>!t||t[0]!==1));
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:1440,height:920}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const url=process.argv[2]||require('url').pathToFileURL(process.cwd()+'/index.html').href;
 const local=url.startsWith('http://127.');
 await p.goto(url+'#department-stars');await p.waitForSelector('.card, #t0 tbody');
 if(local)await p.evaluate(()=>go(23));
 await p.waitForSelector('.mandal-star-table');
 const list=await p.evaluate(()=>tables[0].list);
 assert.equal(list.length,10);
 assert.deepEqual(await p.evaluate(()=>tables[0].cols.slice(2,5)),['schoolCount','schoolsSent','schoolsPct']);
 assert.deepEqual(await p.evaluate(()=>{const x=tables[0].total;return [x.schoolCount,x.schoolsSent,x.schoolsPct]}),[415,264,100*264/415]);
 assert.equal(list.reduce((n,x)=>n+x.enrolled,0),19753);
 for(const [i,x] of list.entries()){
  if(i)assert.ok(x.shine<=list[i-1].shine);
  const expected=A.stats(d.rows.filter(r=>r.management===x.department));
  if(local)for(const k of ['avgPresent','avgAbsent'])expected[k]=Math.round(expected[k]);
  assert.deepEqual(pick(x),pick(expected));
  assert.deepEqual([x.schoolCount,x.schoolsSent,x.schoolsPct],[expected.schools,expected.complete,100*expected.complete/expected.schools]);
 }
 console.log('Matched all 10 department rows');
 await p.evaluate(()=>go(0));
 const keys=metrics.concat('schools','sent','pending','submission','attendance');
 for(const x of list){
  if(local)await p.evaluate(v=>{F.management=[v];render()},x.department);
  else await p.selectOption('select[aria-label="Management"]',x.department);
  assert.ok(await p.locator('.card').count()>0);
  const actual=await p.evaluate(keys=>keys.map(k=>o[k]),keys);
  assert.deepEqual(actual,pick(A.stats(d.rows.filter(r=>r.management===x.department)),keys));
 }
 console.log('Matched filtered overview for all 10 managements');
 if(!local){
  await p.evaluate(()=>{pendingFilters.management='MPP_ZPP SCHOOLS';pendingFilters.division='Anantapur';publicRound='Round 2';publicSubject='English';render()});
  assert.deepEqual(await p.evaluate(keys=>keys.map(k=>o[k]),keys),pick(A.stats(d.rows.filter(x=>x.management==='MPP_ZPP SCHOOLS'&&x.division==='Anantapur'&&x.round==='Round 2'&&x.subject==='English')),keys));
  await p.evaluate(()=>{go(23)});
  assert.equal(await p.evaluate(()=>tables[0].list.length),1);
 const group=A.stats(d.rows.filter(x=>x.management==='MPP_ZPP SCHOOLS'&&x.division==='Anantapur'&&x.round==='Round 2'&&x.subject==='English'));
 assert.deepEqual(await p.evaluate(()=>{const x=tables[0].list[0];return [x.schoolCount,x.schoolsSent,x.schoolsPct]}),[group.schools,group.complete,100*group.complete/group.schools]);
  await p.evaluate(()=>{resetPending();go(23)});
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(250);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
