// Shared libraries (#7): own gist file, merge by id (newest wins), tombstones + prune,
// share recipe/workout, picker shows shared meals, copy into my recipes/split, view others.
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const CH='winter-arc-challenge.json',PF='winter-arc-profiles.json',LB='winter-arc-library.json';
let FILES={},patches=[];
function boot(ls,tab){
  const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#"+(tab||"today")});const w=dom.window;
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));w._errs=errs;
  for(const k in ls)w.localStorage.setItem(k,JSON.stringify(ls[k]));
  w.localStorage.setItem('wa-sync',JSON.stringify({token:'t',gist:'g'}));
  w.fetch=async(u,o={})=>{if(o.method==='PATCH'){const f=JSON.parse(o.body).files;patches.push(Object.keys(f));for(const k in f)FILES[k]=f[k].content;return {ok:true,json:async()=>({})};}
    const files={};for(const k in FILES)files[k]={content:FILES[k]};return {ok:true,json:async()=>({files})};};
  w.scrollTo=()=>{};load(w,html);return w;
}
const G=(w,k)=>JSON.parse(w.localStorage.getItem(k));
const LIB=()=>JSON.parse(FILES[LB]||"{}");
(async()=>{
  const old=Date.now()-70*24*3600*1000;
  FILES[CH]=JSON.stringify({app:"winter-arc-challenge",board:{Thom:{}},goal:3000,goalTs:0,goalHistory:[{from:"2026-11-30",kcal:3000,ts:0}],keep:"x"});
  FILES[PF]=JSON.stringify({app:"winter-arc-profiles",profiles:{Thom:{v:1,sec:{"wa-profile":{v:{split:[{t:"Legs",ex:[{nm:"Squat",rx:"5x5"}]}]},ts:5}},days:{}}}});
  FILES[LB]=JSON.stringify({app:"winter-arc-library",meals:{L1:{nm:"Mensa Schnitzel",kc:1100,p:40,by:"Thom",ts:10},Lold:{del:true,ts:old}},workouts:{}});
  const f=boot({"wa-myname":"Finn","wa-mymeals":[{id:"m1",nm:"Oats bowl",kc:900,ds:""}],"wa-profile":{split:[{t:"Push",ex:[{nm:"Bench",rx:"3x5",note:""}]}]}},"eat");
  await wait(400);const d=f.document;
  ok(G(f,"wa-library").meals.L1&&!G(f,"wa-library").meals.Lold,"library read from its own file; tombstone >60 days pruned");
  ok(/Mensa Schnitzel/.test(d.getElementById("libMeals").textContent),"Recipes tab lists shared recipes");
  // share my recipe
  [...d.querySelectorAll("#eatMeals .reset")].find(b=>/share/.test(b.textContent)).click();await wait(1300);
  const sharedOats=Object.values(LIB().meals).find(m=>m.nm==="Oats bowl");
  ok(sharedOats&&sharedOats.by==="Finn"&&sharedOats.kc===900,"share recipe → library file (by Finn)");
  ok(JSON.parse(FILES[CH]).keep==="x","board file untouched otherwise");
  // picker shows shared meals with tag, logging copies values
  d.getElementById("t-meals").click();await wait(50);d.getElementById("addMealBtn").click();
  const pk=[...d.querySelectorAll("#pickList .pick")].find(b=>/Schnitzel/.test(b.textContent));
  ok(pk&&/shared · Thom/.test(pk.textContent),"+ Add meal shows shared recipe with its author");
  pk.click();ok(G(f,"wa-meals")[Object.keys(G(f,"wa-meals")).pop()]._x.some(x=>x.nm==="Mensa Schnitzel"&&x.kc===1100),"logging a shared recipe copies kcal");
  // + mine, edit, delete
  d.getElementById("t-eat").click();await wait(50);
  [...d.querySelectorAll("#libMeals .again")].find(b=>/Schnitzel/.test(b.getAttribute("aria-label"))).click();
  ok(G(f,"wa-mymeals").some(m=>m.nm==="Mensa Schnitzel"&&m.kc===1100),"+ mine copies into my recipes");
  [...d.querySelectorAll("#libMeals .del")].find(b=>/Edit Mensa/.test(b.getAttribute("aria-label"))).click();
  const ei=d.querySelectorAll("#libMeals input");ei[1].value="1150";d.querySelector("#libMeals .btn").click();await wait(1300);
  ok(LIB().meals.L1.kc===1150&&LIB().meals.L1.by==="Thom","anyone can edit a shared recipe (author kept)");
  ok(G(f,"wa-mymeals").find(m=>m.nm==="Mensa Schnitzel").kc===1100,"editing the shared one doesn't change my copy");
  // share a workout, copy into split
  d.getElementById("t-train").click();await wait(50);
  [...d.querySelectorAll("#trainView .reset")][0].click();await wait(1300);
  const wo=Object.values(LIB().workouts).find(x=>x.t==="Push");
  ok(wo&&wo.ex[0].nm==="Bench"&&wo.by==="Finn","share a split day → shared workouts");
  // second device (Thom): sees both shares, deletes Oats, copies Push into his split
  const t=boot({"wa-myname":"Thom","wa-profile":{split:[{t:"Legs",ex:[{nm:"Squat",rx:"5x5"}]}]}},"train");await wait(400);
  ok(/Push/.test(t.document.getElementById("libWos").textContent),"other device sees the shared workout");
  [...t.document.querySelectorAll("#libWos .again")][0].click();
  ok(G(t,"wa-profile").split.length===2&&G(t,"wa-profile").split[1].t==="Push","+ my split copies the day");
  const oid=Object.keys(LIB().meals).find(k=>LIB().meals[k].nm==="Oats bowl");
  t.libDel("meals",oid);await wait(1300);
  f.document.dispatchEvent(new f.Event("visibilitychange"));await wait(400);
  ok(G(f,"wa-library").meals[oid].del===true&&!f.libList("meals").some(m=>m.nm==="Oats bowl"),"delete (tombstone) reaches the other device");
  // concurrent adds on two devices: both survive
  f.libPut("meals","LF",{nm:"F only",kc:100});t.libPut("meals","LT",{nm:"T only",kc:200});await wait(1300);
  f.document.dispatchEvent(new f.Event("visibilitychange"));await wait(400);t.document.dispatchEvent(new t.Event("visibilitychange"));await wait(400);
  ok(LIB().meals.LF&&LIB().meals.LT,"two devices adding at once: both kept");
  // view others
  f.document.getElementById("t-meals").click();await wait(300);
  const card=[...f.document.querySelectorAll("#vsBox .p")].find(p=>/Thom/.test(p.textContent));card.click();
  const vo=f.document.getElementById("viewOther");
  ok(!vo.hidden&&/Thom's split/.test(vo.textContent)&&/Legs/.test(vo.textContent),"tap Thom → his split (read-only)");
  // a sync with no library change doesn't rewrite the library file
  patches=[];f.document.dispatchEvent(new f.Event("visibilitychange"));await wait(400);
  ok(patches.length&&patches.every(p=>p.indexOf(LB)<0),"unchanged library isn't rewritten");
  ok(!f._errs.length&&!t._errs.length,"no script errors "+f._errs.concat(t._errs).join("|"));
})().catch(e=>console.log("FAIL exception "+e.stack));
