const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const D=path.join(__dirname,'..');
const T={'.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html'};
exports.open=async(q='0',w=1280,h=720,extra={})=>{const s=http.createServer((r,o)=>{const f=path.join(D,r.url.split('?')[0]==='/'?'index.html':r.url.split('?')[0]);if(!fs.existsSync(f)){o.writeHead(404);return o.end();}o.writeHead(200,{'content-type':T[path.extname(f)]||'x'});let d=fs.readFileSync(f);if(f.endsWith('rooms.js')&&!/export (async )?function setupRooms/.test(d))d+='\nexport function setupRooms(){}';o.end(d);}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({bypassCSP:true,viewport:{width:w,height:h},...extra});
p.on('console',m=>{const t=m.text();if(m.type()==='error'||/THREE|WebGL.*rror/.test(t))console.log('['+m.type()+']',t.slice(0,1500));});p.on('pageerror',e=>console.log('PAGEERR',e.message,(e.stack||'').slice(0,700)));
await p.goto(`http://localhost:${s.address().port}/?q=${q}`);await p.waitForFunction('window.__g&&__g.G.ready',null,{timeout:45000});return{p,b,close:async()=>{await b.close();s.close();}};};
