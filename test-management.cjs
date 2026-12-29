// Run with node test-management.cjs and the loopback preview running.
const fs=require('node:fs'),assert=require('node:assert/strict'),xlsx=require('xlsx-js-style');
const {chromium}=require('playwright-core');
const read=f=>fs.readFileSync(f,'utf8');
const [master,roster]=JSON.parse(read('.local/snapshot.json'));
const {prepare_,analytics_,CONFIG}=Function(['Config','DataService','Analytics'].map(x=>read(x+'.gs')).join('\n')+'\nreturn {prepare_,analytics_,CONFIG}')();
const date='2026-12-09',subject='Mathematics';
const d=prepare_(master,roster,require('./district.json').date,CONFIG),a=analytics_(d);
// Independently reconcile the public tuples against raw Master marks and School Master.
const snapshot=require('./district.json');
const norm=v=>String(v).trim().replace(/\s+/g,' ').toUpperCase();
const code=v=>String(v).replace(/\s/g,'');
const ref=new Map(roster.slice(1).filter(r=>r[5]).map(r=>[code(r[5]),r]));
const byExam=new Map();
for(const row of master.slice(3)){
 if(!row[4]||!row[28])continue;
 const i=CONFIG.bands[row[30]];
 if(i==null)continue;
 const key=row[28].split('-').reverse().join('-')+'|'+row[30];
 const counts=[6,29,i+2,i+1,i].map(k=>Number(row[k]));
 if(!counts.slice(2).some(Boolean)||counts[0]!==counts.slice(1).reduce((n,x)=>n+x,0))continue;
 if(!byExam.has(key))byExam.set(key,new Map());
 byExam.get(key).set(code(row[4]),counts);
}
let checked=0;
for(const g of snapshot.departments){
 const codes=d.roster.filter(s=>(!g.division||s.division===g.division)&&(!g.mandal||s.mandal===g.mandal)&&norm(ref.get(s.code)[11])===g.management).map(s=>s.code);
 if(g.enrolled!=null)assert.equal(g.enrolled,codes.reduce((n,c)=>n+Number(ref.get(c)[8]),0));
 g.results.forEach((tuple,i)=>{
  if(!tuple)return;
  const e=snapshot.exams[i],exam=byExam.get(e.date+'|'+e.subject);
  const raw=codes.map(c=>exam?.get(c)).filter(Boolean);
  assert.notEqual(raw.length,1);
  assert.deepEqual(tuple,[raw.length,...[0,1,2,3,4].map(k=>raw.reduce((n,r)=>n+r[k],0))]);
  checked++;
 });
}
console.log(checked,'published management groups by exam checked against raw marks');
const math=d.rows.filter(x=>x.date===date&&x.subject===subject);
const model='AP MODEL SCHOOLS',mpp='MPP_ZPP SCHOOLS',mandal='GUNTAKAL';
const all=a.stats(math),scope=math.filter(x=>x.management===mpp&&x.mandal===mandal);
assert.deepEqual([all.expected,all.sent,all.pending,all.submission.toFixed(2)],[415,410,5,'98.80']);
const names=['schoolCount','enrolled','avgPresent','avgAbsent','high','mid','low','above','shine','raise','bloom','pass'];
function expected(n,e,p,abs,h,m,l){
 return [n,e,p,abs,h,m,l,h+m,...[h,m,l,h+m].map(x=>100*x/p)];
}
const modelStats=expected(15,1320,1211,109,569,426,216),gun=expected(9,321,281,40,106,120,55);
function metrics(x){return names.map(k=>k==='schoolCount'?x.schoolCount??x.schools:x[k])}
assert.deepEqual(metrics(a.stats(scope)),gun);
assert.deepEqual(metrics(a.stats(math.filter(x=>x.management===model))),modelStats);
const h=master.slice(0,3).map(x=>x.slice()),seed=master[scope[0].row-1].slice();
h[0][28]='Exam Date';h[0][29]='Absentees';
seed[31]='  mpp _ zpp   schools  ';seed[4]=' '+seed[4]+' ';
const run=rows=>prepare_([...h,...rows],roster,date,CONFIG);
const dup=run([seed,seed.slice()]);
assert.equal(a.stats(dup.rows).sent,1);
assert.equal(dup.rows.find(x=>x.valid).management,mpp);
assert.ok(!dup.issues.some(x=>x.reason==='Management mismatch'));
const other=seed.slice();other[29]=String(+other[29]+1);
const conflict=run([seed,other]);
assert.ok(conflict.issues.some(x=>x.reason.startsWith('Conflicting duplicate')));
assert.equal(a.stats(conflict.rows).valid,0);
const zero=a.stats([{...scope[0],high:0,mid:0,low:0,absent:scope[0].total}]);
assert.deepEqual([zero.avgPresent,zero.high,zero.pass,a.stats([]).high],[0,0,null,null]);
for(const [user,effective,allow,ok] of [['','','',false],['other','other','staff',false],['staff','owner','staff',false],['staff','staff',' STAFF ',true]]){
 const session={getActiveUser:()=>({getEmail:()=>user}),getEffectiveUser:()=>({getEmail:()=>effective})};
 const auth=Function('Session','PropertiesService',read('Code.gs')+'\nreturn {requireOfficial_,loadDashboard,doGet}')(session,{getScriptProperties:()=>({getProperty:()=>allow})});
 if(ok)auth.requireOfficial_();else for(const fn of [auth.loadDashboard,auth.doGet])assert.throws(fn,/Access restricted/);
}
console.log('Source, duplicate, zero and server identity checks passed');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const pub of [true,false]){
 const page=await b.newPage({viewport:{width:1440,height:940}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
 await page.goto(pub?require('url').pathToFileURL(process.cwd()+'/index.html').href:'http://127.0.0.1:8727/');
 await page.waitForSelector('.card');
 const filter=async values=>page.evaluate(values=>{
  if(D.publicOnly){
   publicDate=values.date;publicSubject=values.subject;publicRound=values.round;
   for(const k of Object.keys(pendingFilters))pendingFilters[k]=values[k]||'';
  }else for(const k of ['date','round','subject','division','mandal','management','school'])F[k]=values[k]?[values[k]]:[];
  go(0);
 },{date,subject,round:scope[0].round,...values});
 const report=async()=>page.evaluate(()=>{go(22);const t=tables[0];return [t.list,t.total]});
 await filter({});
 assert.deepEqual(await page.evaluate(()=>[o.expected,o.sent,o.pending,percent(o.submission)]),[415,410,5,'98.80%']);
 await filter({management:model});
 const [ap,total]=await report();
 assert.deepEqual(metrics(total),modelStats);
 assert.equal(ap.reduce((n,x)=>n+x.schoolCount,0),15);
 if(pub){
 assert.ok(ap.every(x=>x.withheld&&x.high==null));
 assert.ok(await page.locator('#t0').innerText().then(t=>t.includes('Withheld \u2013 Small Group')));
 }else assert.equal(ap.reduce((n,x)=>n+x.high,0),569);
 await filter({mandal});
 assert.deepEqual(metrics((await report())[0][0]),metrics(a.stats(math.filter(x=>x.mandal===mandal))));
 await filter({management:mpp,mandal,division:scope[0].division});
 assert.deepEqual(metrics(await page.evaluate(()=>o)),gun);
 const [list,sum]=await report();
 assert.equal(list.length,1);assert.deepEqual(metrics(list[0]),gun);assert.deepEqual(metrics(sum),gun);
 assert.deepEqual(await page.evaluate(()=>plots[0].getOption().series.map(s=>s.data[0])),gun.slice(8,11));
 for(const mode of [0,2]){
 const [dl]=await Promise.all([page.waitForEvent('download'),page.evaluate(m=>download(0,m),mode)]);
 const path=await dl.path();
 if(mode===0){
 const book=xlsx.readFile(path),matrix=xlsx.utils.sheet_to_json(book.Sheets.Report,{header:1});
 const row=matrix.find(r=>r[1]===mandal);
 assert.deepEqual(row.slice(2),[9,321,281,40,106,gun[8]/100,120,gun[9]/100,55,gun[10]/100,226,gun[11]/100]);
 assert.deepEqual(row.slice(2),matrix.at(-1).slice(2));
 }else{
 const pdf=fs.readFileSync(path,'latin1');
 for(const token of [mandal,'321','281','40','106','120','55','226',...gun.slice(8).map(n=>n.toFixed(2)+'%')])assert.ok(pdf.includes('('+token+')'),token);
 }
 }
 for(const width of [320,390,768,1024,1440]){
 await page.setViewportSize({width,height:850});await page.waitForTimeout(220);
 for(const id of [0,22,23,24]){
 const overflow=await page.evaluate(id=>{go(id);return document.documentElement.scrollWidth-innerWidth},id);
 assert.ok(overflow<=1,'width '+width+' page '+id+' overflow '+overflow);
 if(width<=390&&id===22)assert.ok(await page.evaluate(()=>{
  const t=document.querySelector('.single-group');
  return t&&t.scrollWidth<=t.clientWidth+1&&t.querySelector('[data-field=above]').textContent==='226';
 }));
 }
 }
 const school=await page.evaluate(()=>D.publicOnly?schoolLabel(districtSnapshot.directory.find(x=>x.mandal===pendingFilters.mandal&&x.management===pendingFilters.management)):rows[0].schoolKey);
 await filter({management:mpp,mandal,school});
 const single=(await report())[0][0];
 assert.equal(single.schoolCount,1);
 if(pub)assert.ok(single.withheld&&single.high==null);else assert.equal(single.high,scope.find(x=>school.includes(x.code)).high);
 assert.deepEqual(errors,[]);
 console.log(pub?'Public':'Private','charts, filters, Excel, PDF and five viewport widths passed');
 await page.close();
 }
 }finally{await b.close()}
})();