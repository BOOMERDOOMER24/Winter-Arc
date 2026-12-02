// Personal kcal target + optional protein goal. Run: node tests/targets.test.js (needs jsdom)
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const CH='winter-arc-challenge.json',PF='winter-arc-profiles.json';
let GIST=null;
function boot(ls,name,hash){
  const dom=new JSDOM(require('./load').prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#"+(hash||"meals")});
  const w=dom.window;
  for(const k in ls)w.localStorage.setItem(k,JSON.stringify(ls[k]));
  w.localStorage.setItem('wa-sync',JSON.stringify({token:'t',gist:'g'}));
  w.localStorage.setItem('wa-myname',JSON.stringify(name));
  w.fetch=async(url,opt={})=>{
    if(opt.method==='PATCH'){const f=JSON.parse(opt.body).files;
      if(f[CH]){const p=GIST.profiles;GIST=JSON.parse(f[CH].content);if(p)GIST.profiles=p;}
      if(f[PF])GIST.profiles=JSON.parse(f[PF].content).profiles;
      return {ok:true,json:async()=>({})};}
    const {profiles,...ch}=GIST;const files={[CH]:{content:JSON.stringify(ch)}};
    if(profiles)files[PF]={content:JSON.stringify({app:"winter-arc-profiles",profiles})};
    return {ok:true,json:async()=>({files})};
  };
  w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));
  require('./load').load(w,html);w._errs=errs;return w;
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const $=(w,id)=>w.document.getElementById(id);
const L=(w,k)=>JSON.parse(w.localStorage.getItem(k));
const t=(()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");})();
const pickRecipe=(w,re)=>{w.document.getElementById("addMealBtn").click();[...w.document.querySelectorAll("#pickList .pick")].find(b=>re.test(b.textContent)).click();};
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const score=(w,n)=>{const p=[...w.document.querySelectorAll('#vsBox .p')].find(p=>p.querySelector('.who').textContent===n);return p&&{c:p.querySelector('.sc').textContent,td:p.querySelector('.td').textContent};};
(async()=>{
  GIST={app:"winter-arc-challenge",board:{Thom:{[t]:2900}},goal:3000,goalTs:0,goalHistory:[{from:"2026-11-30",kcal:3000,ts:0}]};
  // Thom: no own target -> shared 3000, 2900 today is not a hit
  let th=boot({"wa-meals":{[t]:{_x:[{nm:"Food",kc:2900}]}}},"Thom");await wait(400);
  ok($(th,"fbGoal").textContent==="3000","default target is the shared 3000");
  ok($(th,"protbar").hidden,"protein bar hidden without a goal or protein logged");
  // Thom sets own 2800 + protein 140
  $(th,"tgToggle").click();ok($(th,"tgKcal").placeholder==="shared: 3000","form shows shared target as placeholder");
  $(th,"tgKcal").value="2800";$(th,"tgProt").value="140";$(th,"tgSave").click();await wait(1500);
  ok($(th,"fbGoal").textContent==="2800","own kcal target applied");
  ok(score(th,"Thom").c==="1"&&/\/ 2800/.test(score(th,"Thom").td),"2900 today counts as a hit against own 2800");
  ok(GIST.goalHistory.length===1&&GIST.goal===3000,"shared target unchanged in gist");
  ok(GIST.profiles.Thom.sec["wa-mygoal"].v[0].kcal===2800,"own target synced to Thom's account");
  ok(!$(th,"protbar").hidden&&$(th,"pbGoal").textContent==="140","protein bar shown with goal");
  // invalid input
  $(th,"tgToggle").click();$(th,"tgKcal").value="200";$(th,"tgSave").click();
  ok(!$(th,"tgWrap").hidden&&/1000/.test($(th,"tgMsg").textContent),"rejects 200 kcal");
  $(th,"tgCancel").click();
  // protein: meal with protein ticked + off-plan with protein
  th.localStorage.setItem("wa-mymeals",JSON.stringify([{id:"m1",nm:"Quark bowl",kc:600,p:45}]));
  $(th,"t-eat").click();$(th,"t-meals").click();await wait(50);
  pickRecipe(th,/Quark/);th.document.getElementById("addMealBtn").click();
  $(th,"xName").value="Shake";$(th,"xKc").value="300";$(th,"xP").value="30";$(th,"xAdd").click();await wait(50);
  ok($(th,"pbNow").textContent==="75","protein total = 45 (recipe) + 30 (something new)");
  ok(/65 g protein to go/.test($(th,"pbLeft").textContent),"protein to go shown");
  ok($(th,"fbNow").textContent==="3,800","kcal total unaffected by protein fields");
  [...th.document.querySelectorAll("#logList .logrow")].find(r=>/Quark/.test(r.textContent)).querySelector(".del").click();await wait(50);
  ok($(th,"pbNow").textContent==="30","removing the recipe entry removes its protein");
  ok(L(th,"wa-recent")[0].p===30,"recent chip keeps protein");
  await wait(1500);
  // Finn (default target) sees Thom judged by Thom's own 2800
  GIST.board.Thom={[t]:2900};
  let fi=boot({},"Finn");await wait(500);
  ok(score(fi,"Thom")&&/\/ 2800/.test(score(fi,"Thom").td)&&score(fi,"Thom").c==="1","Finn's phone judges Thom by Thom's 2800");
  ok($(fi,"fbGoal").textContent==="3000","Finn still on shared 3000");
  // Thom clears own target -> back to shared from today
  $(th,"tgToggle").click();$(th,"tgKcal").value="";$(th,"tgSave").click();await wait(50);
  ok($(th,"fbGoal").textContent==="3000","clearing own target returns to shared");
  // shared target change still works for people without their own
  ok([th,fi].every(w=>!w._errs.length),"no JS errors "+[th,fi].map(w=>w._errs.join(";")).join("|"));
})().catch(e=>console.error("ERR",e));
