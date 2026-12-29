// Cloud builds publish only public-site. Local snapshots stay in .local.
const fs=require('node:fs'),{execFileSync}=require('node:child_process'),XLSX=require('xlsx-js-style');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const json=f=>JSON.parse(read(f));
const files=['district.json','index.html'];
const source='.local/snapshot.json',candidate='.local/sync-input.json',output='.local/sync-data.json',html='.local/sync-page.html';
const date=new Date(Date.now()+19800000).toISOString().slice(0,10);
const repo='https://github.com/apssatp/MM-ATP-Result-Analysis.git';
const cloud=process.argv.includes('--cloud');
const local=process.argv.includes('--local');
const apply=!cloud&&!local&&process.argv.includes('--publish');
fs.mkdirSync('.local',{recursive:true});
const status='.local/sync-status.json',pending='.local/sync-commit';
let step='initializing';
function log(result,details={}){
 const report={checked:new Date().toISOString(),result,...details};
 if(apply||local)fs.writeFileSync(status,JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
}
function guard(ok,message){if(!ok){step=message;throw Error(message)}}
const opts={windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:60000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}};
function git(...args){
 return execFileSync('git',['-c','safe.directory='+__dirname.replaceAll('\\','/'),'-c','credential.interactive=false',...args],opts).toString().trim();
}
function replace(path,content){
 fs.writeFileSync(path+'.sync-tmp',content);
 fs.renameSync(path+'.sync-tmp',path);
}
function parse(buffer){
 const names=['Master','School Master'];
 const book=XLSX.read(buffer,{type:'buffer',sheets:names,cellFormula:false,cellHTML:false});
 return names.map((name,i)=>{
   guard(book.Sheets[name],'Source tab missing');
   const rows=XLSX.utils.sheet_to_json(book.Sheets[name],{header:1,raw:true,defval:''});
   while(rows.length&&!rows.at(-1).some(v=>v!==''))rows.pop();
   return rows.map((row,n)=>{
     if(!i&&n>=3&&typeof row[28]==='number'){
       const day=XLSX.SSF.parse_date_code(row[28]);
       guard(day,'Invalid exam date');
       row[28]=[String(day.d).padStart(2,'0'),String(day.m).padStart(2,'0'),day.y].join('-');
     }
     return row.map(String);
   });
 });
}
function pushPending(){
 if(!fs.existsSync(pending))return;
 step='retrying GitHub publication';
 const sha=read(pending).trim();
 guard(sha===git('rev-parse','HEAD'),'Review pending dashboard commit');
 git('push','origin',sha+':refs/heads/main');
 fs.unlinkSync(pending);
}
async function main(){
 if(apply){
   step='checking dashboard repository';
   guard(git('branch','--show-current')==='main'&&git('remote','get-url','--push','origin')===repo,'Unexpected branch or remote');
   pushPending();
 }
 step='reading private sheet configuration';
 const id=(cloud ? process.env.MISSION_MARCH_SHEET_ID||'' : read('.local/sheet-id')).trim();
 delete process.env.MISSION_MARCH_SHEET_ID;
 delete opts.env.MISSION_MARCH_SHEET_ID;
 guard(/^[a-zA-Z0-9_-]+$/.test(id),'Invalid spreadsheet configuration');
 step='downloading Google Sheets export';
 const res=await fetch('https://docs.google.com/spreadsheets/d/'+id+'/export?format=xlsx',{cache:'no-store',signal:AbortSignal.timeout(45000)});
 guard(res.ok&&res.headers.get('content-type')?.includes('spreadsheetml.sheet'),'Sheet unavailable or access changed');
 step='validating workbook';
 const input=parse(Buffer.from(await res.arrayBuffer()));
 const master=input[0].slice(3).filter(r=>r[4]);
 const roster=new Set(input[1].slice(1).map(r=>r[5].replace(/\s/g,'')).filter(Boolean));
 let previous=json('district.json');
 if(cloud&&process.env.GITHUB_ACTIONS==='true'){
   step='checking published dashboard';
   const live=await fetch('https://apssatp.github.io/MM-ATP-Result-Analysis/district.json?run='+process.env.GITHUB_RUN_ID,{signal:AbortSignal.timeout(20000)});
   guard(live.ok,'Could not verify current release');
   const published=await live.json();
   guard(Array.isArray(published.exams)&&published.directory.length===previous.directory.length,'Unexpected live roster');
   previous=published;
 }
 guard(roster.size===previous.directory.length&&master.length>0,'Review roster size or empty workbook');
 guard(master.every(r=>roster.has(r[4].replace(/\s/g,''))&&(!r[28]||previous.subjectOrder.includes(r[30]))),'Review school codes or incomplete subject formulas');
 step='building privacy-filtered district totals';
 fs.writeFileSync(candidate,JSON.stringify(input));
 execFileSync(process.execPath,['district.cjs',date,candidate,output],opts);
 const next=json(output);
 guard(JSON.stringify(previous.directory)===JSON.stringify(next.directory)&&JSON.stringify(previous.subjectOrder)===JSON.stringify(next.subjectOrder),'Review changed school directory or subjects');
 guard(previous.exams.every(old=>next.exams.some(e=>e.date===old.date&&e.subject===old.subject)),'Review removed exam dates');
 guard(next.exams.length>0&&next.totals[0].expected===next.exams.length*roster.size,'Invalid exam coverage');
 guard(!read(output).includes(id),'Unexpected source reference');
 const changed=!previous.updatedAt||JSON.stringify({...previous,date,checkedAt:undefined,updatedAt:undefined})!==JSON.stringify(next);
 const info={rows:master.length,schools:roster.size,exams:next.exams.length,submitted:next.totals[0].sent,pending:next.totals[0].pending};
 if(cloud){
   const deploy=changed||process.env.GITHUB_EVENT_NAME!=='schedule';
   if(deploy){
     step='building public site';
     next.checkedAt=new Date().toISOString();
     next.updatedAt=changed?next.checkedAt:previous.updatedAt;
     if(!changed)next.date=previous.date;
     fs.mkdirSync('public-site',{recursive:true});
     guard(fs.readdirSync('public-site').every(name=>files.includes(name)),'Unexpected site files');
     fs.writeFileSync('public-site/district.json',JSON.stringify(next,null,2)+'\n');
     execFileSync(process.execPath,['build-pages.cjs','public-site/district.json','public-site/index.html'],opts);
     const built=read('public-site/index.html');
     guard(!built.includes(id)&&built.includes('districtSnapshot')&&!Array.from(roster).some(code=>built.includes(code)),'Unexpected private data in build');
   }
   if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'deploy='+deploy+'\n');
   return log(deploy?'ready for Pages':'unchanged',info);
 }
 if(local){
   if(!fs.existsSync(source)||read(source)!==read(candidate))replace(source,read(candidate));
   return log('private preview updated',info);
 }
 if(!apply)return log(changed?'changes ready':'unchanged',info);
 if(read(source)!==read(candidate))replace(source,read(candidate));
 if(!changed)return log('unchanged',info);
 step='checking for local or remote edits';
 guard(!git('status','--porcelain','--untracked-files=no'),'Local edits pending, will retry');
 const head=git('rev-parse','HEAD');
 guard(git('ls-remote','origin','refs/heads/main').split(/\s/)[0]===head,'Local and remote main differ');
 step='building dashboard';
 next.updatedAt=new Date().toISOString();
 fs.writeFileSync(output,JSON.stringify(next,null,2)+'\n');
 execFileSync(process.execPath,['build-pages.cjs',output,html],opts);
 guard(!read(html).includes(id)&&read(html).includes('districtSnapshot'),'Invalid dashboard build');
 guard(git('rev-parse','HEAD')===head&&!git('status','--porcelain','--untracked-files=no'),'Project edited during refresh');
 step='committing approved dashboard files';
 replace(files[0],read(output));replace(files[1],read(html));
 git('commit','--only','-m','Refresh district assessment summaries '+date,'--',...files);
 fs.writeFileSync(pending,git('rev-parse','HEAD'));
 pushPending();
 log('published',info);
}
main().catch(()=>{log('failed',{step});process.exitCode=1});
