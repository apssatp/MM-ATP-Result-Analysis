function review_(te, o, rounds, subjects, managers, ranked, schools, c, d, scope) {
  const n = (x) => (x == null ? 'N/A' : x.toLocaleString('en-IN'));
  const avg = x=>x==null?'N/A':x.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const p = (x) => (x == null ? 'N/A' : x.toFixed(2) + '%');
  const list = (a, f) => (a.length ? a.map(f).join(', ') : '—');
  const worst = ranked
    .slice(-3)
    .reverse()
    .filter((x) => x.shine < d.targets.shine);
  const urgent = schools.filter((x) => x.level < 2).sort((a, b) => a.level - b.level);
  const change =
    c.improvement == null ? 'N/A' : (c.improvement > 0 ? '+' : '') + c.improvement.toFixed(2);
  const place = (x) => x.mandal + ' (' + p(x.shine) + ')';
  const t = d.targets;
  const unit =
    subjects.length > 1 || rounds.length > 1
      ? te
        ? 'విద్యార్థి పరీక్షలు'
        : 'student-assessments'
      : te
        ? 'విద్యార్థులు'
        : 'students';
  if (te)
    return [
      'మిషన్ మార్చి – 2027 | అనంతపురము జిల్లా సమీక్ష',
      scope,
      'ఎంపిక చేసిన పరిధిలో ' +
        n(o.mandals) +
        ' మండలాలు, ' +
        n(o.schools) +
        ' పాఠశాలలు ఉన్నాయి. నమోదు సంఖ్య ' +
        n(o.enrolled) +
        '.',
      'విడతల వారీ సమర్పణ శాతం — ' + list(rounds, (x) => x.round + ' ' + p(x.submission)) + '.',
      'విషయాల వారీ హాజరు — ' + list(subjects, (x) => x.subject + ' ' + p(x.attendance)) + '.',
      (d.confirmed ? 'నిర్ణయించిన పరీక్షల్లో' : 'నమోదైన పరీక్షల్లో మాత్రమే') +
        ' ' +
        n(o.expected) +
        'లో ' +
        n(o.sent) +
        ' వివరాలు అందాయి (' +
        p(o.submission) +
        '). పెండింగ్‌లో ' +
        n(o.pending) +
        '.',
      'ప్రతి పరీక్షకు సగటు హాజరు '+avg(o.avgPresent)+', సగటు గైర్హాజరు '+avg(o.avgAbsent)+'.',
      'మొత్తం ' +
        n(o.reported) +
        ' ' +
        unit +
        '. హాజరు ' +
        n(o.appeared) +
        ' (' +
        p(o.attendance) +
        '), గైర్హాజరు ' +
        n(o.absent) +
        ' (' +
        p(o.absence) +
        ').',
      'పరీక్షకు సగటు సంఖ్యలు — షైనింగ్ ' +
        n(o.high) +
        ' (' +
        p(o.shine) +
        '), రైజింగ్ ' +
        n(o.mid) +
        ' (' +
        p(o.raise) +
        '), బ్లూమింగ్ ' +
        n(o.low) +
        ' (' +
        p(o.bloom) +
        ').',
      'పది లేదా అంతకంటే ఎక్కువ మార్కుల వాటాలో మార్పు ' +
        change +
        ' శాతం పాయింట్లు. పోలికకు సరిపోలిన పాఠశాలలు ' +
        n(c.matched) +
        '. ఇది సమూహ స్థాయి పోలిక మాత్రమే.',
      'షైనింగ్ శాతంలో ముందున్న మండలాలు — ' + list(ranked.slice(0, 3), place) + '.',
      'ప్రత్యేక శ్రద్ధ అవసరమైన మండలాలు — ' + list(worst, place) + '.',
      'యాజమాన్యాల వారీ షైనింగ్ శాతం — ' + list(managers, (x) => x.management + ' ' + p(x.shine)) + '.',
      'అత్యవసర సమీక్ష అవసరమైన పాఠశాలలు ' +
        n(urgent.length) +
        '. ' +
        list(urgent.slice(0, 5), (x) => x.school) +
        '.',
      'ప్రధానోపాధ్యాయులు పెండింగ్ వివరాలను పరిశీలించాలి. మండల విద్యాధికారులు గైర్హాజరును సమీక్షించి ప్రత్యేక బోధన, అభ్యాస పరీక్షలు నిర్వహించాలి.',
      'తదుపరి విడత ప్రణాళిక లక్ష్యాలు (అధికారికం కాదు) — సమర్పణ ' +
        p(t.submission) +
        ', హాజరు ' +
        p(t.attendance) +
        ', షైనింగ్ ' +
        p(t.shine) +
        ', బ్లూమింగ్ గరిష్ఠం ' +
        p(t.bloom) +
        '.',
    ].join('\n\n');
  return [
    'Mission March – 2027 | Ananthapuramu district review',
    scope,
    'The selection covers ' +
      n(o.schools) +
      ' schools in ' +
      n(o.mandals) +
      ' Mandals. Enrolment counted once per school is ' +
      n(o.enrolled) +
      '.',
    'Submission by round — ' +
      list(
        rounds,
        (x) => x.round + ' ' + n(x.sent) + ' of ' + n(x.expected) + ' (' + p(x.submission) + ')',
      ) +
      '.',
    'Attendance by subject — ' + list(subjects, (x) => x.subject + ' ' + p(x.attendance)) + '.',
    n(o.submitted) +
      ' schools submitted at least once. Staff received ' +
      n(o.sent) +
      ' of ' +
      n(o.expected) +
      ' assessments (' +
      p(o.submission) +
      '). ' +
      (d.confirmed
        ? 'Coverage uses the configured roster and schedule.'
        : 'This rate covers recorded assessments only. Full coverage is unconfirmed.'),
    'Across '+n(o.coveredExams)+' subject exams with valid results, an average of '+avg(o.avgPresent)+' were present and '+avg(o.avgAbsent)+' absent per exam.',
    'Of ' +
      n(o.reported) +
      ' reported ' +
      unit +
      ', ' +
      n(o.appeared) +
      ' were present (' +
      p(o.attendance) +
      ') and ' +
      n(o.absent) +
      ' absent (' +
      p(o.absence) +
      '). Invalid totals excluded — ' +
      n(o.excluded) +
      '.',
    'Rounded averages per exam were as follows. Shining Stars ' +
      n(o.high) +
      ' (' +
      p(o.shine) +
      '), Raising Stars ' +
      n(o.mid) +
      ' (' +
      p(o.raise) +
      ') and Blooming Stars ' +
      n(o.low) +
      ' (' +
      p(o.bloom) +
      ').',
    c.improvement == null
      ? 'A prior-round comparison is unavailable for this selection.'
      : 'The proportion scoring 10 or above changed by ' +
        change +
        ' percentage points. There were ' +
        n(c.matched) +
        ' matching schools and ' +
        n(c.pairs) +
        ' school-subject pairs. Aggregate results cannot track individual movement.',
    'Leading Mandals by Shining share — ' + list(ranked.slice(0, 3), place) + '.',
    'Review the following Mandals below the Shining target — ' + list(worst, place) + '.',
    'Shining share by management — ' + list(managers, (x) => x.management + ' ' + p(x.shine)) + '.',
    n(urgent.length) +
      ' schools require critical or high-priority review. ' +
      list(urgent.slice(0, 5), (x) => x.school + ' (' + x.reason + ')') +
      '.',
    'Headmasters should verify ' +
      n(o.pending) +
      ' pending assessments across ' +
      n(o.outstanding) +
      ' schools. MEOs should reconcile enrolment discrepancies before the next review.',
    'Arrange attendance follow-up for absentees and targeted practice for the Blooming group. Subject teachers should review the next assessment against this baseline.',
    'Suggested planning targets for the next round (unofficial) include ' +
      p(t.submission) +
      ' submission, ' +
      p(t.attendance) +
      ' attendance, ' +
      p(t.shine) +
      ' Shining, at most ' +
      p(t.bloom) +
      ' Blooming and ' +
      p(t.pass) +
      ' scoring 10 or above.',
  ].join('\n\n');
}
