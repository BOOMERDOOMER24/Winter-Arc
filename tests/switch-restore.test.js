// Regression for the person-switch bug (2026-12-02): tapping another name used to merge this
// phone's data into that person's account. Now: guarded switch (confirm), push → wipe → pull;
// accounts never mix. Plus: restore my account from an earlier gist version.
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const CH='winter-arc-challenge.json',PF='winter-arc-profiles.json',PE='winter-arc-people.json';
let FILES={},VERSIONS={};
function boot(ls){
  const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#meals"});const w=dom.window;
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));w._errs=errs;
  for(const k in ls)w.localStorage.setItem(k,JSON.stringify(ls[k]));
  w.localStorage.setItem('wa-sync',JSON.stringify({token:'t',gist:'g'}));
  const files=src=>{const f={};for(const k in src)f[k]={content:src[k]};return f;};
  w.fetch=async(u,o={})=>{
    if(o.method==='PATCH'){const f=JSON.parse(o.body).files;for(const k in f)FILES[k]=f[k].content;return {ok:true,json:async()=>({})};}
    if(/\/commits/.test(u))return {ok:true,json:async()=>Object.keys(VERSIONS).map(v=>({version:v,committed_at:VERSIONS[v].at}))};
    const m=u.match(/gists\/g\/(\w+)$/);if(m)return {ok:true,json:async()=>({files:files(VERSIONS[m[1]].files)})};
    return {ok:true,json:async()=>({files:files(FILES)})};};
  w.scrollTo=()=>{};load(w,html);return w;
}
const G=(w,k)=>JSON.parse(w.localStorage.getItem(k));const J=f=>JSON.parse(FILES[f]||"{}");
const prof=n=>{const p=J(PF).profiles||{};return p["n:"+n.toLowerCase()];};
(async()=>{
  FILES[CH]=JSON.stringify({app:"winter-arc-challenge",board:{Finn:{},Deniz:{}},goal:3000,goalTs:0,goalHistory:[{from:"2026-11-30",kcal:3000,ts:0}]});
  const fin=boot({"wa-myname":"Finn","wa-meals":{"2026-12-01":{_x:[{nm:"Finn pasta",kc:3100}]}},"wa-mymeals":[{id:"f1",nm:"Finn oats",kc:900,ds:""}]});await wait(400);
  const den=boot({"wa-myname":"Deniz","wa-meals":{"2026-12-01":{_x:[{nm:"Deniz rice",kc:2600}]}},"wa-mymeals":[{id:"d1",nm:"Deniz shake",kc:500,ds:""}]});await wait(400);
  ok(prof("Finn").days["2026-12-01"].v._x[0].nm==="Finn pasta"&&prof("Deniz").days["2026-12-01"].v._x[0].nm==="Deniz rice","setup: two separate accounts");
  const d=fin.document;
  // a chip tap alone must not switch any more
  d.getElementById("pSwitch").click();
  [...d.querySelectorAll("#peopleBox [data-pid]")].find(b=>/Deniz/.test(b.textContent)).click();
  ok(G(fin,"wa-myid")==="n:finn"&&/Make this phone/.test(d.getElementById("peopleBox").textContent),"tapping Deniz only asks; nothing switched yet");
  d.getElementById("pYes").click();await wait(600);
  ok(G(fin,"wa-myid")==="n:deniz"&&G(fin,"wa-myname")==="Deniz","confirmed → this phone is Deniz");
  ok(prof("Deniz").days["2026-12-01"].v._x.map(x=>x.nm).join()==="Deniz rice","Deniz's account NOT mixed with Finn's meals");
  ok(J(CH).board.Deniz["2026-12-01"]===2600,"Deniz's board column still his own (2600)");
  ok(G(fin,"wa-meals")["2026-12-01"]._x[0].nm==="Deniz rice"&&G(fin,"wa-mymeals")[0].nm==="Deniz shake","phone now shows Deniz's data only");
  ok(prof("Finn").days["2026-12-01"].v._x[0].nm==="Finn pasta"&&J(CH).board.Finn["2026-12-01"]===3100,"Finn's account untouched");
  // log as Deniz on Finn's phone, switch back
  d.getElementById("t-meals").click();await wait(50);
  d.getElementById("pSwitch").click();[...d.querySelectorAll("#peopleBox [data-pid]")].find(b=>/Finn/.test(b.textContent)).click();d.getElementById("pYes").click();await wait(600);
  ok(G(fin,"wa-meals")["2026-12-01"]._x.map(x=>x.nm).join()==="Finn pasta"&&G(fin,"wa-mymeals")[0].nm==="Finn oats","switched back: Finn's data, nothing of Deniz left");
  // a different name in the Connect form on a phone that is someone is refused
  d.getElementById("myName").value="Deniz";d.getElementById("syncConnect").click();
  ok(G(fin,"wa-myid")==="n:finn"&&/Switch person/.test(d.getElementById("syncMsg").textContent),"Connect with another name is refused → use Switch person");
  // ---- restore from history ----
  const clean=FILES[PF],cleanBoard=FILES[CH];
  VERSIONS={v1:{at:"2026-12-02T10:00:00Z",files:{[CH]:cleanBoard,[PF]:clean}}};
  // simulate the old bug: Deniz's account got Finn's day + an extra contaminated day + a stray session
  const P=J(PF);const dz=P.profiles["n:deniz"];const T=Date.now()+5000;
  dz.days["2026-12-01"]={v:{_x:[{nm:"Finn pasta",kc:3100}]},ts:T};dz.days["2026-12-02"]={v:{_x:[{nm:"Finn kebab",kc:900}]},ts:T};
  dz.sessions={s9:{v:{id:"s9",d:"2026-12-02",t:"Finn push",ex:[{key:"x:bench",nm:"Bench",sets:[{w:60,r:5}]}]},ts:T}};
  dz.sec["wa-mymeals"]={v:[{id:"f1",nm:"Finn oats",kc:900}],ts:T};P.profiles.Deniz=dz;FILES[PF]=JSON.stringify(P);
  VERSIONS.v2={at:"2026-12-02T15:00:00Z",files:{[CH]:FILES[CH],[PF]:FILES[PF]}};
  den.document.dispatchEvent(new den.Event("visibilitychange"));await wait(500);
  ok(G(den,"wa-meals")["2026-12-01"]._x[0].nm==="Finn pasta","(simulated damage reached Deniz's phone)");
  const dd=den.document;dd.getElementById("t-stats").click();await wait(50);
  dd.getElementById("recBtn").click();await wait(300);
  const rows=[...dd.querySelectorAll("#recWrap .entry")];ok(rows.length===2,"lists 2 gist versions");
  const row=rows.find(r=>/2 Dec/.test(r.textContent)&&/1[01]:00/.test(r.textContent))||rows[rows.length-1];
  row.querySelector(".again").click();await wait(300);
  ok(/Deniz: 1 days logged/.test(row.textContent),"preview shows Deniz's state in that version");
  const go=row.querySelector(".btn");go.click();ok(go.textContent==="Sure? Tap again","restore asks to confirm");go.click();await wait(800);
  const pd=prof("Deniz");
  ok(pd.days["2026-12-01"].v._x.map(x=>x.nm).join()==="Deniz rice","restored: Deniz's day back");
  ok(JSON.stringify(pd.days["2026-12-02"].v)==="{}","contaminated day cleared (tombstone)");
  ok(pd.sessions.s9.v.del===true&&pd.sec["wa-mymeals"].v[0].nm==="Deniz shake","stray session deleted, recipes restored");
  ok(J(CH).board.Deniz["2026-12-01"]===2600&&!J(CH).board.Deniz["2026-12-02"],"board column rebuilt from restored data");
  ok(prof("Finn").days["2026-12-01"].v._x[0].nm==="Finn pasta","Finn's account untouched by Deniz's restore");
  ok(!fin._errs.length&&!den._errs.length,"no script errors "+fin._errs.concat(den._errs).join("|"));
})().catch(e=>console.log("FAIL exception "+e.stack));
