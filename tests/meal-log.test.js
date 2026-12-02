// Meal log: log the same meal several times, +1 / ×, picker (recipes + history, search),
// something new + "Save as recipe", recipe edits never change logged days, old ticks still count.
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const FIXED=Date.parse("2026-12-10T12:00:00"),T="2026-12-10";
(async()=>{
  const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#meals"});const w=dom.window,d=w.document;
  const RD=w.Date;class FD extends RD{constructor(...a){a.length?super(...a):super(FIXED);}static now(){return FIXED;}}w.Date=FD;
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const set=(k,v)=>w.localStorage.setItem(k,JSON.stringify(v)),get=k=>JSON.parse(w.localStorage.getItem(k));
  set("wa-myname","Finn");
  set("wa-mymeals",[{id:"m1",nm:"Oats bowl",kc:900,p:30,ds:""},{id:"m2",nm:"Shake",kc:320,p:34,ds:""}]);
  // old-style ticked meal on today + history with a repeated off-plan meal
  set("wa-meals",{"2026-12-08":{_x:[{nm:"Döner",kc:850}]},"2026-12-09":{_x:[{nm:"Döner",kc:900},{nm:"Pizza",kc:1100}]},[T]:{m2:320,_p:{m2:34}}});
  w.scrollTo=()=>{};load(w,html);await wait(200);
  const rows=()=>[...d.querySelectorAll("#logList .logrow")];
  const total=()=>+d.getElementById("fbNow").textContent.replace(/[^\d]/g,"");
  ok(rows().length===1&&/Shake/.test(rows()[0].textContent),"old ticked meal shows in the log");
  ok(total()===320,"old tick counted (320)");
  d.getElementById("addMealBtn").click();
  const picks=()=>[...d.querySelectorAll("#pickList .pick")].map(b=>b.querySelector(".pnm").textContent);
  ok(!d.getElementById("pickWrap").hidden,"+ Add meal opens the picker");
  ok(JSON.stringify(picks().slice(0,2))==='["Oats bowl","Shake"]',"recipes first: "+picks().join(", "));
  ok(picks().indexOf("Döner")===2&&picks().indexOf("Pizza")===3,"history after recipes, most logged first, no duplicates");
  const dn=[...d.querySelectorAll("#pickList .pick")].find(b=>/Döner/.test(b.textContent));
  ok(/900 kcal/.test(dn.textContent),"history uses the newest kcal (900)");
  d.getElementById("pickQ").value="piz";d.getElementById("pickQ").dispatchEvent(new w.Event("input"));
  ok(JSON.stringify(picks())==='["Pizza"]',"search filters");
  d.getElementById("pickQ").value="";d.getElementById("pickQ").dispatchEvent(new w.Event("input"));
  [...d.querySelectorAll("#pickList .pick")].find(b=>/Oats/.test(b.textContent)).click();
  ok(d.getElementById("pickWrap").hidden,"picker closes after a pick");
  d.getElementById("addMealBtn").click();
  [...d.querySelectorAll("#pickList .pick")].find(b=>/Oats/.test(b.textContent)).click();
  ok(rows().filter(r=>/Oats/.test(r.textContent)).length===2,"same recipe logged twice");
  ok(total()===320+900+900,"total 2120");
  rows().find(r=>/Oats/.test(r.textContent)).querySelector(".again").click();
  ok(rows().filter(r=>/Oats/.test(r.textContent)).length===3&&total()===3020,"+1 logs it again (3020)");
  const day=get("wa-meals")[T];
  ok(day._x.every(x=>x.rid==="m1"&&x.kc===900&&x.p===30),"entries store kcal, protein and recipe id");
  rows().find(r=>/Shake/.test(r.textContent)).querySelector(".del").click();
  ok(get("wa-meals")[T].m2===false&&!get("wa-meals")[T]._p,"× on an old tick un-ticks it");
  rows().find(r=>/Oats/.test(r.textContent)).querySelector(".del").click();
  ok(rows().length===2&&total()===1800,"× removes one entry (1800)");
  // something new + save as recipe
  d.getElementById("addMealBtn").click();
  d.getElementById("xName").value="Kaiserschmarrn";d.getElementById("xKc").value="750";d.getElementById("xP").value="20";d.getElementById("xSave").checked=true;
  d.getElementById("xAdd").click();
  const rec=get("wa-mymeals").find(m=>m.nm==="Kaiserschmarrn");
  ok(rec&&rec.kc===750&&rec.p===20,"something new saved as recipe");
  ok(get("wa-meals")[T]._x.slice(-1)[0].rid===rec.id&&total()===2550,"and logged with its recipe id (2550)");
  // editing a recipe later never changes the logged day
  const ms=get("wa-mymeals");ms[0].kc=500;set("wa-mymeals",ms);
  d.getElementById("t-meals").click();await wait(50);
  ok(total()===2550,"recipe edit doesn't change logged kcal");
  // Recipes tab
  d.getElementById("t-eat").click();await wait(50);
  ok([...d.querySelectorAll("#eatMeals .meal")].length===3,"Recipes tab lists 3 recipes");
  d.getElementById("edToggle").click();
  [...d.querySelectorAll("#edList .del")].forEach(()=>d.querySelector("#edList .del").click());
  d.getElementById("edSave").click();
  ok(get("wa-mymeals").length===0&&/No recipes yet/.test(d.getElementById("eatMeals").textContent),"all recipes can be deleted");
  d.getElementById("t-meals").click();await wait(50);
  ok(total()===2550,"deleting recipes keeps the log");
  ok(!errs.length,"no script errors "+errs.join(" | "));
})().catch(e=>console.log("FAIL exception "+e.stack));
