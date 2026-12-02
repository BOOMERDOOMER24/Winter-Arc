// Challenge window is OPEN-ENDED (decision 2026-12-02, see COORDINATION.md). This test is the guard:
// it fails if someone sets CH_END back to a date without Finn + Thom agreeing first.
// Also checks that days after the old end (2027-02-28) count, and that the calendar stays bounded.
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(nowIso,ls){
  const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#meals"});const w=dom.window;
  const NOW=Date.parse(nowIso);const RD=w.Date;class FD extends RD{constructor(...a){a.length?super(...a):super(NOW);}static now(){return NOW;}}w.Date=FD;
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));w._errs=errs;
  for(const k in ls)w.localStorage.setItem(k,JSON.stringify(ls[k]));w.scrollTo=()=>{};load(w,html);return w;
}
(async()=>{
  // a year later: days after the old end date must still count
  const meals={"2026-12-01":{_x:[{nm:"a",kc:3100}]},"2027-02-28":{_x:[{nm:"b",kc:3000}]},"2027-03-15":{_x:[{nm:"c",kc:3200}]},"2027-11-20":{_x:[{nm:"d",kc:3500}]}};
  const w=boot("2027-11-25T12:00:00",{"wa-myname":"Finn","wa-meals":meals,"wa-board":{Thom:{"2027-06-01":3300}}});await wait(150);
  ok(w.CH_END===null,"GUARD: CH_END is null (open-ended). Don't set an end date without Finn + Thom agreeing in an issue");
  const me=[...w.document.querySelectorAll("#vsBox .p")].find(p=>/you/.test(p.textContent));
  ok(me&&me.querySelector(".sc").textContent==="4","all 4 hit days count, incl. after 2027-02-28 (got "+(me&&me.querySelector(".sc").textContent)+")");
  const th=[...w.document.querySelectorAll("#vsBox .p")].find(p=>/Thom/.test(p.textContent));
  ok(th&&th.querySelector(".sc").textContent==="1","others' days after the old end count too");
  const cells=w.document.querySelectorAll("#calGrid .d");
  ok(cells.length<=13*7&&cells.length>0,"calendar stays bounded ("+cells.length+" cells ≤ 91)");
  ok(w.document.querySelector("#calGrid .d.today"),"today is in the calendar");
  ok(!/ of \d+/.test(w.document.getElementById("calSub").textContent)&&/all days count/.test(w.document.getElementById("calSub").textContent),"no fixed 'of N days'; notes that older days still count");
  ok(/open-ended/.test(w.document.getElementById("chTitle").textContent),"banner says open-ended");
  // early in the challenge: grid starts at the start date, no 'last 13 weeks' note
  const e=boot("2026-12-02T12:00:00",{"wa-myname":"Finn"});await wait(150);
  const first=e.document.querySelector("#calGrid .d .dn").textContent;
  ok(first==="30"&&!/weeks shown/.test(e.document.getElementById("calSub").textContent),"early on: calendar starts at Nov 30");
  // a fixed end (if ever agreed) still works: set one and re-render
  e.CH_END="2027-02-28";e.renderChallenge();
  ok(/ of 91 /.test(e.document.getElementById("calSub").textContent),"a fixed CH_END still works (Day x of 91)");
  ok(!w._errs.length&&!e._errs.length,"no script errors "+w._errs.concat(e._errs).join("|"));
})().catch(x=>console.log("FAIL exception "+x.stack));
