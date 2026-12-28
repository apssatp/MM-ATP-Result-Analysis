const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const date = process.argv[2];
if (!/^\d{4}-\d\d-\d\d$/.test(date) || new Date(date).toISOString().slice(0,10)!==date)
  throw Error('Pass the capture date as YYYY-MM-DD.');
const {prepare_,analytics_,CONFIG} = Function(['Config','DataService','Analytics'].map(x=>read(x+'.gs')).join('\n')+'\nreturn {prepare_,analytics_,CONFIG}')();
const data = prepare_(...JSON.parse(read('.local/snapshot.json')),date,CONFIG);
const a = analytics_(data);
const selected = data.rows.filter(x=>x.expected && x.district==='Ananthapuramu');
const totals = [];
const allowed = 'schools mandals enrolled exams coveredExams avgPresent avgAbsent submitted outstanding expected sent pending submission pendingRate complete perfect valid excluded reported appeared absent starTotal low mid high above attendance absence shine raise bloom pass'.split(' ');
for (const round of ['',...a.unique(selected,'round')]) {
  if (round && !/^Round \d+$/.test(round)) throw Error('Check round label');
  const scope=selected.filter(x=>!round||x.round===round);
  for (const subject of ['',...a.unique(scope,'subject')]) {
    if(subject && !Object.hasOwn(CONFIG.bands,subject)) throw Error('Review new subject label before publication');
    const subset=scope.filter(x=>!subject||x.subject===subject);
    const stats=a.stats(subset);
    if(!stats.schools||stats.schools<10) throw Error('Insufficient district coverage for publication');
    const aggregate={round,subject};
    for(const k of allowed){
      if(stats[k]!==null&&!Number.isFinite(stats[k])) throw Error('Unexpected value for '+k);
      aggregate[k]=stats[k];
    }
    totals.push(aggregate);
  }
}
if(!totals.length) throw Error('No district totals');
const notSubmitted = selected.filter(x=>x.status==='Not Submitted')
  .map(({school,mandal,management,subject,round})=>({school,mandal,management,subject,round}))
  .sort((a,b)=>a.mandal.localeCompare(b.mandal)||a.school.localeCompare(b.school));
if (notSubmitted.some(x=>!x.school||/\d{11}/.test(JSON.stringify(x)))) throw Error('Check the public school labels');
fs.writeFileSync('district.json',JSON.stringify({date,subjectOrder:data.subjectOrder,totals,notSubmitted},null,2)+'\n');
console.log(totals.length,'approved district summaries. Minimum schools per summary:',Math.min(...totals.map(x=>x.schools)));
