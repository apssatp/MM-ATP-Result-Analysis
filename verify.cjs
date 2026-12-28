const fs = require('node:fs'),
  assert = require('node:assert/strict');
const [m, l] = JSON.parse(fs.readFileSync('.local/snapshot.json'));
const api = Function(
  ['Config', 'Analytics', 'Reports', 'DataService', 'Code']
    .map((x) => fs.readFileSync(x + '.gs', 'utf8'))
    .join('\n') + '\nreturn {analytics_,prepare_,CONFIG,shared_}',
)();
const run = (a = m, options = {}) => api.prepare_(a, l, '2026-12-28', { ...api.CONFIG, ...options });
const d = run(),
  A = api.analytics_(d);
new Function(api.shared_().slice(8, -9));
const raw=m.slice(3).filter(x=>x[4]);
const roster=new Map(l.slice(1).map(x=>[x[5],x]));
const mixedRows=raw.filter(x=>new Set(x.slice(7,28).flatMap((n,i)=>Number(n)?[Math.floor(i/3)]:[])).size>1);
const inputs=raw.filter(x=>x[28]&&!mixedRows.includes(x));
assert.equal(d.issues.filter(x=>x.reason.startsWith('Multiple subjects')).length,mixedRows.length);
assert.deepEqual([...new Set(d.rows.filter(x=>x.subject==='Telugu').map(x=>x.date+' '+x.round))].sort(),['2026-12-07 Round 1','2026-12-14 Round 2','2026-12-21 Round 3']);
const bySubject=new Map();
for(const a of inputs){
 const date=a[28].split('-').reverse().join('-');
 if(!bySubject.has(a[30]))bySubject.set(a[30],new Set());
 bySubject.get(a[30]).add(date);
}
const dates=new Map();
const unique=new Map();
for(const row of inputs){
 const a=row.slice();
 const date=a[28].split('-').reverse().join('-');
 a[31]='Round '+([...bySubject.get(a[30])].sort().indexOf(date)+1);
 a[32]=a.slice(7,28).some(Number)?'Submitted':'Not Submitted';
 a[33]=roster.get(a[4])[11];
 a[3]=roster.get(a[4])[2];
 const k=[date,a[31],a[30]].join('|');
 if(!dates.has(k))dates.set(k,new Map());
 dates.get(k).set(a[4],a[32]);
 unique.set(k+'|'+a[4],a);
}
const input=[...unique.values()];
assert.equal(d.rows.length,roster.size*dates.size);
assert.equal(d.undated.length,raw.length-inputs.length-mixedRows.length);
for(const x of d.rows){
 const status=dates.get([x.date,x.round,x.subject].join('|')).get(x.code);
 assert.ok(roster.has(x.code));
 assert.equal(x.status,status||'Not Submitted');
 assert.equal(x.origin,status?'Recorded':'Missing record');
}
const totals=A.stats(d.rows);
assert.deepEqual([totals.enrolled,totals.expected,totals.sent,totals.explicit,totals.missing,totals.excluded],[19753,8300,8037,31,232,0]);
const published=require('./district.json');
assert.equal(published.directory.length,415);
const masterSum=[...roster.values()].reduce((n,r)=>n+Number(r[8]),0);
assert.ok(published.totals.every(x=>x.enrolled===masterSum));
assert.equal(published.mandals.reduce((n,x)=>n+x.enrolled,0),masterSum);
for(const [field,index] of [['code',5],['mandal',2]]){
 for(const group of A.group(d.rows,[field]).values()){
  const expected=l.slice(1).filter(r=>r[index].trim()===group[0][field]).reduce((n,r)=>n+Number(r[8]),0);
  assert.equal(A.stats(group).enrolled,expected);
 }
}
console.log('TotalStudents verified for all schools, Mandals and district selections',masterSum);
assert.equal(published.exams.length,dates.size);
assert.ok(![...roster.keys()].some(k=>JSON.stringify(published).includes(k)));
for(const e of published.exams){
 const expected=dates.get([e.date,e.round,e.subject].join('|'));
 assert.equal(e.missing.length,415-expected.size);
 assert.equal(e.explicit.length,[...expected.values()].filter(s=>s==='Not Submitted').length);
}
const validRaw=input.filter(a=>a[32]!=='Submitted'||Number(a[6])===Number(a[29])+a.slice(m[0].indexOf(a[30]),m[0].indexOf(a[30])+3).reduce((z,v)=>z+Number(v||0),0));
const validRows=d.rows.filter(x=>x.row&&(x.valid||x.status!=='Submitted'));
function verify(raw, rows) {
  const submitted = raw.filter((r) => r[32] === 'Submitted');
  const sum = (f) => submitted.reduce((s, r) => s + Number(f(r)), 0);
  const val = (i) => sum((r) => r[m[0].indexOf(r[30]) + i]);
  const [b, r, h] = [0, 1, 2].map(val),
    abs = sum((r) => r[29]),
    total = sum((r) => r[6]),
    n = total - abs;
  const s = A.stats(rows);
  const exams = new Set(submitted.map(r=>JSON.stringify([r[28],r[31],r[30]]))).size;
  assert.equal(s.coveredExams,exams);
  assert.equal(s.avgPresent,n/exams);
  assert.equal(s.avgAbsent,abs/exams);
  const latest=new Map();
  for(const row of raw){
    const date=row[28].split('-').reverse().join('');
    if(!latest.has(row[4])||latest.get(row[4]).date<=date)latest.set(row[4],{date,total:Number(roster.get(row[4])[8])});
  }
  assert.equal(s.enrolled,[...latest.values()].reduce((sum,x)=>sum+x.total,0));
  assert.equal(b + r + h, n);
  assert.equal(s.high+s.mid+s.low,s.starTotal);
  assert.ok(s.starTotal<=s.enrolled);
  for(const [v,total] of [[s.high,h],[s.mid,r],[s.low,b]]) {
    assert.ok(Number.isInteger(v));
    if(s.enrolled>=n/exams) assert.ok(Math.abs(v-total/exams)<1);
  }
  for (const [k, v] of Object.entries({
    expected: raw.length,
    sent: submitted.length,
    pending: raw.length - submitted.length,
    submission: (100 * submitted.length) / raw.length,
    pendingRate: (100 * (raw.length - submitted.length)) / raw.length,
    reported: total,
    absent: abs,
    appeared: n,
    starTotal: Math.min(s.enrolled,Math.round(n/exams)),
    attendance: (100 * n) / total,
    absence: (100 * abs) / total,
    shine: (100 * h) / n,
    bloom: (100 * b) / n,
    raise: (100 * r) / n,
    pass: (100 * (n - b)) / n,
    needPresent: Math.max(0, Math.ceil((total * 98) / 100) - n),
    needLow: Math.max(0, s.low - Math.floor((s.starTotal * 5) / 100)),
    needHigh: Math.max(0, Math.ceil((s.starTotal * 60) / 100) - s.high),
  }))
    assert.equal(s[k], v, k);
  return s;
}
verify(validRaw, validRows);
for (const k of ['round', 'subject', 'management', 'mandal', 'division']) {
  const j = { round: 31, subject: 30, management: 33, mandal: 3, division: 2 }[k];
  for (const v of A.unique(d.rows, k))
    verify(
      validRaw.filter((r) => r[j].trim() === v),
      validRows.filter((x) => x[k] === v),
    );
}
for (const x of validRows) {
  const row = m[x.row - 1],
    s = A.stats([x]);
  if (row.slice(7,28).some(Number)) {
    const i = m[0].indexOf(row[30]);
    if(s.starTotal===s.appeared)assert.deepEqual([s.low, s.mid, s.high], row.slice(i, i + 3).map(Number));
    assert.equal(s.reported, s.appeared + s.absent);
    const present=Number(row[6])-Number(row[29]);
    for(const [key,offset] of [['shine',2],['raise',1],['bloom',0]]) {
      assert.equal(s[key],present?100*Number(row[i+offset])/present:null);
    }
  } else assert.equal(s.absent, null);
}
const pair = (r) => r[4] + '/' + r[30];
const [b, a] = ['Round 1', 'Round 2'].map((r) =>
  validRaw.filter((x) => x[31] === r && x[32] === 'Submitted'),
);
const common = a.filter((x) => b.some((y) => pair(x) === pair(y)));
const c = A.compare(...['Round 1', 'Round 2'].map((r) => d.rows.filter((x) => x.round === r)));
assert.equal(c.pairs, common.length);
assert.equal(c.matched, new Set(common.map((x) => x[4])).size);
verify(
  common,
  validRows.filter(
    (x) => x.round === 'Round 2' && common.some((r) => r[4] === x.code && r[30] === x.subject),
  ),
);
const matchedBase = b.filter((x) => common.some((y) => pair(x) === pair(y)));
const prev = verify(
  matchedBase,
  validRows.filter(
    (x) => x.round === 'Round 1' && matchedBase.some((r) => r[4] === x.code && r[30] === x.subject),
  ),
);
assert.equal(prev.pass, c.before.pass);
assert.equal(c.improvement, c.after.pass - prev.pass);
const header = m.slice(0, 3),
  first = m[3],
  changed = [...first];
changed[29] = '0';
assert.equal(run([...header, first, first]).rows.length, 415);
assert.equal(run([...header, first, changed]).rows[0].status, 'Verify');
assert.equal(run([...header, changed]).rows[0].valid, false);
const scheduled = run([...header, first], {
  eligible: [first[4], m[4][4]],
  schedule: [
    { round: 'Round 1', subject: first[30], date: '2026-12-01' },
    { round: 'Round 10', subject: first[30], date: '2027-02-01' },
  ],
});
const s = api.analytics_(scheduled).stats(scheduled.rows);
assert.deepEqual([s.expected, s.missing, s.pending, s.submission], [2, 1, 1, 50]);
assert.equal(A.stats([]).attendance, null);
assert.ok(A.cmp('Round 2', 'Round 10') < 0);
console.log(
  'Verified',
  input.length,
  'assessments,',
  c.pairs,
  'matched pairs, grouped rates, date-based rounds, roster, schedule and empty states.',
);
