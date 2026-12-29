const fs=require('fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const date=process.argv[2];
if(!/^\d{4}-\d\d-\d\d$/.test(date))throw Error('Provide the snapshot date');
const {prepare_,analytics_,CONFIG}=Function(['Config','DataService','Analytics'].map(x=>read(x+'.gs')).join('\n')+'\nreturn {prepare_,analytics_,CONFIG}')();
const data=prepare_(...JSON.parse(read(process.argv[3]||'.local/snapshot.json')),date,CONFIG);
const a=analytics_(data),selected=data.rows.filter(x=>x.expected&&x.district==='Ananthapuramu');
const roster=data.roster.slice().sort((x,y)=>a.cmp(x.school,y.school)||a.cmp(x.mandal,y.mandal)||a.cmp(x.management,y.management));
const directory=roster.map(({school,division,mandal,management})=>({school,division,mandal,management}));
const position=new Map(roster.map((x,i)=>[x.code,i]));
assert.equal(position.size,roster.length);
assert.equal(new Set(directory.map(x=>JSON.stringify(x))).size,directory.length,'Check indistinguishable school names');
assert.ok(directory.every(x=>x.school&&!/\d{11}/.test(JSON.stringify(x))));
const subjectOrder=data.subjectOrder;
const roundOrder=a.unique(selected,'round');
const mandals=[...a.group(selected,['mandal']).values()].map(xs=>{
  const s=a.stats(xs);
  return {mandal:xs[0].mandal,division:xs[0].division,enrolled:s.enrolled};
}).sort((x,y)=>a.cmp(x.mandal,y.mandal));
const mandalPos=new Map(mandals.map((x,i)=>[x.mandal,i]));
const roundPos=new Map(roundOrder.map((x,i)=>[x,i]));
const subjectPos=new Map(subjectOrder.map((x,i)=>[x,i]));
const mandalStats=[],suppressedMandals=[];
for(const xs of a.group(selected,['mandal','round','subject']).values()){
  const valid=xs.filter(x=>x.valid);
  if(valid.length===1)suppressedMandals.push([mandalPos.get(xs[0].mandal),roundPos.get(xs[0].round),subjectPos.get(xs[0].subject)]);
  if(valid.length<2)continue; // Suppress singletons so no individual school result is exposed.
  const coveredExams=a.group(valid,['date','round','subject']).size;
  const reported=valid.reduce((n,x)=>n+x.total,0);
  const absent=valid.reduce((n,x)=>n+x.absent,0);
  const rawHigh=valid.reduce((n,x)=>n+x.high,0);
  const rawMid=valid.reduce((n,x)=>n+x.mid,0);
  const rawLow=valid.reduce((n,x)=>n+x.low,0);
  const appeared=rawHigh+rawMid+rawLow;
  mandalStats.push([
    mandalPos.get(xs[0].mandal),
    roundPos.get(xs[0].round),
    subjectPos.get(xs[0].subject),
    coveredExams,
    reported,
    appeared,
    absent,
    rawHigh,
    rawMid,
    rawLow,
    valid.length
  ]);
}
const allowed='schools mandals enrolled exams coveredExams avgPresent avgAbsent submitted outstanding expected sent explicit missing pending submission pendingRate complete perfect valid excluded reported appeared absent starTotal low mid high above attendance absence shine raise bloom pass'.split(' ');
const submissionOnly='schools enrolled mandals submitted outstanding expected sent explicit missing pending submission pendingRate complete valid excluded'.split(' ');
const totals=[],exams=[];
for(const day of ['',...a.unique(selected,'date')]){
 const daily=day?selected.filter(x=>x.date===day):selected;
 for(const round of ['',...a.unique(daily,'round')]){
  const scope=round?daily.filter(x=>x.round===round):daily;
  for(const subject of ['',...a.unique(scope,'subject')]){
   const subset=subject?scope.filter(x=>x.subject===subject):scope;
   const s=a.stats(subset),aggregate={day,round,subject};
   if(round&&!/^Round \d+$/.test(round)||subject&&!subjectOrder.includes(subject))throw Error('Review exam headings');
   for(const k of allowed){
    const v=s.valid<10&&!submissionOnly.includes(k)?null:s[k];
    if(v!==null&&!Number.isFinite(v))throw Error('Unexpected public value '+k);
    aggregate[k]=v;
   }
   if(s.valid>0&&s.valid<10)aggregate.withheld=true;
   totals.push(aggregate);
   if(day&&round&&subject){
    assert.equal(subset.length,roster.length);
    const indices=test=>subset.filter(test).map(x=>position.get(x.code)).sort((x,y)=>x-y);
    exams.push({date:day,round,subject,
      missing:indices(x=>x.origin==='Missing record'),
      explicit:indices(x=>x.status==='Not Submitted'&&x.origin==='Recorded'),
      verify:indices(x=>x.status==='Verify')});
   }
  }
 }
}
const undated=[...a.group(data.undated,['round','subject']).values()].map(xs=>({round:xs[0].round,subject:xs[0].subject,undatedCount:xs.length}));
// Build management totals directly at each geographic level. Never derive a parent
// by adding only the published children, since small cells are suppressed.
const groups=[];
for(const dims of [['management'],['division','management'],['division','mandal','management']]){
 for(const xs of a.group(selected,dims).values()){
   const first=xs[0], stats=a.stats(xs);
   const results=a.group(xs.filter(x=>x.valid),['date','round','subject']);
   groups.push({division:dims.includes('division')?first.division:'',
     mandal:dims.includes('mandal')?first.mandal:'',management:first.management,
     values:[[stats.schools,stats.enrolled],...exams.map(e=>{
       const valid=results.get(JSON.stringify([e.date,e.round,e.subject]))||[];
       return [valid.length,...['total','absent','high','mid','low'].map(k=>valid.reduce((n,x)=>n+x[k],0))];
     })]});
 }
}
// Hide one additional cell when subtraction from a published total would reveal
// a single school. Repeat across departments and geographic subdivisions.
const partitions=[...a.group(groups,['division','mandal']).values(),
 ...a.group(groups.filter(g=>g.division&&!g.mandal),['management']).values(),
 ...a.group(groups.filter(g=>g.mandal),['division','management']).values()];
for(let i=0;i<=exams.length;i++){
 const hidden=new Set(groups.filter(g=>g.values[i][0]===1));
 for(const part of partitions){
   const withheld=part.reduce((n,g)=>n+(hidden.has(g)?g.values[i][0]:0),0);
   if(withheld!==1)continue;
   const extra=part.filter(g=>!hidden.has(g)&&g.values[i][0]>1).sort((a,b)=>a.values[i][0]-b.values[i][0])[0];
   if(extra)hidden.add(extra);
 }
 for(const g of hidden)g.values[i]=null;
}
const departments=groups.map(({values,...g})=>({...g,enrolled:values[0]?.[1]??null,results:values.slice(1)}));
const publicData={departments,date,start:CONFIG.startDate,subjectOrder,roundOrder,directory,mandals,mandalStats,suppressedMandals,exams,undated,totals};
const json=JSON.stringify(publicData,null,2);
assert.ok(!roster.some(s=>json.includes(s.code)),'Private code in public data');
fs.writeFileSync(process.argv[4]||'district.json',json+'\n');
console.log(directory.length,'schools',exams.length,'exam groups',totals[0],undated);
