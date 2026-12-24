// node narzedzia/kadr.js wynik.jpg "<kod JS>" [szer wys q]: uruchamia grę, wykonuje kod (dostępne G,C,W,ui,THREE), zapisuje zrzut
const {open}=require('./h.js');const [,,out,code='',w=960,h=540,q='0']=process.argv;
(async()=>{const {p,close}=await open(q,+w,+h);await p.evaluate(()=>{document.querySelector('#title')?.remove();const {G}=__g;G.cine=null;G.on=true;G.god=1});
const r=await p.evaluate(`(async()=>{const {G,C,W,ui,THREE}=__g;${code}})()`);if(r!==undefined)console.log(typeof r==='string'?r:JSON.stringify(r));await p.waitForTimeout(2500);await p.screenshot({path:out,type:'jpeg',quality:85});await close()})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
