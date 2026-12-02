// Workout mode (#8): prefill from plan + last time, −/+/type/✓, finish → wa-sessions, resume,
// wa-live stays local, sessions merge per id across devices, tombstones, lift tracker edits,
// plus shop item edit and split reorder.
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let GIST={app:"winter-arc-challenge",board:{},goal:3000,goalTs:0,goalHistory:[{from:"2026-11-30",kcal:3000,ts:0}]},PROF={app:"winter-arc-profiles",profiles:{}};
const CH='winter-arc-challenge.json',PF='winter-arc-profiles.json';
function boot(ls,opt){
  opt=opt||{};
  const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#"+(opt.tab||"today")});const w=dom.window;
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));w._errs=errs;
  for(const k in ls)w.localStorage.setItem(k,JSON.stringify(ls[k]));
  if(opt.sync){w.localStorage.setItem('wa-sync',JSON.stringify({token:'t',gist:'g'}));
    w.fetch=async(u,o={})=>{if(o.method==='PATCH'){const f=JSON.parse(o.body).files;if(f[CH])GIST=JSON.parse(f[CH].content);if(f[PF])PROF=JSON.parse(f[PF].content);return {ok:true,json:async()=>({})};}
      return {ok:true,json:async()=>({files:{[CH]:{content:JSON.stringify(GIST)},[PF]:{content:JSON.stringify(PROF)}}})};};}
  w.scrollTo=()=>{};load(w,html);return w;
}
const G=(w,k)=>JSON.parse(w.localStorage.getItem(k));
const split=[{t:"Push",ex:[{nm:"Bench",rx:"3 × 6–8",note:""},{nm:"Dips",rx:"2–3 sets",note:""}]},{t:"Pull",ex:[{nm:"Row",rx:"4x10",note:""}]}];
(async()=>{
  // parser
  let w=boot({"wa-myname":"Finn","wa-profile":{split,shop:[{id:"s1",nm:"Milk",pr:"1€"}]}});await wait(100);
  const cases=[["3 × 6–8",3],["3x8",3],["2–3 sets",2],["3 × 10–15/side",3],["AMRAP",3],["5x5",5]];
  ok(cases.every(c=>w.parseSets(c[0])===c[1]),"parseSets: "+cases.map(c=>c[0]+"→"+w.parseSets(c[0])).join(", "));
  ok(w.parseReps("3 × 6–8")===6&&w.parseReps("4x10")===10&&w.parseReps("2–3 sets")===8,"parseReps lower bound / default 8");
  // start: prefilled from the plan (no history yet)
  const d=w.document,q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)];
  q("#woStart").click();
  ok(!q("#woLive").hidden&&q("#woNext").hidden,"Start workout shows the live card");
  ok(qa("#woLive .wo-ex").length===2,"2 exercises from Day 1");
  ok(qa("#woLive .wo-ex")[0].querySelectorAll(".wo-set").length===3&&qa("#woLive .wo-ex")[1].querySelectorAll(".wo-set").length===2,"sets from plan (3 and 2)");
  ok(qa('#woLive .wo-in[data-f="r"]')[0].value==="6","reps prefilled from plan (6)");
  // -/+ and typing and done
  const btn=(a,e,s)=>q(`#woLive [data-a="${a}"]`+(e!=null?`[data-e="${e}"]`:"")+(s!=null?`[data-s="${s}"]`:"")).click();
  const inp=q('#woLive .wo-in[data-f="w"][data-e="0"][data-s="0"]');inp.value="60";inp.dispatchEvent(new w.Event("change",{bubbles:true}));
  btn("w+",0,0);btn("w+",0,0);btn("r+",0,0);btn("ok",0,0);
  btn("w-",0,1);btn("ok",0,1);
  ok(G(w,"wa-live").ex[0].sets[0].w===65&&G(w,"wa-live").ex[0].sets[0].r===7&&G(w,"wa-live").ex[0].sets[0].done,"typed 60, +2.5 ×2 = 65 kg, reps 7, done");
  ok(G(w,"wa-live").ex[0].sets[1].w===0,"− never goes below 0");
  btn("addset",1);ok(G(w,"wa-live").ex[1].sets.length===3,"+ set");
  q("#woExName").value="Curl";btn("addex");ok(G(w,"wa-live").ex[2].nm==="Curl","+ exercise");
  btn("rmex",2);ok(G(w,"wa-live").ex.length===2,"remove exercise");
  // resume after reload
  const live=G(w,"wa-live");
  w=boot({"wa-myname":"Finn","wa-profile":{split,shop:[{id:"s1",nm:"Milk",pr:"1€"}]},"wa-live":live});await wait(100);
  ok(!w.document.querySelector("#woLive").hidden&&G(w,"wa-live").ex[0].sets[0].w===65,"session survives a reload");
  // finish
  const d2=w.document;d2.querySelector('#woLive [data-a="finish"]').click();
  const ss=Object.values(G(w,"wa-sessions"));
  ok(ss.length===1&&ss[0].t==="Push"&&ss[0].ex.length===1&&ss[0].ex[0].sets.length===2,"finish keeps only ✓ sets (Bench 2 sets, Dips dropped)");
  ok(!w.localStorage.getItem("wa-live")&&+G(w,"wa-rot")===1,"live cleared, rotation advanced to Day 2");
  ok(G(w,"wa-liftnames")["x:bench"]==="Bench","lift name stored");
  // next Push prefills from last time
  w.localStorage.setItem("wa-rot","0");w.document.getElementById("t-today").click();d2.querySelector("#woStart").click();
  ok(d2.querySelector('#woLive .wo-in[data-f="w"][data-e="0"][data-s="0"]').value==="65"&&d2.querySelector('#woLive .wo-in[data-f="w"][data-e="0"][data-s="2"]').value==="0","prefill from last time (65, 0, and last set repeated for extra sets)");
  d2.querySelector('#woLive [data-a="discard"]').click();ok(!w.localStorage.getItem("wa-live"),"discard");
  d2.querySelector("#woStart").click();d2.querySelector('#woLive [data-a="finish"]').click();
  ok(/Tick/.test(d2.querySelector("#woMsg").textContent)&&Object.keys(G(w,"wa-sessions")).length===1,"finish with no ✓ is refused");
  d2.querySelector('#woLive [data-a="discard"]').click();
  // lift tracker reads sessions + manual, edit + delete
  w.localStorage.setItem("wa-lifts",JSON.stringify({"x:bench":[{d:"2026-11-01",w:50,r:5}]}));
  d2.getElementById("t-stats").click();await wait(50);
  d2.getElementById("liftSel").value="x:bench";d2.getElementById("liftSel").dispatchEvent(new w.Event("change"));
  ok(d2.querySelectorAll("#liftEntries .entry").length===3,"lift tracker: 2 session sets + 1 manual");
  d2.querySelector("#liftEntries .le-open").click();
  d2.querySelector("#liftEntries .le-w").value="67.5";d2.querySelector('#liftEntries [data-le="save"]').click();
  ok(Object.values(G(w,"wa-sessions"))[0].ex[0].sets.some(s=>s.w===67.5),"editing a session set edits the session");
  [...d2.querySelectorAll("#liftEntries .le-open")].pop().click();d2.querySelector('#liftEntries [data-le="del"]').click();
  ok(G(w,"wa-lifts")["x:bench"].length===0,"deleting the old manual set");
  ok(d2.querySelectorAll("#woHist .entry").length===1,"Workouts list shows the session");
  // shop edit + split reorder
  d2.getElementById("t-shop").click();await wait(30);
  [...d2.querySelectorAll("#shList button")].find(b=>b.textContent==="✎").click();
  const si=d2.querySelectorAll("#shList input.tx");si[0].value="Milk 6×1L";si[1].value="6.60";d2.querySelector("#shList .btn").click();
  ok(G(w,"wa-profile").shop[0].nm==="Milk 6×1L"&&G(w,"wa-profile").shop[0].pr==="6.60","shop item edited in place");
  d2.getElementById("t-train").click();d2.getElementById("trEdit").click();
  [...d2.querySelectorAll('#trDays .mvb')].find(b=>/exercise down/.test(b.getAttribute("aria-label"))).click();
  [...d2.querySelectorAll('#trDays .mvb')].find(b=>/day down/.test(b.getAttribute("aria-label"))).click();
  d2.getElementById("trSave").click();
  const sp=G(w,"wa-profile").split;
  ok(sp[0].t==="Pull"&&sp[1].t==="Push"&&sp[1].ex[0].nm==="Dips","reorder days and exercises");
  ok(!w._errs.length,"no script errors (device 1) "+w._errs.join("|"));
  // sync: two devices finish different sessions → both kept; wa-live never synced; tombstone propagates
  const sA={wA:{id:"wA",d:"2026-12-01",t:"Push",ex:[{key:"x:bench",nm:"Bench",sets:[{w:60,r:5}]}]}};
  const a=boot({"wa-myname":"Finn","wa-sessions":sA,"wa-live":{id:"wL",d:"x",t:"x",ex:[]}},{sync:true});await wait(400);
  const b=boot({"wa-myname":"Finn","wa-sessions":{wB:{id:"wB",d:"2026-12-02",t:"Pull",ex:[{key:"x:row",nm:"Row",sets:[{w:40,r:10}]}]}}},{sync:true});await wait(400);
  a.document.dispatchEvent(new a.Event("visibilitychange"));await wait(400);
  ok(PROF.profiles.Finn.sessions.wA&&PROF.profiles.Finn.sessions.wB,"gist keeps both devices' sessions (per-session merge)");
  ok(G(a,"wa-sessions").wB&&G(b,"wa-sessions").wA,"each device received the other's session");
  ok(!JSON.stringify(PROF).includes("wL"),"wa-live is not synced");
  b.deleteSession("wA");await wait(1300);
  a.document.dispatchEvent(new a.Event("visibilitychange"));await wait(400);
  ok(G(a,"wa-sessions").wA.del===true&&a.sessionsList().length===1,"delete (tombstone) reaches the other device");
  ok(!a._errs.length&&!b._errs.length,"no script errors (sync)");
})().catch(e=>console.log("FAIL exception "+e.stack));
