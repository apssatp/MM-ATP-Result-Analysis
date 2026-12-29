function prepare_(master, list, today, c) {
  const str = (v) =>
      String(v ?? '')
        .trim()
        .replace(/\s+/g, ' '),
    norm = (v) => str(v).toLowerCase();
  const managementName = v => str(v).toUpperCase().replace(/\s*_\s*/g,'_');
  const schoolCode = v => str(v).replace(/\s/g,'');
  const district = (v) => (/^anant[h]?apur(am[u]?)?$/i.test(str(v)) ? 'Ananthapuramu' : str(v));
  const number = (v) => (/^-?\d+$/.test(str(v)) && Number.isSafeInteger(+v) ? +v : null);
  const date = (v) => {
    if (v instanceof Date) return Utilities.formatDate(v, c.zone, 'yyyy-MM-dd');
    const s = str(v).replace(/^(\d\d)[-/](\d\d)[-/](\d{4})$/, '$3-$2-$1');
    return /^\d{4}-\d\d-\d\d$/.test(s) &&
      isFinite(Date.parse(s)) &&
      new Date(s).toISOString().startsWith(s)
      ? s
      : '';
  };
  const header = master[0],
    bands = new Map();
  const official=norm(list[0]?.[8])==="totalstudents";
  if (
    !header ||
    !list.length ||
    [3,4,6,30].map(i=>norm(header[i])).join('|') !== 'mandal name|school code|total students|subject' ||
    !['date','exam date'].includes(norm(header[28])) ||
    !['absenties','absentees'].includes(norm(header[29])) ||
    !['management','round'].includes(norm(header[31])) ||
    norm(list[0][5]) !== 'udise code'
  )
    throw Error('Source headings changed. Verify Master and List.');
  function band(name, i) {
    if (
      !['0-9', '10-16', '17-20'].every((b, k) =>
        str(master[1][i + k])
          .replace(/\s|–/g, (x) => (x === '–' ? '-' : ''))
          .startsWith(b),
      )
    )
      return false;
    bands.set(norm(name), { name, i });
    return true;
  }
  for (const [name, i] of Object.entries(c.bands))
    if (norm(header[i]) !== norm(name) || !band(name, i)) throw Error('Check marks columns for ' + name);
  for (let i = 34; i < header.length; i++)
    if (str(header[i]) && !bands.has(norm(header[i]))) band(str(header[i]), i);
  const round = (v) => str(v).replace(/^round\s*0*(\d+)$/i, 'Round $1');
  const pair = (r, s, d) => JSON.stringify([r, s, d]),
    key = (x) => JSON.stringify([x.code, x.date, x.subject]);
  const directory = new Map(),
    schools = new Map(),
    records = new Map(),
    issues = [],
    eligible = new Set(c.eligible.map(str)),
    schedule = new Map();
  for (const a of list.slice(1)) {
    const code = schoolCode(a[5]);
    if (official && code && (number(a[8])===null || number(a[8])<0 || directory.has(code)))
      throw Error('Check School Master for duplicate codes or invalid TotalStudents values.');
    if (code)
      directory.set(code, {
        code,
        district: district(a[0]),
        mandal: str(a[2]),
        school: str(a[4]),
        management: managementName(official?a[11]:a[16] || a[7]),
        total: number(official?a[8]:a[9]),
        division: '',
      });
  }
  for (const t of c.schedule) {
    const subject = bands.get(norm(t.subject))?.name,
      id = pair(round(t.round), subject, date(t.date));
    if (!subject || !date(t.date) || !round(t.round) || schedule.has(id))
      throw Error('Invalid or duplicate schedule entry');
    if(c.startDate && date(t.date)<c.startDate)continue;
    schedule.set(id, { subject, round: round(t.round), date: date(t.date) });
  }
  const explicitSchedule = !!schedule.size;
  const autoRoster = !eligible.size;
  const undated = [];
  const issue = (x, reason, fix) => issues.push({ ...x, reason, fix });
  // One chronological round per distinct subject date, regardless of school or input order.
  const calendar=new Map(), divisions=new Map();
  const mixed=new Map();
  for(const row of master.slice(3)){
    const marked=[];
    for(const {name,i} of bands.values()){
      if([0,1,2].some(k=>Math.abs(Number(row[i+k]))>0))marked.push(name);
    }
    if(marked.length>1)mixed.set(row,marked);
  }
  if(official && autoRoster)for(const code of directory.keys())eligible.add(code);
  for(const row of master.slice(3)){
    const code=schoolCode(row[4]);
    if(!code || (eligible.size&&!eligible.has(code)))continue;
    const d=date(row[28]),subject=norm(row[30]);
    if(str(row[2]))divisions.set(norm(row[3]),str(row[2]));
    if(mixed.has(row)||!bands.has(subject)||!d||d<c.startDate)continue;
    if(!calendar.has(subject))calendar.set(subject,new Set());
    calendar.get(subject).add(d);
  }
  for(const [subject,days] of calendar)
    calendar.set(subject,new Map([...days].sort().map((d,i)=>[d,'Round '+(i+1)])));
  for(const ref of directory.values())ref.division=divisions.get(norm(ref.mandal))||'';
  master.slice(3).forEach((a, j) => {
    if (!a.slice(1).some((v) => str(v))) return;
    const code = schoolCode(a[4]),
      ref = directory.get(code),
      b = bands.get(norm(a[30]));
    const reportedManagement = managementName(norm(header[31])==='management'?a[31]:a[33]);
    const markTotal = a.slice(7,28).reduce((sum,v)=>sum+Number(v||0),0);
    const x = {
      row: j + 4,
      code,
      district: district(a[1] || ref?.district),
      division: ref?.division || str(a[2]),
      mandal: str(ref?.mandal || a[3]),
      school: str(ref?.school || a[5]),
      management: reportedManagement === ref?.management ? reportedManagement : ref?.management || reportedManagement,
      reportedManagement,
      rosterTotal:official?ref?.total:null,
      total: number(a[6]),
      date: date(a[28]),
      subject: b?.name || str(a[30]),
      round: calendar.get(norm(a[30]))?.get(date(a[28])) || 'Undated',
      absent: number(a[29]),
      eligible: eligible.has(code),
    };
    if(x.date && c.startDate && x.date<c.startDate)return;
    const check = (msg, fix) => issue(x, msg, fix);
    if(mixed.has(a)){
      issue({...x,round:'Unassigned',status:'Verify',valid:false,expected:false},
        'Multiple subjects with marks: '+mixed.get(a).join(', '),
        'Verify the subject and date in Master. Excluded from round and submission counts.');
      return;
    }
    if (!code) check('Missing school code', 'Check List F');
    else if (!ref) check('Code missing from List', 'Verify UDISE');
    if (!str(a[3])) check('Missing Mandal', 'Verify Master D');
    if(ref && norm(a[3]) && norm(a[3])!==norm(ref.mandal))check('Mandal mismatch','Verify Master D against School Master. Roster Mandal used.');
    if(ref && reportedManagement!==ref.management)check('Management mismatch','Verify Master AF against School Master. Roster management used.');
    if (!x.management) check('Missing management', 'Verify School Master L');
    if (ref && ref.total !== x.total && !schools.has(code))
      check('Roster enrolment differs', 'Compare Master G against School Master TotalStudents (' + ref.total + ')');
    if (!b) check('Invalid subject', 'Verify AE and marks headers');
    if (!x.date) check('Missing or invalid date', 'Verify AC');
    if (code) {
      const old = schools.get(code);
      if (old && old.total !== x.total)
        check('Inconsistent enrolment', 'Reconcile G with row ' + old.row);
      if (!old || old.date <= x.date) schools.set(code, x);
    }
    const examId=pair(x.round,x.subject,x.date);
    const t=schedule.get(examId);
    // Master AG4 uses the complete H:AB row, independent of attendance validation.
    const status = !str(a[0]) || !Number.isFinite(markTotal) ? 'verify' :
      markTotal===0 ? 'not submitted' : 'submitted';
    x.status =
      status === 'submitted' ? 'Submitted' : status === 'not submitted' ? 'Not Submitted' : 'Verify';
    if (x.status === 'Verify') check('Unknown submission status', 'Verify marks');
    if (t && x.date && x.date !== t.date) check('Date differs from schedule', 'Check AC and schedule');
    if (x.date > today || t?.date > today || (explicitSchedule && !t && x.date)) {
      if (x.status === 'Submitted') check('Submission outside schedule', 'Verify date and schedule');
      x.status = 'Not yet scheduled';
    }
    if (!code || !b || (official && !eligible.has(code))) return;
    if(!x.date){
      undated.push({...x,date:'Undated',expected:false,valid:false,origin:'Date missing'});
      return;
    }
    if(!explicitSchedule && x.date<=today && ((autoRoster&&!official)||eligible.has(code))){
      schedule.set(examId,{round:x.round,subject:x.subject,date:x.date});
    }
    x.origin='Recorded';
    [x.low, x.mid, x.high] = [0, 1, 2].map((k) => number(a[b.i + k]));
    const counts = [x.total, x.absent, x.low, x.mid, x.high],
      sum = x.low + x.mid + x.high;
    const unrelated = [...bands.values()].some(
      (v) => v !== b && [0, 1, 2].some((k) => str(a[v.i + k]) && +a[v.i + k] !== 0),
    );
    if (unrelated) check('Marks in unrelated columns', 'Check AE and other bands');
    if (status === 'not submitted' && (unrelated || counts.slice(2).some((n) => n)))
      check('Not Submitted with marks', 'Verify AG and marks');
    if (counts.some((n) => n < 0)) check('Negative count', 'Check G, AD and marks');
    x.valid =
      x.status === 'Submitted' &&
      counts.every((n) => n !== null && n >= 0) &&
      sum + x.absent === x.total;
    if (x.status === 'Submitted') {
      if (counts.includes(null)) check('Incomplete or non-integer counts', 'Verify all bands, G and AD');
      else {
        if (sum > x.total) check('Appeared exceeds enrolment', 'Verify marks bands');
        if (x.absent > x.total) check('Absent exceeds enrolment', 'Check AD');
        if (sum + x.absent !== x.total)
          check('Incorrect classification total', 'Reconcile appeared + absent with G');
      }
    }
    const id = key(x),
      prev = records.get(id);
    if (prev) {
      const conflict =
        prev.conflict ||
        [
          'total',
          'date',
          'status',
          'low',
          'mid',
          'high',
          'absent',
          'reportedManagement',
          'management',
          'mandal',
          'division',
          'school',
          'district',
        ].some((k) => prev[k] !== x[k]);
      check(
        (conflict ? 'Conflicting duplicate' : 'Duplicate') + ' of row ' + prev.row,
        'Verify both rows',
      );
      if (conflict) {
        prev.conflict = true;
        prev.valid = false;
        prev.status = 'Verify';
      }
    } else records.set(id, x);
  });
  // Construct the complete school x exam grid only after reading every Master row.
  if(autoRoster&&!official)for(const [code,s] of schools)if(s.district==='Ananthapuramu')eligible.add(code);
  const confirmed=!!(eligible.size&&schedule.size);
  for(const x of records.values())x.eligible=eligible.has(x.code);
  const roster=[];
  for (const code of eligible) {
    const s = official ? directory.get(code) : schools.get(code) || directory.get(code);
    if (!s) throw Error('Eligible code not found in Master or List: ' + code);
    roster.push({code,school:s.school,division:s.division,mandal:s.mandal,management:s.management,district:s.district});
    for (const t of schedule.values()) {
      const { district, division, mandal, school, management, total } = s;
      const x = {
        district,
        division,
        mandal,
        school,
        management,
        total,
        code,
        rosterTotal:official?directory.get(code)?.total:null,
        ...t,
        eligible: true,
        valid: false,
        status: t.date > today ? 'Not yet scheduled' : 'Not Submitted',
        origin: t.date>today?'Future':'Missing record',
      };
      if (!records.has(key(x))) {
        records.set(key(x), x);
        if (x.origin === 'Missing record')
          issue(x, 'Missing assessment record', 'Confirm submission for this exam date, subject and round');
      }
    }
  }
  const rows = [...records.values()];
  for (const x of rows) {
    x.expected = x.status !== 'Not yet scheduled' && x.eligible;
    x.scope = x.eligible ? 'Eligible' : 'Eligibility unconfirmed';
    if (eligible.size && !x.eligible) x.valid = false;
  }
  const lookup = new Map([...rows,...undated].filter(x=>x.row).map((x) => [x.row, x]));
  for (const q of issues) {
    const x = q.row && lookup.get(q.row);
    if (x) {
      for (const k of ['status', 'scope', 'valid', 'low', 'mid', 'high']) q[k] = x[k];
    }
  }
  return {
    rows, roster, undated,
    subjectOrder: [...bands.values()].sort((a,b)=>a.i-b.i).map(b=>b.name),
    issues,
    confirmed,
    hasRoster: !!eligible.size,
    targets: c.targets,
    risk: c.risk,
    ranking: c.ranking,
  };
}
