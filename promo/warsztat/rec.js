// silnik nagrywania: wirtualny zegar, klatka po klatce
const G0=require('path').join(__dirname,'../../');
const {open}=require(G0+'narzedzia/h.js');const fs=require('fs'),cp=require('child_process');
exports.start=async(w=720,h=1280,dpr=1)=>{
 const o=await open('2',w,h,{deviceScaleFactor:dpr});const p=o.p;
 await p.evaluate(()=>{
  document.querySelector('#title')?.remove();
  const {G,C,W,THREE}=__g;G.cine=null;G.on=true;G.god=1;G.autoQ=0;G.hold=true;G.kino=1;
  document.body.insertAdjacentHTML('beforeend','<style>body>*:not(canvas){visibility:hidden!important}</style>');
  // zatrzymaj pętlę gry: przechwyć rAF
  window.__q=[];window.requestAnimationFrame=f=>{__q.push(f);return 1};
  let T=performance.now();performance.now=()=>T;
  window.__step=ms=>{T+=ms;const L=__q;__q=[];for(const f of L)f(T)};
  // kamera
  window.__cam=null;
 });
 await p.waitForTimeout(400);
 return {...o,p};
};
exports.nagraj=async(p,name,setup,sek,fps=30,pre=12)=>{
 const d=__dirname+'/klatki/'+name;fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});
 const t0=Date.now();
 const r=await p.evaluate(`(async()=>{const {G,C,W,ui,THREE}=__g;window.K={};const S=C.S;${setup}
 })()`);if(r!==undefined)console.log(name,JSON.stringify(r));
 // K.cam(t 0..1, sek) -> {p:[x,y,z], l:[x,y,z], f}
 await p.evaluate(()=>{const {G}=__g;window.__t=0;G.cine=(cam,dt)=>{const q=K.cam(Math.max(0,Math.min(1,__t/__dur)),__t);cam.position.set(...q.p);cam.lookAt(...q.l);if(q.r)cam.rotateZ(q.r);if(Math.abs(cam.fov-(q.f||45))>.01){cam.fov=q.f||45;cam.updateProjectionMatrix()}
   if(K.me!==undefined)G.p.m.visible=!!K.me}});
 await p.evaluate(`window.__dur=${sek}`);
 for(let i=0;i<pre;i++)await p.evaluate(()=>{__step(33.34);K.tick?.(0)});
 const n=Math.round(sek*fps);
 for(let i=0;i<n;i++){
  const b=await p.evaluate(([i,fps])=>{__t=i/fps;K.tick?.(__t);__step(1000/fps);return document.querySelector('#c').toDataURL('image/jpeg',.95)},[i,fps]);
  fs.writeFileSync(d+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(b.slice(23),'base64'));
 }
 await p.evaluate(()=>{K.end?.()});
 console.log(name,n+' kl',((Date.now()-t0)/1000).toFixed(1)+'s');
};
