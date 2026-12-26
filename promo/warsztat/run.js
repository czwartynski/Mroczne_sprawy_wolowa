const r=require('./rec.js'),{H,S}=require('./shots.js');const [,,w,h,fps,mode,...L]=process.argv;
(async()=>{const o=await r.start(+w,+h);for(const n of L){try{const [c,s]=S[n];if(mode==='test')await r.nagraj(o.p,'test_'+n,H+c,s,3/s,8);else await r.nagraj(o.p,n,H+c,s,+fps,20)}catch(e){console.log('ERR',n,e.message.slice(0,300))}}await o.close();process.exit()})()
