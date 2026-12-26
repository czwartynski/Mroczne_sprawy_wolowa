// każdy kadr: [setup (JS w stronie), długość s]
const H=`const [city,akc,gm]=await Promise.all([import('/city.js'),import('/akcje.js'),import('/gmachy.js')]);const O=(await import('/story.js')).O;
 for(const a of [...G.actors])if(a.film)a.kill();for(const c of [...G.cars])if(c.film)c.kill();
 const na=k=>(u,v,y=0)=>{const [x,z]=gm.uklady[k].F(u,v);return[x,y,z]};
 const ja=(x,z)=>{C.tele(x,z);G.p.path=[]};
 const akt=(o,x,z,yaw=0,pose={})=>{const a=city.npc(o,x,z,'',{ghost:1,safe:1,pose});a.x=x;a.z=z;a.yaw=yaw;a.film=1;a.script=q=>{q.v=0;q.yaw=yaw};return a};
 const idz=(a,x,z,v)=>{a.path=[[x,z]];a.script=(q,dt)=>q.path.length?q.follow(v,dt):(q.v=0)};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);const lin=(p0,p1,l0,l1,f0=45,f1=f0)=>t=>({p:mix(p0,p1,t),l:mix(l0,l1||l0,t),f:f0+(f1-f0)*t});
 const pustka=(x,z,r)=>{for(const a of [...G.actors])if(!a.film&&Math.hypot(a.x-x,a.z-z)<r)a.kill()};
 const T=(d,s,o)=>[d.wx+d.nx*o+d.nz*s,d.wz+d.nz*o-d.nx*s];
 const prosta=()=>{let b=null;const c=W.places.ratusz.door;W.nodes.forEach((n,i)=>{for(const e of n.e){if(!e.car)continue;let p=i,q=e.to,L=0;const m=W.nodes[q];const dx=m.x-n.x,dz=m.z-n.z,l=Math.hypot(dx,dz);if(l<4)continue;L=l;let pd=[dx/l,dz/l],end=m,prev=i,cur=q;for(let k=0;k<20;k++){let g=null;for(const f of W.nodes[cur].e){if(!f.car||f.to===prev)continue;const r=W.nodes[f.to],ex=r.x-W.nodes[cur].x,ez=r.z-W.nodes[cur].z,el=Math.hypot(ex,ez);if(el&&(ex*pd[0]+ez*pd[1])/el>.995){g=[f.to,el];break}}if(!g)break;prev=cur;cur=g[0];L+=g[1];end=W.nodes[cur]}const D=Math.hypot(n.x-c.wx,n.z-c.wz);if(L>90&&D<260&&(!b||L-D*.5>b.k))b={k:L-D*.5,a:[n.x,n.z],b:[end.x,end.z],L,d:[(end.x-n.x)/L,(end.z-n.z)/L]}}});return b};
 const wyscig=(typy,odst,v)=>{const S=prosta(),L=[];const yaw=Math.atan2(S.d[0],S.d[1]);for(const c of [...G.cars])if(!c.film&&c!==G.p.car&&Math.hypot(c.x-S.a[0],c.z-S.a[1])<S.L+60)c.kill();
  typy.forEach((t,i)=>{const c=new C.Car(t,S.a[0],S.a[1],yaw,{keep:1});c.film=1;c.m.userData.on=1;if(t==='mo')c.siren=1;L.push(c)});
  const poz=(c,s,b=0)=>{c.x=S.a[0]+S.d[0]*s+S.d[1]*b;c.z=S.a[1]+S.d[1]*s-S.d[0]*b;c.v=v};
  return{S,L,yaw,at:(s,b,y)=>[S.a[0]+S.d[0]*s+S.d[1]*b,y,S.a[1]+S.d[1]*s-S.d[0]*b],ust:t=>L.forEach((c,i)=>{poz(c,20+v*t-odst*i,Math.sin(t*2.1+i*2)*.9);c.yaw=yaw+Math.cos(t*2.1+i*2)*.07;c.parked=0})}};
 K.me=0;G.p.carry=false;C.setStars?.(0);
`;
const R=(x,z,cam,extra='')=>`ja(${x},${z});await 0;${extra}`;
exports.H=H;exports.S={
bank:[`C.s.t=22.6*60;const B=na('bank');const d=W.places.bank.door;const c=T(d,3,18);ja(...T(d,8,22));pustka(d.wx,d.wz,60);K.cam=lin([T(d,4.5,17)[0],1.1,T(d,4.5,17)[1]],[T(d,1.5,8)[0],1.5,T(d,1.5,8)[1]],[d.wx,6.5,d.wz],[d.wx,3.6,d.wz],58,50)`,3.4],
bank2:[`C.s.t=23*60;const B=na('bank');ja(...[0,2].map(i=>B(340,180)[i]));pustka(...[0,2].map(i=>B(340,175)[i]),50);K.cam=lin(B(331,176,2),B(338,172,2.6),B(354,167,7),0,58)`,2],
miasto:[`C.s.t=21.2*60;const r=W.places.ratusz.door;ja(r.wx,r.wz);K.cam=t=>({p:[r.wx-70+t*30,46-t*8,r.wz-95+t*30],l:[r.wx+10,10,r.wz+25],f:52})`,4],
swit:[`C.s.t=5.3*60;const r=W.places.ratusz.door;ja(r.wx,r.wz-10);K.cam=t=>({p:[r.wx+60-t*25,38,r.wz-80+t*10],l:[r.wx,14,r.wz+30],f:50})`,2.5],
pociag:[`C.s.t=22*60;const D=na('dworzec');const q=D(80.6,-656.5);ja(q[0],q[2]);akc.staje(46);K.cam=lin(D(44,-657.2,1.35),D(47.5,-657.8,1.8),D(78,-654.4,2.4),D(70,-654.4,2.2),50)`,5.5],
peron:[`C.s.t=22*60;const D=na('dworzec');akc.staje(1);const a=D(80.6,-656.9),b=D(70,-658.3);ja(a[0],a[2]);K.me=1;G.p.path=[[b[0],b[2]]];K.cam=t=>{const p=G.p;return{p:D(70.2,-658.6,1.35),l:[p.x,1.45,p.z],f:34}}`,4],
odjazd:[`C.s.t=22*60;const D=na('dworzec');const q=D(79,-660.6);ja(q[0],q[2]);akc.staje(1);K.n=0;K.tick=t=>{if(!K.n&&t>.1){K.n=1;akc.odjazd()}};K.cam=lin(D(72,-661.6,1.3),D(74,-661.2,1.6),D(90,-655,2.2),0,55)`,3],
};
for(const [n,o,sm] of [['lampa','O.lampa',0],['lewar','O.lewar',0],['stach','O.stach',0],['zenek','C.LOOKS.plaszcz',1],['halina','O.halina',1]])
 exports.S['p_'+n]=[`C.s.t=22*60;const d=W.places.ratusz.door,q=T(d,0,14);ja(q[0]+9,q[1]);pustka(q[0],q[1],30);const yaw=Math.atan2(d.nx,d.nz)+.35;akt(${o},q[0],q[1],yaw,${sm?'{smoke:1}':'{}'});const s=Math.sin(yaw-.45),c=Math.cos(yaw-.45);K.cam=t=>({p:[q[0]+s*(1.75-t*.35),1.5,q[1]+c*(1.75-t*.35)],l:[q[0],1.56,q[1]],f:34})`,1.6];
