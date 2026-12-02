// Smoke test: boot with sample data, open every tab (also the editors), check for script errors.
// With SNAP=file it writes the rendered HTML of every step, so a pure refactor can be compared
// before/after (diff the two files: they must be identical).
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const FIXED=Date.parse("2026-12-10T12:00:00");
(async()=>{
  let GIST={app:"winter-arc-challenge",board:{Thom:{"2026-12-01":3100,"2026-12-02":2500},Deniz:{"2026-12-01":true}},goal:3000,goalTs:0,goalHistory:[{from:"2026-11-30",kcal:3000,ts:0}]};
  const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#today"});const w=dom.window;
  const RD=w.Date;class FD extends RD{constructor(...a){a.length?super(...a):super(FIXED);}static now(){return FIXED;}}w.Date=FD;
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const ls={"wa-myname":"Finn","wa-sync":{token:"t",gist:"g"},
    "wa-profile":{goalKg:75,note:"Eat more",split:[{t:"Push",ex:[{nm:"Bench",rx:"3 × 5",note:""}]},{t:"Pull",ex:[{nm:"Row",rx:"3x8",note:"x"}]}],eatNotes:"notes",shop:[{id:"s1",nm:"Milk",pr:"1€"}]},
    "wa-mymeals":[{id:"m1",nm:"Breakfast",kc:900,ds:"oats"},{id:"m2",nm:"Dinner",kc:800}],
    "wa-meals":{"2026-12-09":{m1:900,_x:[{nm:"Döner",kc:900}]},"2026-12-10":{m1:900}},
    "wa-weights":[{d:"2026-12-01",w:65},{d:"2026-12-09",w:65.8}],"wa-lifts":{"x:Bench":[{d:"2026-12-09",w:60,r:5}]}};
  for(const k in ls)w.localStorage.setItem(k,JSON.stringify(ls[k]));
  w.fetch=async(u,o={})=>{if(o.method==='PATCH'){const f=JSON.parse(o.body).files;if(f['winter-arc-challenge.json'])GIST=JSON.parse(f['winter-arc-challenge.json'].content);return {ok:true,json:async()=>({})};}
    return {ok:true,json:async()=>({files:{'winter-arc-challenge.json':{content:JSON.stringify(GIST)}}})};};
  w.scrollTo=()=>{};
  load(w,html);await wait(300);
  const snap=[];const take=l=>snap.push("### "+l+"\n"+w.document.querySelector("main").innerHTML+"\n"+(w.document.querySelector("header")||{}).innerHTML);
  for(const t of ["today","train","eat","meals","shop","stats"]){w.document.getElementById("t-"+t).click();await wait(150);take(t);}
  const clk=id=>{const e=w.document.getElementById(id);if(e)e.click();return !!e;};
  w.document.getElementById("t-train").click();ok(clk("trEdit"),"train editor opens");await wait(50);take("train-editor");clk("trCancel");
  w.document.getElementById("t-meals").click();await wait(150);ok(clk("edToggle"),"meal editor opens");take("meal-editor");
  ok(!errs.length,"no script errors "+errs.join(" | "));
  ok(GIST.board.Finn&&GIST.board.Finn["2026-12-10"]===900,"board column synced");
  if(process.env.SNAP)fs.writeFileSync(process.env.SNAP,snap.join("\n\n"));
})().catch(e=>{console.log("FAIL exception "+e.stack);});
