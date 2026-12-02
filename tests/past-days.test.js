// Editing a past day's calories from the calendar. Run: node tests/past-days.test.js (needs jsdom)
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
const y=(()=>{const d=new Date();d.setDate(d.getDate()-1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");})();
const cellFor=(w,iso)=>[...w.document.querySelectorAll('#calGrid .d')].find(c=>c.getAttribute('aria-label')==="Edit "+new Date(iso+"T00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"}));
(async()=>{
  GIST={app:"winter-arc-challenge",board:{Thom:{[y]:1500,[t]:500},Finn:{[y]:3100}},goal:3000,goalTs:0,goalHistory:[{from:"2026-11-30",kcal:3000,ts:0}]};
  let th=boot({"wa-meals":{[y]:{_x:[{nm:"Lunch",kc:1500}]},[t]:{_x:[{nm:"Toast",kc:500}]}},"wa-mymeals":[{id:"m1",nm:"Rice bowl",kc:900}]},"Thom");await wait(400);
  if(y<"2026-11-30"){console.log("SKIP yesterday is before the challenge window");return;}
  const c=cellFor(th,y);ok(!!c,"yesterday is tappable on my own calendar");
  ok(![...th.document.querySelectorAll('#calGrid .d.future')].some(x=>x.classList.contains('pick')),"future days are not tappable");
  c.click();await wait(50);
  ok(!$(th,"pastDay").hidden,"past-day banner shown");
  ok($(th,"fbNow").textContent==="1,500","fuel bar shows yesterday's total");
  // (meal log UI: recipes are logged from the + Add meal picker, not ticked)
  pickRecipe(th,/./);th.document.getElementById("addMealBtn").click();
  $(th,"xName").value="Kebab";$(th,"xKc").value="700";$(th,"xAdd").click();await wait(1500);
  ok(L(th,"wa-meals")[y]._x.length===3&&L(th,"wa-meals")[y]._x.some(x=>x.rid==="m1"&&x.kc===900),"recipe + something new saved to yesterday");
  ok(L(th,"wa-meals")[t]._x.length===1,"today untouched");
  ok(GIST.board.Thom[y]===3100&&GIST.board.Thom[t]===500,"board updated for yesterday only");
  ok(GIST.board.Finn[y]===3100,"other columns untouched");
  ok(GIST.profiles.Thom.days[y].v._x.some(x=>x.rid==="m1"),"edited day synced to account");
  ok(cellFor(th,y).classList.contains("me-hit"),"yesterday now counts as a hit");
  $(th,"pastDayBack").click();await wait(50);
  ok($(th,"pastDay").hidden&&$(th,"fbNow").textContent==="500","back to today");
  // viewing a friend's calendar: not editable
  [...th.document.querySelectorAll('#vsBox .p')].find(p=>p.querySelector('.who').textContent==="Finn").click();
  ok(!th.document.querySelector('#calGrid .d.pick'),"friend's calendar is read-only");
  ok(!th._errs.length,"no script errors "+th._errs.join("; "));
})();
