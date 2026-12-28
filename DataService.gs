function prepare_(master, list, today, c) {
  const str = (v) =>
      String(v ?? '')
        .trim()
        .replace(/\s+/g, ' '),
    norm = (v) => str(v).toLowerCase();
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
  if (
    !header ||
    !list.length ||
    [4, 6, 28, 29, 30, 31, 32, 33].map((i) => norm(header[i])).join('|') !==
      'school code|total students|date|absenties|subject|round|submitted / not submitted|management' ||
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
  const pair = (r, s) => JSON.stringify([r, s]),
    key = (x) => JSON.stringify([x.code, x.round, x.subject]);
  const directory = new Map(),
    schools = new Map(),
    records = new Map(),
    issues = [],
    eligible = new Set(c.eligible.map(str)),
    schedule = new Map();
  for (const a of list.slice(1)) {
    const code = str(a[5]);
    if (code)
      directory.set(code, {
        code,
        district: district(a[0]),
        mandal: str(a[2]),
        school: str(a[4]),
        management: str(a[16] || a[7]),
        total: number(a[9]),
        division: '',
      });
  }
  for (const t of c.schedule) {
    const subject = bands.get(norm(t.subject))?.name,
      id = pair(round(t.round), subject);
    if (!subject || !date(t.date) || !round(t.round) || schedule.has(id))
      throw Error('Invalid or duplicate schedule entry');
    schedule.set(id, { subject, round: round(t.round), date: date(t.date) });
  }
  const confirmed = !!(eligible.size && schedule.size);
  const issue = (x, reason, fix) => issues.push({ ...x, reason, fix });
  master.slice(3).forEach((a, j) => {
    if (!a.slice(1).some((v) => str(v))) return;
    const code = str(a[4]),
      ref = directory.get(code),
      b = bands.get(norm(a[30]));
    const x = {
      row: j + 4,
      code,
      district: district(a[1] || ref?.district),
      division: str(a[2]),
      mandal: str(a[3] || ref?.mandal),
      school: str(a[5] || ref?.school),
      management: str(a[33] || ref?.management),
      total: number(a[6]),
      date: date(a[28]),
      subject: b?.name || str(a[30]),
      round: round(a[31]),
      absent: number(a[29]),
      eligible: eligible.has(code),
    };
    const check = (msg, fix) => issue(x, msg, fix);
    if (!code) check('Missing school code', 'Check List F');
    else if (!ref) check('Code missing from List', 'Verify UDISE');
    if (!str(a[3])) check('Missing Mandal', 'Verify Master D');
    if (!str(a[33])) check('Missing management', 'Verify Master AH');
    if (ref && ref.total !== x.total && !schools.has(code))
      check('List enrolment differs (school check)', 'Verify cohort in List J (' + ref.total + ')');
    if (!b) check('Invalid subject', 'Verify AE and marks headers');
    if (!x.round) check('Missing round', 'Verify AF');
    if (!x.date) check('Missing or invalid date', 'Verify AC');
    if (code) {
      const old = schools.get(code);
      if (old && old.total !== x.total)
        check('Inconsistent enrolment', 'Reconcile G with row ' + old.row);
      if (!old || old.date <= x.date) schools.set(code, x);
    }
    const t = schedule.get(pair(x.round, x.subject));
    const status = norm(a[32]);
    x.status =
      status === 'submitted' ? 'Submitted' : status === 'not submitted' ? 'Not Submitted' : 'Verify';
    if (x.status === 'Verify') check('Unknown submission status', 'Verify AG');
    if (t && x.date && x.date !== t.date) check('Date differs from schedule', 'Check AC and schedule');
    if (x.date > today || t?.date > today || (schedule.size && !t)) {
      if (x.status === 'Submitted') check('Submission outside schedule', 'Verify date and schedule');
      x.status = 'Not yet scheduled';
    }
    if (!code || !x.round || !b) return;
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
  for (const code of eligible) {
    const s = schools.get(code) || directory.get(code);
    if (!s) throw Error('Eligible code not found in Master or List: ' + code);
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
        ...t,
        eligible: true,
        valid: false,
        status: t.date > today ? 'Not yet scheduled' : 'Missing',
      };
      if (!records.has(key(x))) {
        records.set(key(x), x);
        if (x.status === 'Missing')
          issue(x, 'Missing scheduled assessment', 'Confirm school submission');
      }
    }
  }
  const rows = [...records.values()];
  for (const x of rows) {
    x.expected = x.status !== 'Not yet scheduled' && (!eligible.size || x.eligible);
    x.scope = x.eligible ? 'Eligible' : 'Eligibility unconfirmed';
    if (eligible.size && !x.eligible) x.valid = false;
  }
  const lookup = new Map(rows.map((x) => [x.row, x]));
  for (const q of issues) {
    const x = q.row && lookup.get(q.row);
    if (x) {
      for (const k of ['status', 'scope', 'valid', 'low', 'mid', 'high']) q[k] = x[k];
    }
  }
  return {
    rows,
    subjectOrder: [...bands.values()].sort((a,b)=>a.i-b.i).map(b=>b.name),
    issues,
    confirmed,
    hasRoster: !!eligible.size,
    targets: c.targets,
    risk: c.risk,
    ranking: c.ranking,
  };
}
