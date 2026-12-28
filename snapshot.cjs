const fs = require('node:fs');
const XLSX = require('xlsx-js-style');
if (!process.argv[2]) throw Error('Pass a private workbook path.');
const wb = XLSX.readFile(process.argv[2], {cellDates:true});
const snapshot = ['Master',wb.Sheets['School Master']?'School Master':'List'].map(name=>{
  if(!wb.Sheets[name]) throw Error('Missing '+name);
  return XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:'',raw:true}).map(row=>
    row.map(v=>v instanceof Date? [v.getFullYear(),String(v.getMonth()+1).padStart(2,'0'),String(v.getDate()).padStart(2,'0')].join('-'):String(v)));
});
fs.mkdirSync('.local',{recursive:true});
fs.writeFileSync('.local/snapshot.json',JSON.stringify(snapshot));
console.log('Private snapshot saved. Restart the local preview.');
