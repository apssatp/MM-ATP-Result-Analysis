const http = require('node:http'),
  fs = require('node:fs'),
  vm = require('node:vm');
process.chdir(__dirname);
const read = (f) => fs.readFileSync(f, 'utf8');
const source='.local/snapshot.json';
const paths = new Map();
function html() {
  const fonts = ['instrument-sans', 'noto-sans-telugu']
    .flatMap((f) =>
      [400, 500, 600, 700].map((w) => {
        const path =
          f + '-' + (f === 'instrument-sans' ? 'latin' : 'telugu') + '-' + w + '-normal.woff2';
        paths.set('/' + path, 'node_modules/@fontsource/' + f + '/files/' + path);
        return (
          '@font-face{font-family:"' +
          (f === 'instrument-sans' ? 'Instrument Sans' : 'Noto Sans Telugu') +
          '";src:url(/' +
          path +
          ');font-weight:' +
          w +
          '}'
        );
      }),
    )
    .join('');
  return read('apps-script/Index.html')
    .replace('<head>', '<head><meta name="viewport" content="width=device-width,initial-scale=1">')
    .replace(/<link .*googleapis.*>/, '<style>' + fonts + '</style>')
    .replace(/https:\/\/cdn.jsdelivr.net\/npm\/([^@]+)@[^/]+\/([^"]+)/g, (_, pkg, file) => {
      paths.set('/' + pkg + '.js', 'node_modules/' + pkg + '/' + file);
      return '/' + pkg + '.js';
    })
    .replace(/<\?!= include_\('([A-Za-z]+)'\) \?>/g, (_, f) => read(f + '.html'))
    .replace(
      '<?!= shared_() ?>',
      () =>
        '<script>' +
        read('Analytics.gs') +
        '\n' +
        read('Reports.gs') +
        `\nconst google={script:{run:{withFailureHandler(f){this.fail=f;return this},withSuccessHandler(f){this.done=f;return this},loadDashboard(force){(force?fetch('/sync',{method:'POST',headers:{'X-Dashboard-Sync':'1'}}).then(r=>{if(!r.ok)throw Error('Sheet refresh unavailable')}):Promise.resolve()).then(()=>fetch('/assessments')).then(r=>{if(!r.ok)throw Error('Snapshot unavailable');return r.text()}).then(this.done).catch(this.fail)}}}};</script>`,
    )
    .replace(
      '<div id="stamp">',
      '<small>Local preview · private snapshot</small><div id="stamp">',
    );
}
let syncing=false;
http
  .createServer((req, res) => {
    const url = req.url;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if(url==='/sync'&&req.method==='POST'&&req.headers.host==='127.0.0.1:8727'&&
       req.headers.origin==='http://127.0.0.1:8727'&&req.headers['sec-fetch-site']==='same-origin'&&
       req.headers['x-dashboard-sync']==='1'){
      if(syncing){res.writeHead(409);return res.end();}
      syncing=true;
      require('node:child_process').execFile(process.execPath,['sync-sheet.cjs','--local'],
        {windowsHide:true,timeout:120000},err=>{
          syncing=false;res.writeHead(err?503:204);res.end();
        });
      return;
    }
    if (
      req.headers.host !== '127.0.0.1:8727' ||
      req.method !== 'GET' ||
      req.headers['sec-fetch-site'] === 'cross-site'
    ) {
      res.writeHead(403);
      return res.end();
    }
    try {
      if (url === '/') {
        res.setHeader('Content-Type', 'text/html;charset=utf-8');
        return res.end(html());
      }
      if (url === '/assessments' && req.headers['sec-fetch-site'] === 'same-origin') {
        const time=fs.statSync(source).mtimeMs;
        const snapshot=JSON.parse(read(source));
        const d = vm.runInNewContext(
          read('Config.gs') +
            read('DataService.gs') +
            '\nprepare_(snapshot[0],snapshot[1],today,CONFIG)',
          { snapshot, today: new Date(Date.now()+19800000).toISOString().slice(0,10) },
        );
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ ...d, time }));
      }
      if (paths.has(url)) {
        res.setHeader('Content-Type', url.endsWith('js') ? 'text/javascript' : 'font/woff2');
        return res.end(fs.readFileSync(paths.get(url)));
      }
      res.writeHead(404);
      res.end();
    } catch (e) {
      console.error(e.message);
      res.writeHead(500);
      res.end();
    }
  })
  .listen(8727, '127.0.0.1', () => console.log('http://127.0.0.1:8727/'));
