// node narzedzia/test_epilog.js: gratulacje, wolna gra, start dodatkowych misji u Lampy, duże wydatki, powtórka rozdziału
const {open}=require('./h.js');(async()=>{const {p,close}=await open('0',390,780);
const r=await p.evaluate(async()=>{const {G,C}=__g,{PL}=await import('./city.js'),s=C.s,sl=t=>new Promise(r=>setTimeout(r,t)),o={},cz=async(f,T=9000)=>{for(const t=performance.now();performance.now()-t<T;await sl(40)){C.tick(.05);if(f())return 1}return 0};
G.keep=1;G.god=1;s.m=16;s.fl={started:1,home:1,ends:['Popiół']};s.town=40;s.money=5000;s.t=720;document.querySelector('#play').click();
o.gratulacje=await cz(()=>/Gratulacje/.test(document.querySelector('.modal h2')?.textContent));
const b=document.querySelector('.modal .sheet');o.miesci=b?b.scrollWidth<=b.clientWidth+1:0;document.querySelector('.modal .wol')?.click();await sl(100);
o.wolna=s.fl.dalej==='wolna'&&!G.story;C.cash(-1000,'test');o.bezPodejrzen=!s.fl.pod;
const q=await cz(()=>G.spots.some(q=>q.name==='Gorące pieniądze'));o.znacznik=q;G.spots.find(q=>q.name==='Gorące pieniądze')?.fn();
o.start=await cz(()=>G.story?.title==='17. Cisza');C.cash(-1000,'test');o.podejrzenia=s.fl.pod===1;
await cz(()=>{const c=document.querySelector('#comic');if(c.classList.contains('on'))c.click();return G.story?.obj});const d=s.day;G.story?.fail('test');
o.pytanie=await cz(()=>document.querySelector('#dlg').classList.contains('on')&&/Nie wyszło/.test(document.querySelector('#dlg h3').textContent));document.querySelector('#dlg .op')?.click();
o.powtorka=await cz(()=>G.story?.obj)&&s.day===d&&!s.fl.pod&&!document.querySelector('#comic').classList.contains('on');return o});
console.log(JSON.stringify(r));const z=Object.keys(r).filter(k=>!r[k]);console.log(z.length?'BŁĄD: '+z.join(', '):'OK');await close();process.exit(z.length?1:0)})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
