function analytics_(data) {
  const { targets: T, risk: R, ranking: Q } = data;
  // Reuse numeric collation across the thousands of comparisons in a report.
  const collator = typeof Intl==='undefined'?null:new Intl.Collator('en',{numeric:true});
  const cmp = (a,b) => collator?collator.compare(String(a),String(b)):String(a).localeCompare(String(b),'en',{numeric:true});
  const positions = new Map((data.subjectOrder || []).map((name,i)=>[name,i]));
  const byField = (k,a,b) => k === 'subject'
    ? (positions.get(a) ?? positions.size) - (positions.get(b) ?? positions.size) || cmp(a,b)
    : cmp(a,b);
  const byExam = (a,b) => cmp(a.round,b.round) || byField('subject',a.subject,b.subject) || cmp(a.date,b.date);
  const unique = (rows, k) => [...new Set(rows.map((x) => x[k]).filter(Boolean))].sort((a,b)=>byField(k,a,b));
  const pct = (a, b) => (b ? (100 * a) / b : null);
  const diff = (a, b) => (a == null || b == null ? null : a - b);
  const lower = (k) => ['absence', 'bloom', 'low', 'pendingRate'].includes(k);
  const gap = (v, k) =>
    v == null || T[k] == null ? null : k==='raise' ? Math.abs(v-T[k]) : Math.max(0, (lower(k) ? 1 : -1) * (v - T[k]));
  function group(rows, keys) {
    const m = new Map();
    for (const x of rows) {
      const key = JSON.stringify(keys.map((k) => x[k]));
      if (!m.has(key)) m.set(key, []);
      m.get(key).push(x);
    }
    return m;
  }
  function stats(rows) {
    const due = rows.filter((x) => x.expected),
      sent = due.filter((x) => x.status === 'Submitted'),
      valid = sent.filter((x) => x.valid);
    const pending = due.filter((x) => ['Missing', 'Not Submitted'].includes(x.status));
    const countUnique=(items,k)=>new Set(items.map(x=>x[k]).filter(Boolean)).size;
    const schools = group(due, ['code']),
      latest = [...schools.values()].map((a) => a.reduce((x, y) => (x.date > y.date ? x : y)));
    const sum = (k, a = valid) => a.reduce((n, x) => n + x[k], 0);
    const n = due.length,
      s = sent.length,
      reported = sum('total'),
      absent = sum('absent'),
      low = sum('low'),
      mid = sum('mid'),
      high = sum('high'),
      appeared = low + mid + high;
    // Each exam contributes one district (or filtered group) headcount.
    const coveredExams = group(valid, ['date','round','subject']).size;
    const o = {
      coveredExams,
      avgPresent: coveredExams ? appeared / coveredExams : null,
      avgAbsent: coveredExams ? absent / coveredExams : null,
      schools: schools.size,
      eligible: data.hasRoster
        ? countUnique(due.filter(x=>x.eligible),'code')
        : null,
      mandals: countUnique(due,'mandal'),
      enrolled:
        latest.length && latest.every((x) => (x.rosterTotal??x.total) >= 0 && (x.rosterTotal??x.total) != null)
          ? latest.reduce((n,x)=>n+(x.rosterTotal??x.total),0)
          : null,
      exams: group(sent, ['date','round','subject']).size,
      submitted: countUnique(sent,'code'),
      outstanding: countUnique(pending,'code'),
      expected: n,
      sent: s,
      explicit: pending.filter((x) => x.origin !== 'Missing record').length,
      missing: data.confirmed ? pending.filter((x) => x.origin === 'Missing record').length : null,
      pending: pending.length,
      submission: pct(s, n),
      pendingRate: pct(pending.length, n),
      complete: 0,
      perfect: 0,
      valid: valid.length,
      excluded: s - valid.length,
      reported,
      appeared,
      absent,
      low,
      mid,
      high,
      above: mid + high,
      attendance: pct(appeared, reported),
      absence: pct(absent, reported),
      shine: pct(high, appeared),
      raise: pct(mid, appeared),
      bloom: pct(low, appeared),
      pass: pct(mid + high, appeared),
      date: unique(due, 'date').at(-1) || '',
    };
    for (const a of schools.values()) {
      if (a.every((x) => x.status === 'Submitted')) o.complete++;
      if (a.every((x) => x.valid && !x.absent) && a.some((x) => x.total > 0)) o.perfect++;
    }
    // Round the category averages together so that they add up to the
    // rounded mean present. Rates above always retain their raw denominators.
    o.starTotal = coveredExams ? Math.min(o.enrolled ?? Infinity, Math.round(o.avgPresent)) : null;
    if (coveredExams) {
      const counts = [high, mid, low];
      const scaled = o.starTotal < Math.round(o.avgPresent);
      const divisor = scaled ? appeared : coveredExams;
      const parts = counts.map((n,i) => {
        const numerator = scaled ? n * o.starTotal : n;
        return {i, whole: Math.floor(numerator/divisor), remainder: numerator % divisor};
      });
      const left = o.starTotal - parts.reduce((n,x)=>n+x.whole,0);
      parts.slice().sort((a,b)=>b.remainder-a.remainder||a.i-b.i).slice(0,left).forEach(x=>x.whole++);
      [o.high,o.mid,o.low]=parts.map(x=>x.whole);
      o.above=o.high+o.mid;
    }
    o.gap = gap(o.shine, 'shine');
    o.needHigh = appeared ? Math.max(0, Math.ceil((o.starTotal * T.shine) / 100) - o.high) : null;
    o.needLow = appeared ? Math.max(0, o.low - Math.floor((o.starTotal * T.bloom) / 100)) : null;
    o.needPresent = reported ? Math.max(0, Math.ceil((reported * T.attendance) / 100) - appeared) : null;
    if (!valid.length)
      for (const k of ['reported', 'appeared', 'absent', 'low', 'mid', 'high', 'above']) o[k] = null;
    if (!n)
      for (const k of [
        'sent',
        'pending',
        'explicit',
        'missing',
        'submitted',
        'outstanding',
        'perfect',
        'complete',
        'expected',
        'schools',
        'eligible',
      ])
        o[k] = null;
    return o;
  }
  function compare(base, current, common = true) {
    const key = (x) => JSON.stringify([x.code, x.subject]);
    const keys = new Set(base.filter((x) => x.valid).map(key)),
      matched = current.filter((x) => x.valid && keys.has(key(x))),
      both = new Set(matched.map(key));
    const pick = (a) => (common ? a.filter((x) => x.valid && both.has(key(x))) : a);
    const before = stats(pick(base)),
      after = stats(pick(current));
    const change = {};
    for (const k of ['attendance', 'absence', 'shine', 'raise', 'bloom', 'pass', 'high', 'mid', 'low'])
      change[k] = diff(after[k], before[k]);
    // Submission measures the entire expected population in each period.
    change.submission = diff(stats(current).submission, stats(base).submission);
    return {
      before,
      after,
      change,
      matched: unique(matched, 'code').length,
      pairs: matched.length,
      improvement: change.pass,
      reduction: diff(before.bloom, after.bloom),
    };
  }
  function alertFor(o) {
    const a = o.attendance,
      b = o.bloom,
      s = o.shine;
    const reasons = [],
      actions = [];
    let level = 4;
    function add(n, msg, action) {
      level = Math.min(level, n);
      reasons.push(msg);
      actions.push(action);
    }
    if (o.submission === 0 && o.pending) add(0, 'Zero submission', 'HM to verify submission');
    else if (o.pending) add(2, 'Pending assessments', 'HM follow-up');
    if (a != null && a < T.attendance)
      add(
        a < R.criticalAttendance ? 0 : a < R.highAttendance ? 1 : 2,
        'Low attendance',
        'Attendance follow-up and parent counselling',
      );
    if (b != null && b > T.bloom)
      add(
        b > R.criticalBloom ? 0 : b > R.highBloom ? 1 : 2,
        'High Blooming share',
        'Special remedial teaching',
      );
    if (o.improvement != null && o.improvement < 0)
      add(1, 'Declining 10+ share', 'Subject teacher review');
    if (s != null && s < T.shine) add(2, 'Shining below target', 'Additional practice tests');
    if (level === 4 && s != null && o.submission === 100 && !o.excluded) level = 3;
    return {
      level,
      priority: ['Critical', 'High priority', 'Monitor', 'Target achieved', 'Insufficient data'][level],
      reason: reasons.join(', ') || (level === 4 ? 'Verify coverage' : 'Targets met'),
      action: actions.join(' · ') || (level === 4 ? 'Verify assessment data' : 'Maintain practice'),
      officer: level < 2 ? 'MEO / HM' : 'HM',
    };
  }
  function rank(list, k) {
    const ok = list.filter(
      (o) =>
        o[k] != null &&
        (k === 'submission'
          ? o.expected > 0
          : o.appeared >= Q.minimumAppeared && o.submission >= Q.minimumCoverage && !o.excluded),
    );
    ok.sort((a, b) => (lower(k) ? 1 : -1) * (a[k] - b[k]));
    ok.forEach((o, i) => (o.rank = i && o[k] === ok[i - 1][k] ? ok[i - 1].rank : i + 1));
    return ok;
  }
  return { unique, cmp, byField, byExam, stats, group, compare, alertFor, rank, gap, lower, diff };
}
