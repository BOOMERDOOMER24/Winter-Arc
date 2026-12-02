// Review nits from #1/#4: backup includes goal history + personal targets; renaming an exercise
// keeps its lift history (manual sets + sessions); goal refreshes on render after midnight.
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#today"});const w=dom.window,d=w.document;
  let NOW=Date.parse("2026-12-10T23:59:00");const RD=w.Date;class FD extends RD{constructor(...a){a.length?super(...a):super(NOW);}static now(){return NOW;}}w.Date=FD;
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const set=(k,v)=>w.localStorage.setItem(k,JSON.stringify(v)),get=k=>JSON.parse(w.localStorage.getItem(k));
  set("wa-myname","Finn");set("wa-profile",{split:[{t:"Push",ex:[{nm:"Bench",rx:"3x5",note:""}]}]});
  set("wa-lifts",{"x:bench":[{d:"2026-12-01",w:60,r:5}]});
  set("wa-sessions",{w1:{id:"w1",d:"2026-12-05",t:"Push",ex:[{key:"x:bench",nm:"Bench",sets:[{w:62.5,r:5}]}]}});
  set("wa-goalhist",[{from:"2026-11-30",kcal:3000,ts:0},{from:"2026-12-11",kcal:3500,ts:9}]);set("wa-mygoal",[{from:"2026-12-01",kcal:3200,ts:5}]);set("wa-myprotein",150);
  w.scrollTo=()=>{};load(w,html);await wait(100);
  const bk=w.allData();
  ok(bk["wa-goalhist"]&&bk["wa-mygoal"]&&bk["wa-myprotein"]===150,"backup includes goal history + personal targets");
  // rename Bench → Flat Bench in the split editor
  d.getElementById("t-train").click();d.getElementById("trEdit").click();
  const inp=[...d.querySelectorAll('#trDays input[aria-label="Exercise"]')][0];inp.value="Flat Bench";inp.dispatchEvent(new w.Event("input"));
  d.getElementById("trSave").click();
  ok(!get("wa-lifts")["x:bench"]&&get("wa-lifts")["x:flat bench"].length===1,"manual sets moved to the new name");
  ok(get("wa-sessions").w1.ex[0].key==="x:flat bench"&&get("wa-sessions").w1.ex[0].nm==="Flat Bench","session sets moved to the new name");
  ok(w.liftSets("x:flat bench").length===2,"tracker shows the full history under the new name");
  // goal after midnight
  ok(w.GOAL===3000,"goal on Dec 10 = 3000");
  NOW=Date.parse("2026-12-11T00:01:00");d.getElementById("t-today").click();
  ok(w.GOAL===3500,"after midnight, re-render picks the new day's goal (3500)");
  ok(!errs.length,"no script errors "+errs.join("|"));
})().catch(e=>console.log("FAIL exception "+e.stack));
