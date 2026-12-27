// node narzedzia/bot.js <od> <do> [droga więzienia 0-2] [zakończenie 0-3]: sam przechodzi fabułę bez renderowania
const {open}=require('./h.js');const [,,A=0,Z=16,WAY=0,END=0]=process.argv.map(Number),SP=process.argv[6]||'cicho';
(async()=>{const {p,close}=await open('0',640,360);
const r=await p.evaluate(async([A,Z,WAY,END,SP])=>{const {G,C,W,ui}=__g,log=[];const s=()=>C.s;G.keep=1;window.__win=1;G.bot=1;G.god=1;
 const st=C.s;st.m=A;if(A>0){st.fl.started=1;for(const k of['benek','lampa'])st.crew[k]=0}if(A>1)st.fl.home=1;if(A>2){st.photos.push('kraty','alarm','drzwi','patrol');C.give('aparat')}if(A>4){st.fl.riddle=1;st.fl.zmiana=1}if(A>5){st.crew.lewar=0;C.give('przebijak')}if(A>7){st.fl.centrala=1}if(A>8)st.crew.stach=0;if(SP!=='cicho'){st.money=2000;st.fl.l_garnitur=1;C.give('pistolet');C.give('naboje',6);C.give('saperka')}if(END===4)st.town=60;if(SP==='romans'||END===5)st.fl.lidia='zna';if(A>11)st.plan={wej:'piwnica',godz:1,alarm:'centrala',sprzet:'ropa',kier:'benek',spos:SP};st.money=3000;if(A>15){st.fl.ends=['Popiół'];st.fl.wor='mlyn'}st.council={kurek:1,pliszka:1,sowa:1,gawron:1};document.querySelector('#play').click();
 
 let lastM=-1,lastO='',stuck=0,fails=0,T0=performance.now();const sl=t=>new Promise(r=>setTimeout(r,t));
 for(let i=0;i<60000&&performance.now()-T0<85000;i++){
  await sl(0);if(s().m>=Z){log.push('KONIEC '+(s().fl.ends||''));break}
  if(s().m!==lastM){lastM=s().m;log.push(`== m${lastM} t=${(performance.now()-T0)/1000|0}s`)}
  const d=document.querySelector('#dlg');
  if(d.classList.contains('on')){const who=d.querySelector('h3').textContent,O=[...d.querySelectorAll('.op')];let k=0;if(who==='Nie wyszło'){log.push('FAIL '+d.querySelector('p').textContent);if(++fails>2)break}
   if(O.length>1&&O[0].textContent.includes('furtkę'))k=WAY;if(O[0]?.textContent.includes('pięćsetkę'))k=END;if(/za rogatkę/.test(O[0]?.textContent))k=Math.min(END,3)>1?END-1:END?1:0;if(/na dworzec/.test(O[0]?.textContent))k=END%3;if(who==='Kapitan Zaręba')k=O[0].textContent.includes('Moje')?+(END===2):O.length>1?({'Rymarz':0}[d.querySelector('p').textContent.split(' ')[0]]??0):0;
   if(who==='Telefonistka Irena'&&O.length>4){k=1;const los=Math.random;Math.random=()=>.01;setTimeout(()=>{Math.random=los},250)} /* pretekst; los ustalony, bo przekupić jej się nie da */
   if(O.length>1&&who!=='Nie wyszło')log.push(`   ? ${who}: ${O.map(o=>o.textContent).join(' | ')} -> ${k}`);const e=O[k];if(e.disabled)O.find(o=>!o.disabled)?.click();else e.click();await sl(5);continue}
  if(document.querySelector('#comic').classList.contains('on')){await sl(520);document.querySelector('#comic').click();continue}
  if(ui.open){const m=[...document.querySelectorAll('.modal')].at(-1);const b=m?.querySelector('.ok')||m?.querySelector('.op:not(:disabled)')||m?.querySelector('.x');log.push('   okno: '+(m?.querySelector('h2')?.textContent));b?.click();await sl(20);continue}
  const f=G.story;for(let j=0;j<4;j++)C.tick(.05);if(!f||!f.obj)continue;const o=f.obj.replace(/\d+/g,'#');if(o!==lastO){log.push('  '+f.obj+' mk='+f.mk.length);lastO=o;stuck=0}else if(++stuck>1500){log.push('UTKNĄŁ: '+f.obj);break}
  for(const a of G.actors)if(a.kind==='guard')a.range=0;
  const q=G.spots.filter(x=>x.pri===5).at(-1),mk=f.mk[0],P=G.p;
  if(/Zagadaj|Dozorca/.test(f.obj)){const g=f.mk[0];if(g&&stuck>3)g.ko(1);continue}
  if(/Wsiad|Wsiądź|bagażniku/.test(f.obj)&&!P.car){const c=f.mk[0];C.enterCar(c);continue}
  if(/Zgub ogon/.test(f.obj)){G.actors.find(a=>a.name==='Człowiek w kapeluszu').x+=90}if(/Zgub pościg|Zgub MO/.test(f.obj)){G.seen=-99;C.setStars(0);if(!mk)continue}
  if(/Bójka/.test(f.obj)){f.mk.forEach(z=>z.ko?.(1));continue}
  if(/Aparat/.test(f.obj)){s().photos=['kraty','alarm','drzwi','patrol'];continue}
  if(/Śledź/.test(f.obj)){const t=f.mk[0],n=W.nearFree(t.x-Math.sin(t.yaw)*18,t.z-Math.cos(t.yaw)*18);C.tele(...n);P.cr=1;for(let j=0;j<8;j++)C.tick(.05);continue}
  if(/Kup |Zrób wytrych|połącz|Załóż/.test(f.obj)){if(/kombinezon/.test(f.obj)){s().fl.l_kombinezon=1;C.dress('kombinezon')}if(/rur/.test(f.obj)){C.give('przebijak')}if(/wytrych/.test(f.obj))C.give('wytrych');if(/lampy|Lampy/.test(f.obj))C.give('podsluch');if(/saperk/.test(f.obj))C.give('saperka');continue}
  if(/Zdobądź plecy/.test(f.obj)){s().council.kurek=1;s().council.pliszka=1;continue}
  if(mk&&stuck%6===2){const car=P.car;if(car&&/Wysiądź|Idź|podejdź|Stawić|Odwiedź/i.test(f.obj))C.exitCar();if(P.car&&q)C.exitCar();const wantCar=/Zawieź|Dowieź|Dojedź/.test(f.obj)&&P.car;if(wantCar){const n=W.roadPath?W.nearFree(mk.x+4,mk.z+4):0;P.car.x=n[0];P.car.z=n[1];P.x=n[0];P.z=n[1];P.car.v=0}else{if(P.car)C.exitCar();const n=mk.x>1340?[mk.x,mk.z]:W.nearFree(mk.x,mk.z);C.tele(...n)}
    for(let j=0;j<3;j++)C.tick(.05);const d2=q&&Math.hypot(q.x-P.x,q.z-P.z);if(q){if(d2<q.r)q.fn();else if(stuck>30&&stuck%30===2)log.push(`   daleko ${q.label} ${d2.toFixed(1)} r${q.r}`)}}
 }log.push('minigry: '+(window.__minis||[]).join(', '));log.push('kasa '+s().money);return log},[A,Z,WAY,END,SP]);
console.log(r.join('\n'));await close()})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
