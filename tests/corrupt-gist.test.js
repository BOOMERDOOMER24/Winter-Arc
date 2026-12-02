// A gist file that exists but can't be parsed must abort the sync: no PATCH, error shown.
// (Treating it as {} would overwrite everyone's board/profiles with only this phone's data.)
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.F||require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?"PASS ":"FAIL ")+m);
const CH='winter-arc-challenge.json',PF='winter-arc-profiles.json';
function run(files){
  return new Promise(res=>{
    let patched=0;
    const dom=new JSDOM(require('./load').prep(html),{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.test/#meals"});const w=dom.window;
    w.localStorage.setItem('wa-sync',JSON.stringify({token:'t',gist:'g'}));w.localStorage.setItem('wa-myname','"Finn"');
    w.fetch=async(u,o={})=>{if(o.method==='PATCH'){patched++;return {ok:true,json:async()=>({})};}return {ok:true,json:async()=>({files})};};
    w.scrollTo=()=>{};require('./load').load(w,html);
    setTimeout(()=>res({patched,msg:w.document.getElementById('syncMsg').textContent}),600);
  });
}
(async()=>{
  let r=await run({[CH]:{content:'{"board":{"Thom":{"2026-11-15":3100}},"goal":30'}});
  ok(r.patched===0,"truncated board file → nothing written");
  ok(/unreadable/.test(r.msg),"truncated board file → error shown ("+r.msg+")");
  r=await run({[CH]:{content:'{"board":{"Thom":{}}}'},[PF]:{content:'{"profiles":{"Thom":'}});
  ok(r.patched===0,"truncated profiles file → nothing written");
  r=await run({[CH]:{content:'[1,2]'}});
  ok(r.patched===0,"board file not an object → nothing written");
  r=await run({});
  ok(r.patched>0,"empty gist (first run) still syncs");
})();
