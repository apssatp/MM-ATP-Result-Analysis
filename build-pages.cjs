const fs=require('node:fs');
const crypto=require('node:crypto');
const read=f=>fs.readFileSync(f,'utf8');
const runtime=['Config','DataService','Analytics','Reports'].map(f=>read(f+'.gs')).join('\n');
const template=read('apps-script/Index.html');
const app=template
  .replace('<head>',`<head>
<title>Mission March 2027 | Ananthapuramu District</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'">`)
  .replace(/<script src="https:\/\/cdn.jsdelivr.net\/npm\/([^@]+)@([^/]+)\/([^"]+)">/g,(match,pkg,version,file)=>{
    const path='node_modules/'+pkg+'/';
    if(JSON.parse(read(path+'package.json')).version!==version)throw Error('Dependency mismatch: '+pkg);
    const hash=crypto.createHash('sha384').update(fs.readFileSync(path+file)).digest('base64');
    return match.slice(0,-1)+' crossorigin="anonymous" integrity="sha384-'+hash+'">';
  })
  .replace('<body>',()=>'<body class="welcome">'+read('workbook.html'))
  .replace('<?!= shared_() ?>',()=>'<script>'+runtime+'</script>')
  .replace(/<\?!= include_\('([A-Za-z]+)'\) \?>/g,(_,f)=>read(f+'.html'))
  .replace("btn('Refresh', 'load(true)', 'refresh-cw', 'primary')","btn('Open workbook', 'by(\u005c'bookInput\u005c').click()', 'folder-open', 'primary')")
  .replace(/  google\.script\.run\s*\.withFailureHandler\(fail\)\s*\.withSuccessHandler\(\(json\) => \{/,'  readWorkbook(force).then((json) => {')
  .replace(/\}\)\s*\.loadDashboard\(force\);/,'}).catch(fail);')
  .replace('function fail(e) {', "function fail(e) { by('feedback').textContent=e.message;by('pickBook').disabled=false;")
  .replace('Refresh failed. Check spreadsheet access and deployment settings. ','Cannot open workbook. ')
  .replace('if (first) reset();','document.body.classList.remove("welcome"); if (first) reset();')
  .replace(/\nload\(\);\s*<\/script>/,'\ninitWorkbook();\n</script>')
  .replace('Refreshed ','Workbook opened ');
if(app.includes('<?!=')||app.includes('google.script.run')||!app.includes('initWorkbook();'))throw Error('Unresolved Apps Script template');
fs.writeFileSync('index.html',app);
