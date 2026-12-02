/* Winter Arc — js/sync.js
   GitHub gist sync: board file + profiles file, account merge
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ====================================================
     GITHUB GIST SYNC — shared board + shared goal
     ==================================================== */
  var SYNC={on:false,token:"",gist:"",name:""};
  function loadSync(){
    var s=LS.get("wa-sync",null);
    if(s&&s.token&&s.gist){SYNC.on=true;SYNC.token=s.token;SYNC.gist=s.gist;}
    SYNC.name=LS.get("wa-myname","");
    reflectSync();
  }
  function reflectSync(){
    $("myName").value=SYNC.name||"";$("ghToken").value=SYNC.token||"";$("ghGist").value=SYNC.gist||"";
    $("goalIn").value=GOAL;
    $("syncForget").hidden=!SYNC.on;
    $("syncState").innerHTML=SYNC.on
      ? '<span class="synced">● Connected</span> — board and target sync when you open this tab or log food.'
      : '<span class="synced off">○ Not connected</span> — your progress is tracked locally; connect to share with your friend.';
  }
  function syncFlash(m){$("syncMsg").textContent=m;}
  var GIST_FILE="winter-arc-challenge.json";
  function ghHeaders(){return {"Authorization":"token "+SYNC.token,"Accept":"application/vnd.github+json","Content-Type":"application/json"};}
  function localGoal(){return {goal:GOAL,ts:histMaxTs(GOAL_HIST)};}
  var GIST_RAW={}; // last read file content — unknown fields are written back untouched
  var MY_PROFILE=null; // my merged account profile, written into gist.profiles[myName]
  function createGist(){
    var body={description:"Winter Arc 3000 Challenge board",public:false,files:{}};
    var g=localGoal();
    body.files[GIST_FILE]={content:JSON.stringify({app:"winter-arc-challenge",board:{},goal:g.goal,goalTs:g.ts,goalHistory:GOAL_HIST})};
    return fetch("https://api.github.com/gists",{method:"POST",headers:ghHeaders(),body:JSON.stringify(body)})
      .then(function(r){if(!r.ok)throw new Error("create "+r.status);return r.json();}).then(function(j){return j.id;});
  }
  // profiles live in their own file: a gist PATCH only touches the files it names, so a phone
  // running an old cached version (which only rewrites GIST_FILE) can never wipe anyone's account
  var PROF_FILE="winter-arc-profiles.json";
  var LIB_FILE="winter-arc-library.json",LIB_RAW={},LIB_OUT=null; // shared library (#7), own file
  var PROF_RAW={}; // last read profiles file — unknown fields are written back untouched
  function fileText(f){
    if(!f)return Promise.resolve("");
    // the API truncates file content above ~1 MB; fetch the raw file instead
    if(f.truncated&&f.raw_url)return fetch(f.raw_url,{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("raw "+r.status);return r.text();});
    return Promise.resolve(f.content||"");
  }
  // missing/empty file → {} (first run); a file that exists but can't be parsed ABORTS the sync —
  // treating it as empty would make writeGist overwrite everyone's board/profiles with only my data
  function parseObj(t,name){
    if(!t)return {};
    var c;try{c=JSON.parse(t);}catch(e){throw new Error(name+" unreadable");}
    if(!c||typeof c!=="object"||Array.isArray(c))throw new Error(name+" invalid");
    return c;
  }
  function readGist(){
    return fetch("https://api.github.com/gists/"+SYNC.gist,{headers:ghHeaders(),cache:"no-store"})
      .then(function(r){if(!r.ok)throw new Error("read "+r.status);return r.json();})
      .then(function(j){var fs=j.files||{};return Promise.all([fileText(fs[GIST_FILE]),fileText(fs[PROF_FILE]),fileText(fs[LIB_FILE])]);})
      .then(function(t){
        var c=parseObj(t[0],"board file"),pr=parseObj(t[1],"profiles file"),lb=parseObj(t[2],"library file");GIST_RAW=c;PROF_RAW=pr;LIB_RAW=lb;
        // early test builds kept profiles inside the board file: carry them over once
        if(!PROF_RAW.profiles&&c.profiles&&typeof c.profiles==="object")PROF_RAW.profiles=c.profiles;
        return {board:c.board||{},goal:+c.goal||0,goalTs:+c.goalTs||0,goalHistory:Array.isArray(c.goalHistory)?c.goalHistory:[]};});
  }
  function writeGist(board){
    var g=localGoal(),body={files:{}},out={};
    Object.keys(GIST_RAW).forEach(function(k){if(k!=="profiles")out[k]=GIST_RAW[k];});
    out.app="winter-arc-challenge";out.board=board;out.goal=g.goal;out.goalTs=g.ts;out.goalHistory=GOAL_HIST;
    body.files[GIST_FILE]={content:JSON.stringify(out)};
    if(MY_PROFILE){
      var po={},ps={},src=(PROF_RAW.profiles&&typeof PROF_RAW.profiles==="object")?PROF_RAW.profiles:{};
      Object.keys(PROF_RAW).forEach(function(k){po[k]=PROF_RAW[k];});
      Object.keys(src).forEach(function(n){ps[n]=src[n];});ps[SYNC.name||"You"]=MY_PROFILE;
      po.app="winter-arc-profiles";po.profiles=ps;
      body.files[PROF_FILE]={content:JSON.stringify(po)};
    }
    // library: only written when the merged result differs from what's in the gist
    if(LIB_OUT){var lo={};Object.keys(LIB_RAW).forEach(function(k){lo[k]=LIB_RAW[k];});lo.app="winter-arc-library";
      LIB_KINDS.forEach(function(k){lo[k]=LIB_OUT[k];});body.files[LIB_FILE]={content:JSON.stringify(lo)};}
    return fetch("https://api.github.com/gists/"+SYNC.gist,{method:"PATCH",headers:ghHeaders(),body:JSON.stringify(body)})
      .then(function(r){if(!r.ok)throw new Error("write "+r.status);return r.json();});
  }
  // a new target applies from today on (or from the start, if set before it); past days keep theirs
  function setGoal(v,ts){saveHist(mergeHist(GOAL_HIST,[{from:clampFrom(todayISO()),kcal:v,ts:ts}]));}
  /* ---------- account profile: profiles[name] = {sec:{key:{v,ts}}, days:{date:{v,ts}}} ----------
     Each person's whole section (plan, meals list, logs, shopping, food log) lives in the gist,
     so a new phone / second device gets everything back. Merge: per section and per day, newest
     ts wins; a device only ever writes its own profile. */
  function migrateStamps(){
    // data that existed before profile sync gets ts=1: beats "nothing in the gist", loses to any real edit
    var sts=LS.get("wa-sects-ts",{}),ch=false;
    SYNC_KEYS.forEach(function(k){if(!(k in sts)&&!isEmptyVal(LS.get(k,null))){sts[k]=1;ch=true;}});
    if(ch)LS.raw("wa-sects-ts",sts);
    ITEM_MAPS.forEach(function(im){
      var mts=LS.get(im.ts,{}),m=LS.get(im.key,{}),c=false;
      Object.keys(m).forEach(function(d){if(!(d in mts)&&!isEmptyVal(m[d])){mts[d]=1;c=true;}});
      if(c)LS.raw(im.ts,mts);
    });
  }
  function mergeProfile(rp){
    rp=(rp&&typeof rp==="object")?rp:{};
    var rsec=rp.sec||{},sts=LS.get("wa-sects-ts",{});
    var out={v:1,sec:{}},changed=false;
    SYNC_KEYS.forEach(function(k){
      var lt=+sts[k]||0,lv=LS.get(k,null),r=rsec[k];
      if(r&&(+r.ts||0)>lt){LS.raw(k,r.v);sts[k]=+r.ts;out.sec[k]=r;changed=true;}
      else if(lt>0||!isEmptyVal(lv)){out.sec[k]={v:lv,ts:lt};}
      else if(r){out.sec[k]=r;}
    });
    // item maps (meal days → profile.days, sessions → profile.sessions): newest ts per item wins
    ITEM_MAPS.forEach(function(im){
      var ritems=rp[im.field]||{},mts=LS.get(im.ts,{}),items=LS.get(im.key,{}),c=false;out[im.field]={};
      Object.keys(ritems).forEach(function(d){
        var r=ritems[d];if(r&&(+r.ts||0)>(+mts[d]||0)){items[d]=r.v;mts[d]=+r.ts;c=true;}
      });
      Object.keys(items).forEach(function(d){if(!isEmptyVal(items[d])||mts[d])out[im.field][d]={v:items[d],ts:+mts[d]||0};});
      if(c){LS.raw(im.key,items);changed=true;}
      LS.raw(im.ts,mts);
    });
    LS.raw("wa-sects-ts",sts);
    out.ts=Date.now();
    return {profile:out,changed:changed};
  }
  // newer goal wins (whoever changed it last), then merge boards and push my column
  function syncCore(){
    return readGist().then(function(r){
      // account profile first: pulls my plan/logs/days from the gist (new phone, second device)
      var me=SYNC.name||"You",profiles=(PROF_RAW.profiles&&typeof PROF_RAW.profiles==="object")?PROF_RAW.profiles:{};
      var pm=mergeProfile(profiles[me]),pg={};
      Object.keys(profiles).forEach(function(n){var x=profiles[n]&&profiles[n].sec&&profiles[n].sec["wa-mygoal"];if(n!==me&&x&&Array.isArray(x.v))pg[n]=x.v;});
      LS.raw("wa-pgoals",pg);
      // others' today log + split, cached for the read-only view in Meals (tap a name on the scoreboard)
      var pv={},t0=todayISO();
      Object.keys(profiles).forEach(function(n){if(n===me)return;var pp=profiles[n]||{},sec=pp.sec||{},dy=(pp.days||{})[t0];
        pv[n]={d:t0,day:dy?dy.v:null,split:(sec["wa-profile"]&&sec["wa-profile"].v&&sec["wa-profile"].v.split)||[]};});
      LS.raw("wa-pview",pv);
      // shared library: union with the gist copy, newest entry wins; write back only if something changed
      var lm=mergeLib(libGet(),LIB_RAW),libChanged=JSON.stringify(libGet())!==JSON.stringify(lm);
      LS.raw("wa-library",lm);
      LIB_OUT=LIB_KINDS.some(function(k){return JSON.stringify((LIB_RAW||{})[k]||{})!==JSON.stringify(lm[k]);})?lm:null;
      MY_PROFILE=pm.profile;
      // goals: union of both histories; a newer goal from an old-version phone becomes an entry
      saveHist(foldLegacy(mergeHist(GOAL_HIST,r.goalHistory),r.goal,r.goalTs));
      // gist = backup: restore any of my days missing locally (new phone, cleared/evicted storage)
      var mineR=r.board[SYNC.name||"You"]||{},lm=LS.get("wa-meals",{}),restored=0;
      Object.keys(mineR).forEach(function(d){
        var v=mineR[d];if(lm[d])return;
        var kc=typeof v==="number"?v:(v===true?goalFor(d):0);
        if(kc>0){lm[d]={_x:[{nm:"Restored from board",kc:kc}]};restored++;}
      });
      if(restored)LS.set("wa-meals",lm);
      var merged={};Object.keys(r.board).forEach(function(n){merged[n]=r.board[n];});
      merged[SYNC.name||"You"]=myTotals();
      LS.set("wa-board",merged);
      if(pm.changed||libChanged)renderTab(curTab());
      else{if($("p-meals").hidden===false){renderMeals();}renderChallenge();}
      return writeGist(merged);
    });
  }
  // one sync at a time: a call during a running sync is folded into one follow-up run
  var SYNC_RUN=null,SYNC_AGAIN=false;
  function syncOnce(){
    if(SYNC_RUN){SYNC_AGAIN=true;return SYNC_RUN;}
    SYNC_RUN=syncCore().then(function(v){SYNC_RUN=null;if(SYNC_AGAIN){SYNC_AGAIN=false;return syncOnce();}return v;},
      function(e){SYNC_RUN=null;SYNC_AGAIN=false;throw e;});
    return SYNC_RUN;
  }
  function pullSync(){
    if(!SYNC.on)return;syncFlash("Syncing…");
    syncOnce().then(function(){syncFlash("Synced ✓");}).catch(function(e){syncFlash("Sync failed ("+e.message+") — check token/gist ID.");});
  }
  var pushT=null;
  function pushMyDay(){
    if(!SYNC.on)return;clearTimeout(pushT);
    pushT=setTimeout(function(){syncOnce().then(function(){syncFlash("Synced ✓");}).catch(function(e){syncFlash("Couldn't push ("+e.message+")");});},900);
  }
  $("goalSave").addEventListener("click",function(){
    var v=parseInt($("goalIn").value,10);
    if(isNaN(v)||v<1000||v>8000){syncFlash("Target must be 1000–8000 kcal.");$("goalIn").focus();return;}
    setGoal(v,Date.now());renderMeals();renderChallenge();
    syncFlash(SYNC.on?"Target set to "+v+" — syncing to your friend…":"Target set to "+v+" (connect to share it).");
    pushMyDay();
  });
  $("syncConnect").addEventListener("click",function(){
    var nm=$("myName").value.trim(),tok=$("ghToken").value.trim(),gid=$("ghGist").value.trim();
    if(!nm){syncFlash("Enter your name first.");return;}
    if(!tok){syncFlash("Paste a GitHub token with gist scope.");return;}
    var old=LS.get("wa-myname","");
    LS.set("wa-myname",nm);SYNC.name=nm;SYNC.token=tok;
    syncFlash("Connecting…");
    var p=gid?Promise.resolve(gid):createGist();
    p.then(function(id){
      SYNC.gist=id;SYNC.on=true;LS.set("wa-sync",{token:tok,gist:id});reflectSync();
      syncFlash(gid?"Connected ✓":"Created ✓ — gist ID: "+id+" (send this + a token to your friend)");
      pullSync();
    }).catch(function(e){syncFlash("Failed ("+e.message+") — is the token valid with gist scope?");});
  });
  $("syncForget").addEventListener("click",function(){
    SYNC.on=false;SYNC.token="";SYNC.gist="";LS.set("wa-sync",null);reflectSync();syncFlash("Disconnected — local tracking only.");
  });

