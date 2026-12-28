const CONFIG = {
  id: typeof PropertiesService === 'undefined' ? null : PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'),
  zone: 'Asia/Kolkata',
  ttl: 300,
  startDate:'2026-12-01',
  // Empty arrays derive the roster from School Master and dated exams from Master. Overrides must be complete.
  eligible: [], // UDISE strings
  schedule: [], // objects with round, subject and date (YYYY-MM-DD)
  targets: { submission: 100, attendance: 98, absence: 2, shine: 60, raise: 35, bloom: 5, pass: 95 },
  risk: { criticalAttendance: 85, highAttendance: 95, criticalBloom: 30, highBloom: 15 },
  ranking: { minimumAppeared: 1, minimumCoverage: 100 },
  bands: {
    Telugu: 7,
    Hindi: 10,
    English: 13,
    Mathematics: 16,
    'Physical Science': 19,
    'Biological Science': 22,
    'Social Studies': 25,
  },
};
