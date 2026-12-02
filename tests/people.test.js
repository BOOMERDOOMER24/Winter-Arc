// People list + account ids (#5): seed from board, auto id by name, profiles under id + legacy name
// mirror, fresh phone picks its name (read-only until then), typo checks, legacy profile merge.
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const CH='winter-arc-challenge.json',PF='winter-arc-profiles.json',PE='winter-arc-people.json';
let FILES={},patches=0;
function boot(ls,sync){
  const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#meals"});const w=dom.window;
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));w._errs=errs;
  for(const k in ls)w.localStorage.setItem(k,JSON.stringify(ls[k]));
  if(sync!==false)w.localStorage.setItem('wa-sync',JSON.stringify({token:'t',gist:'g'}));
  w.fetch=async(u,o={})=>{if(o.method==='PATCH'){patches++;const f=JSON.parse(o.body).files;for(const k in f)FILES[k]=f[k].content;return {ok:true,json:async()=>({})};}
    const files={};for(const k in FILES)files[k]={content:FILES[k]};return {ok:true,json:async()=>({files})};};
  w.scrollTo=()=>{};load(w,html);return w;
}
const G=(w,k)=>JSON.parse(w.localStorage.getItem(k));const J=f=>JSON.parse(FILES[f]||"{}");
(async()=>{
  FILES[CH]=JSON.stringify({app:"winter-arc-challenge",board:{Thom:{"2026-12-01":3100},Finn:{}},goal:3000,goalTs:0,goalHistory:[{from:"2026-11-30",kcal:3000,ts:0}]});
  // an old-version phone of Finn left a legacy profile under his name
  FILES[PF]=JSON.stringify({app:"winter-arc-profiles",profiles:{Finn:{v:1,sec:{"wa-weights":{v:[{d:"2026-12-01",w:65}],ts:50}},days:{"2026-12-01":{v:{_x:[{nm:"Pasta",kc:3000}]},ts:50}}}}});
  const f=boot({"wa-myname":"finn","wa-mymeals":[{id:"m1",nm:"Oats",kc:900,ds:""}]});await wait(500);
  const pe=J(PE).people||{};
  ok(pe["n:thom"]&&pe["n:finn"]&&Object.keys(pe).length===2,"people seeded from the board (deterministic ids, no duplicate for 'finn')");
  ok(G(f,"wa-myid")==="n:finn"&&G(f,"wa-myname")==="Finn","existing user gets an id automatically; name case fixed to 'Finn'");
  const pr=J(PF).profiles;
  ok(pr["n:finn"]&&pr["Finn"]&&JSON.stringify(pr["n:finn"].sec)===JSON.stringify(pr["Finn"].sec),"profile written under id + mirrored under name (old clients)");
  ok(G(f,"wa-weights")[0].w===65&&G(f,"wa-meals")["2026-12-01"]._x[0].nm==="Pasta","legacy name-keyed profile merged into my data");
  ok(!J(CH).board.finn&&J(CH).board.Finn,"board key stays the canonical name");
  // fresh phone: no name → connects read-only, shows people, picks Finn
  patches=0;
  const n=boot({},false);await wait(50);const d=n.document;
  d.getElementById("ghToken").value="t";d.getElementById("ghGist").value="g";d.getElementById("syncConnect").click();await wait(500);
  ok(patches===0,"fresh phone without a name writes nothing");
  const chips=[...d.querySelectorAll("#peopleBox [data-pid]")].map(b=>b.textContent);
  ok(chips.join()==="Finn,Thom","Who are you? shows Finn, Thom");
  [...d.querySelectorAll("#peopleBox [data-pid]")].find(b=>/Finn/.test(b.textContent)).click();await wait(500);
  ok(G(n,"wa-myid")==="n:finn"&&G(n,"wa-myname")==="Finn","tap Finn → this phone is Finn");
  ok(G(n,"wa-mymeals")&&G(n,"wa-mymeals")[0].nm==="Oats"&&G(n,"wa-weights")[0].w===65,"Finn's account restored on the new phone");
  ok(!J(CH).board.You&&!J(PF).profiles.You,"no 'You' column or profile was ever written");
  // typo checks
  const add=v=>{d.getElementById("pAddName").value=v;d.getElementById("pAdd").click();};
  add("finn");ok(/already in the list/.test(d.getElementById("syncMsg").textContent),"'finn' → already in the list");
  add("Fin");ok(!d.getElementById("pAsk").hidden&&/Did you mean "Finn"/.test(d.getElementById("pAsk").textContent),"'Fin' → Did you mean Finn?");
  add("Tom");ok(/Did you mean "Thom"/.test(d.getElementById("pAsk").textContent),"'Tom' → Did you mean Thom? (never auto-merged)");
  d.getElementById("pForce").click();await wait(1300);
  ok(Object.values(J(PE).people).some(p=>p.name==="Tom"),"'No, add new' adds Tom as a separate person");
  add("Deniz");await wait(1300);
  ok(Object.values(J(PE).people).some(p=>p.name==="Deniz")&&[...d.querySelectorAll("#peopleBox [data-pid]")].length===4,"add Deniz → list of 4");
  // the first phone receives the new people
  f.document.dispatchEvent(new f.Event("visibilitychange"));await wait(500);
  ok(f.peopleList().length===4,"other phone gets the new people");
  ok(!f._errs.length&&!n._errs.length,"no script errors "+f._errs.concat(n._errs).join("|"));
})().catch(e=>console.log("FAIL exception "+e.stack));