Object.assign(exports.S,{
cienie:[`C.s.t=23.5*60;const B=na('bank');ja(...[0,2].map(i=>B(343,168)[i]));pustka(...[0,2].map(i=>B(350,165)[i]),40);const E=[C.LOOKS.plaszcz,{...O.lewar,scarf:'#111'},{...O.stach,coat:'#2a2826',pants:'#1a1a1a'}].map((o,i)=>{const s=B(351.4-(i%2)*.7,154-i*1.7),e=B(351.6-(i%2)*.6,176-i*1.5);const a=akt(o,s[0],s[2]);idz(a,e[0],e[2],1.8);return a});K.cam=t=>({p:mix(B(348.2,172,1),B(348.9,170.5,1.1),t),l:[E[0].x,1.35,E[0].z],f:50})`,4],
poscig:[`C.s.t=23*60;const w=wyscig(['warszawa','mo','mo'],11,19);ja(w.S.a[0]+w.S.d[0]*50,w.S.a[1]+w.S.d[1]*50);G.p.m.visible=false;K.tick=t=>{w.ust(t);const q=w.at(40+19*t,14,0);G.p.x=q[0];G.p.z=q[2]};K.cam=(q,t)=>({p:w.at(20+19*t+7,-1.4+Math.sin(t*3)*.5,.75),l:w.at(20+19*t-8,0,1.1),f:58,r:Math.sin(t*5)*.03});return w.S.L`,3],
poscig2:[`C.s.t=23*60;const w=wyscig(['warszawa','mo','mo'],9,21);ja(w.S.a[0]+w.S.d[0]*50,w.S.a[1]+w.S.d[1]*50);K.tick=t=>{w.ust(t)};K.cam=(q,t)=>({p:w.at(56,3.2,.5),l:w.at(20+21*t,0,.9),f:50})`,2.6],
walka:[`C.s.t=22*60;const d=W.places.ratusz.door,q=T(d,-6,16);ja(...q);pustka(q[0],q[1],30);K.me=1;const yaw=Math.atan2(d.nx,d.nz)+1.57;const s=Math.sin(yaw),c=Math.cos(yaw);G.p.yaw=yaw;const z=akt(O.zbir,q[0]+s*1.05,q[1]+c*1.05,yaw+Math.PI,{fight:1});z.hp=999;z.script=(a)=>{a.v=0;a.yaw=yaw+Math.PI;if(K.ko)a.down=1};K.ko=0;K.i=-1;K.tick=t=>{G.p.yaw=yaw;G.p.x=q[0];G.p.z=q[1];G.p.st=100;const n=Math.floor(t/.42);if(t>0.05&&n>K.i&&n<3){K.i=n;G.p.cd=0;G.p.m.userData.cios=n%3;G.p.m.userData.punch=1;setTimeout(()=>0);G.bij()}if(t>1.05)K.ko=1};K.cam=t=>({p:[q[0]+s*.4+c*(2.5-t*.5),1.35,q[1]+c*.4-s*(2.5-t*.5)],l:[q[0]+s*.55,1.25-t*.25,q[1]+c*.55],f:46,r:(t-.5)*.1})`,1.9],
klub:[`C.s.t=23*60;ja(1427.5,547);K.cam=lin([1429.6,1.35,545.3],[1428.7,1.5,544.3],[1428.2,1.6,542],[1428.2,1.75,542],50,42)`,2.4],
bar:[`C.s.t=22*60;ja(1360,107);K.cam=lin([1361,1.6,108],[1359,1.6,107],[1356,1.3,101],0,60)`,2],
piwnica:[`C.s.t=1*60;ja(1405,7);const a=akt(O.lewar,1404,6.6,.9,{crouch:1}),b=akt(C.LOOKS.plaszcz,1406.6,6.9,-1,{crouch:1});K.cam=lin([1408.6,.7,9.2],[1407.6,.8,8.6],[1405,1.6,6],0,62)`,3],
sejf:[`C.s.t=1.2*60;ja(1432,5);K.cam=lin([1431.7,1.35,3.2],[1431.35,1.24,2.35],[1431.2,1.2,1.79],0,40)`,3],
skarb:[`C.s.t=1.2*60;ja(1432,5.4);const a=akt(C.LOOKS.plaszcz,1431,3.6,3.1,{});K.cam=lin([1433.8,1.9,8.2],[1432.6,1.7,7],[1431,1.3,2],0,62)`,3],
skarb2:[`C.s.t=1.2*60;ja(1432,5.4);K.cam=lin([1433,1.5,5],[1434.2,1.4,4],[1436.5,1,3],0,60)`,3],
zareba:[`C.s.t=23*60;ja(1424,165.4);for(const a of G.actors)if(Math.hypot(a.x-1424,a.z-162.4)<2&&!a.film)a.m.visible=false,a.x+=0,K.p=a;K.p?.kill();akt(O.kapitan,1424,162.45,0,{sit:1});K.cam=lin([1424.5,1.42,165.4],[1424.25,1.4,164.35],[1424,1.32,162.45],0,38)`,5],
wiezienie:[`C.s.t=23*60;const d=W.places.karny.door,q=T(d,0,20);ja(...q);K.cam=lin([T(d,10,34)[0],2,T(d,10,34)[1]],[T(d,4,28)[0],4,T(d,4,28)[1]],[d.wx,8,d.wz],0,60)`,2],
kosciol:[`C.s.t=20*60;ja(1358,368);K.cam=lin([1358,1.6,369],[1358,2.2,363],[1358,4,345],0,62)`,2],
kanal:[`C.s.t=20*60;ja(1360,507.8);K.cam=lin([1356,1.4,507.8],[1361,1.4,507.8],[1380,1.2,507.8],0,62)`,2],
dzien:[`C.s.t=13*60;const r=W.places.ratusz.door,q=T(r,5,30);ja(...q);K.cam=lin([T(r,-16,30)[0],3,T(r,-16,30)[1]],[T(r,-6,28)[0],5,T(r,-6,28)[1]],[r.wx,11,r.wz],0,62)`,2.5],
warsztat:[`C.s.t=21*60;ja(1355,166);K.cam=lin([1357,1.5,166.5],[1356,1.5,165.5],[1353,1.2,161],0,60)`,2]
});
Object.assign(exports.S,{
bank2:[`C.s.t=23*60;const B=na('bank');ja(...[0,2].map(i=>B(340,180)[i]));pustka(...[0,2].map(i=>B(340,175)[i]),50);K.cam=t=>lin(B(329,177,1.6),B(341,171.5,1.9),B(354,167,7.5),B(354,167.5,6),60,50)(1-(1-t)**2)`,3.2],
cienie:[`C.s.t=23.5*60;const B=na('bank');ja(...[0,2].map(i=>B(343,168)[i]));pustka(...[0,2].map(i=>B(350,165)[i]),40);const E=[C.LOOKS.plaszcz,{...O.lewar,scarf:'#111'},{...O.stach,coat:'#2a2826',pants:'#1a1a1a'}].map((o,i)=>{const s=B(351.4-(i%2)*.7,154-i*1.5),e=B(351.6-(i%2)*.6,182-i*1.5);const a=akt(o,s[0],s[2]);idz(a,e[0],e[2],1.7);return a});K.cam=(q,t)=>({p:B(350.1-q*.5,154+1.7*t+3.6-q*.7,1.0),l:B(351.2,154+1.7*t-.6,1.45),f:46})`,5],
walka:[exports.S.walka[0].replace('fight:1}','fight:1}').replace(/z\.script=.*?;K\.ko=0/,'z.script=a=>{a.v=0;a.yaw=yaw+Math.PI;if(K.ko)a.down=1};K.ko=0').replace('G.p.x=q[0];G.p.z=q[1];','G.p.x=q[0];G.p.z=q[1];G.p.kx=G.p.kz=0;if(!K.ko){z.x=q[0]+s*1.05;z.z=q[1]+c*1.05;}').replace(/K\.cam=.*$/,'K.cam=t=>({p:[q[0]+s*.5+c*(3.5-t*.6),1.25,q[1]+c*.5-s*(3.5-t*.6)],l:[q[0]+s*.7,1.2-t*.2,q[1]+c*.7],f:44,r:(t-.5)*.08})'),1.9],
piwnica:[`C.s.t=1*60;ja(1409.6,8.6);akt(O.lewar,1410.7,6.4,-1.2,{crouch:1});akt(C.LOOKS.plaszcz,1409.2,6.0,1.5,{});K.cam=lin([1407,1.0,9],[1407.6,1.1,8.4],[1410.2,1.2,6],0,56)`,3],
dziura:[`C.s.t=1.2*60;ja(1433,3.6);K.cam=lin([1433.2,2.2,7.6],[1434.1,1.7,6.9],[1434.6,-.2,6.15],0,56)`,2],
worki:[`C.s.t=1.2*60;ja(1431,6.5);K.cam=lin([1430.6,1.5,7.2],[1430,1.3,5],[1427.4,.75,6],[1427.4,.75,3.6],52)`,3],
p_benek:[exports.S.p_lampa[0].replace('O.lampa','O.benek'),1.6],
p_zareba:[exports.S.p_lampa[0].replace('O.lampa','O.kapitan').replace('{});const s','{smoke:1});const s'),1.6],
zima:[`C.s.t=17.2*60;const r=W.places.ratusz.door,q=T(r,5,30);ja(...q);K.sn=W.U.uSnow.value;K.tick=()=>{W.U.uSnow.value=1};K.end=()=>{W.U.uSnow.value=K.sn};K.cam=lin([T(r,-16,30)[0],3,T(r,-16,30)[1]],[T(r,-6,28)[0],5,T(r,-6,28)[1]],[r.wx,11,r.wz],0,62)`,2.5]
});
{const S=exports.S;
S.walka[0]=S.walka[0].replace(/K\.cam=t=>.*$/,"K.cam=t=>({p:[q[0]+s*.45+c*(3.9-t*.6),1.25,q[1]+c*.45-s*(3.9-t*.6)],l:[q[0]+s*.45,1.2-t*.2,q[1]+c*.45],f:44,r:(t-.5)*.08})");
S.zareba[0]=S.zareba[0].replace('[1424.25,1.4,164.35]','[1424.3,1.41,164.75]');S.zareba[1]=5.6;
for(const [k,v] of Object.entries({warsztat:1.4,bar:1.4,kosciol:1.4,kanal:1.4,zima:1.4,dzien:1.4,swit:2.2,dziura:1,sejf:3,piwnica:2.6,skarb:2.6,p_lampa:1.1,p_lewar:1.1,p_stach:1.1,p_benek:1.1,p_halina:1.1,p_zenek:1.6,bank:2.4,miasto:3.6}))S[k][1]=v;}
exports.S.bank3=["C.s.t=23*60;const B=na('bank');ja(...[0,2].map(i=>B(340,180)[i]));pustka(...[0,2].map(i=>B(340,175)[i]),50);K.cam=t=>{const e=1-(1-t)**3;return{p:mix(B(322,160,.5),B(343.5,166,2.2),e),l:mix(B(354,170,11),B(354,167.3,4.6),e),f:62-18*e,r:-.10*(1-e)}}",2.7];
exports.S.poscig3=["C.s.t=23*60;const w=wyscig(['warszawa','mo','mo'],8.5,21);ja(w.S.a[0]+w.S.d[0]*50,w.S.a[1]+w.S.d[1]*50);K.tick=t=>{w.ust(t)};K.cam=(q,t)=>({p:w.at(20+21*t+3.5-q*7,-4.6,.8),l:w.at(20+21*t-3,0,.95),f:62,r:Math.sin(t*7)*.03})",1.6];
