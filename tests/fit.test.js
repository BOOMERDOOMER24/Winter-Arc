// .fit import: synthetic FIT file (no real export / no GPS in the repo) covering 14-byte header,
// developer fields, big-endian definition, compressed-timestamp records, invalid sentinels;
// then import → wa-acts, dedupe, list + pace, sync per activity, delete.
const {JSDOM}=require('jsdom');const fs=require('fs');const {prep,load}=require('./load');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const EPOCH=631065600;
// --- tiny FIT writer ---
function fit(startUnix,distM,timerS,opt){
  opt=opt||{};const b=[];const u8=v=>b.push(v&255);
  const u16=(v,be)=>be?(u8(v>>8),u8(v)):(u8(v),u8(v>>8));
  const u32=(v,be)=>be?(u8(v>>>24),u8(v>>>16),u8(v>>>8),u8(v)):(u8(v),u8(v>>>8),u8(v>>>16),u8(v>>>24));
  // file_id def (local 0, LE) with a developer field
  u8(0x40|0x20|0);u8(0);u8(0);u16(0);u8(1);u8(0);u8(1);u8(0);   // field 0 type: 1 byte
  u8(1);u8(0);u8(3);u8(0);                                       // 1 dev field, 3 bytes
  u8(0);u8(4);u8(9);u8(9);u8(9);                                 // data: type=4 + 3 dev bytes
  // record def (local 1, LE): timestamp(253,4) heart_rate(3,1)
  u8(0x41);u8(0);u8(0);u16(20);u8(2);u8(253);u8(4);u8(0x86);u8(3);u8(1);u8(2);
  u8(0x01);u32(startUnix-EPOCH);u8(120);
  // compressed-timestamp records use a definition without the timestamp field (local 3: heart_rate only)
  u8(0x43);u8(0);u8(0);u16(20);u8(1);u8(3);u8(1);u8(2);
  u8(0x80|(3<<5)|5);u8(121);u8(0x80|(3<<5)|9);u8(122);
  // session def (local 2, BIG endian)
  const F=[[2,4],[5,1],[7,4],[8,4],[9,4],[11,2],[14,2],[16,1],[17,1],[22,2],[124,4]];
  u8(0x42);u8(0);u8(1);u16(18,true);u8(F.length);F.forEach(f=>{u8(f[0]);u8(f[1]);u8(0);});
  u8(0x02);u32(startUnix-EPOCH,true);u8(opt.sport==null?1:opt.sport);u32(Math.round(timerS*1100),true);u32(Math.round(timerS*1000),true);
  u32(Math.round(distM*100),true);u16(opt.kcal||250,true);u16(3000,true);u8(opt.hr==null?0xFF:opt.hr);u8(171);u16(0xFFFF,true);
  u32(opt.enh?Math.round(distM/timerS*1000):0xFFFFFFFF,true);
  const data=Uint8Array.from(b),h=new Uint8Array(14);const dv=new DataView(h.buffer);
  h[0]=14;h[1]=0x20;dv.setUint16(2,2132,true);dv.setUint32(4,data.length,true);h.set([46,70,73,84],8);
  const out=new Uint8Array(14+data.length+2);out.set(h);out.set(data,14);return out.buffer;
}
(async()=>{
  const start=Date.parse("2026-12-01T07:30:00Z")/1000;
  let PROF={},FILES={};const CH='winter-arc-challenge.json',PF='winter-arc-profiles.json';
  FILES[CH]=JSON.stringify({app:"winter-arc-challenge",board:{},goal:3000,goalTs:0,goalHistory:[{from:"2026-11-30",kcal:3000,ts:0}]});
  function boot(ls){
    const dom=new JSDOM(prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#stats"});const w=dom.window;
    const errs=[];w.addEventListener('error',e=>errs.push(e.message));w._errs=errs;
    for(const k in ls)w.localStorage.setItem(k,JSON.stringify(ls[k]));
    w.localStorage.setItem('wa-sync',JSON.stringify({token:'t',gist:'g'}));w.localStorage.setItem('wa-myname','"Finn"');
    w.fetch=async(u,o={})=>{if(o.method==='PATCH'){const f=JSON.parse(o.body).files;for(const k in f)FILES[k]=f[k].content;return {ok:true,json:async()=>({})};}
      const files={};for(const k in FILES)files[k]={content:FILES[k]};return {ok:true,json:async()=>({files})};};
    w.scrollTo=()=>{};load(w,html);return w;
  }
  const w=boot({});await wait(300);
  const s=w.parseFit(fit(start,10230,2700,{hr:152,kcal:640}));
  ok(s.length===1,"one session found (dev fields + compressed timestamps skipped)");
  ok(s[0].start===start&&s[0].sport==="run","start (FIT epoch) + sport");
  ok(s[0].dist_m===10230&&s[0].moving_s===2700&&s[0].elapsed_s===2970,"distance /100, times /1000");
  ok(s[0].hr_avg===152&&s[0].hr_max===171&&s[0].kcal===640,"HR + kcal");
  ok(s[0].ascent_m===null&&s[0].speed_ms===3,"0xFFFF → null; avg_speed used when enhanced is invalid");
  const s2=w.parseFit(fit(start+86400,20000,3600,{sport:2,enh:true}));
  ok(s2[0].sport==="ride"&&s2[0].hr_avg===null&&Math.abs(s2[0].speed_ms-5.556)<0.001,"ride, HR 0xFF → null, enhanced_avg_speed preferred");
  let threw=false;try{w.parseFit(new Uint8Array([1,2,3,4,5,6,7,8,9,10,11,12]).buffer);}catch(e){threw=true;}
  ok(threw,"rejects a non-FIT file");
  // import
  let r=w.importFitBuffers([fit(start,10230,2700,{hr:152}),fit(start+86400,20000,3600,{sport:2,enh:true}),new ArrayBuffer(20)]);
  ok(r.added===2&&r.bad===1,"import: 2 added, 1 unreadable");
  r=w.importFitBuffers([fit(start,10230,2700,{hr:152})]);ok(r.added===0&&r.dup===1,"same file again → no duplicate");
  w.renderActs();const rows=[...w.document.querySelectorAll("#actList .entry")].map(e=>e.textContent);
  ok(rows.length===2&&/20\.00 km.*20\.0 km\/h/.test(rows[0])&&/10\.23 km.*4:24 \/km/.test(rows[1]),"list: newest first, km/h for rides, pace for runs ("+rows.join(" | ")+")");
  ok(!JSON.stringify(w.localStorage).includes("position"),"no GPS stored");
  await wait(1300);
  const pf=JSON.parse(FILES[PF]).profiles;const mine=pf["n:finn"]||pf.Finn;
  ok(mine&&Object.keys(mine.acts).length===2,"activities synced per activity (profile.acts)");
  const w2=boot({});await wait(400);
  ok(w2.actsList().length===2,"second device gets the activities");
  w2.document.querySelector("#actList .del").click();await wait(1300);
  w.document.dispatchEvent(new w.Event("visibilitychange"));await wait(400);
  ok(w.actsList().length===1,"delete reaches the other device");
  ok(!w._errs.length&&!w2._errs.length,"no script errors "+w._errs.concat(w2._errs).join("|"));
})().catch(e=>console.log("FAIL exception "+e.stack));
