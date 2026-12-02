/* Winter Arc — js/features/recover.js
   Restore MY account from an earlier version of the gist (Stats → Backup). GitHub keeps every
   revision of a gist, so a mix-up (e.g. the person-switch bug fixed in 2026-12-02.9) can be undone.
   Restoring = this phone's personal data becomes exactly that version's data for my account, stamped
   "now" so it wins everywhere: sections overwritten, items the current gist has but the old version
   didn't are tombstoned (days → {}, sessions/acts → {del:true}). Only MY account changes; other
   people, the board's other columns, library and people list are untouched.
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  function ghGet(url){return fetch(url,{headers:ghHeaders(),cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("read "+r.status);return r.json();});}
  function listVersions(){return ghGet("https://api.github.com/gists/"+SYNC.gist+"/commits?per_page=100").then(function(a){return (a||[]).map(function(c){return {v:c.version,at:c.committed_at};});});}
  // my account inside one gist version: {profile, board} (profile combined from id + name keys)
  function versionData(v){
    return ghGet("https://api.github.com/gists/"+SYNC.gist+"/"+v).then(function(j){var fs=j.files||{};
      return Promise.all([fileText(fs[GIST_FILE]),fileText(fs[PROF_FILE])]);}).then(function(t){
      var c=parseObj(t[0],"board file"),pr=parseObj(t[1],"profiles file"),ps=pr.profiles||c.profiles||{},me=SYNC.name,id=myId();
      return {profile:combineProfiles(id?ps[id]:null,me?ps[me]:null),board:((c.board||{})[me])||{}};
    });
  }
  function summarise(d){
    var days=Object.keys((d.profile&&d.profile.days)||{}).filter(function(k){var v=d.profile.days[k].v;return v&&!isEmptyVal(v);});
    var bd=Object.keys(d.board||{});
    var last=days.concat(bd).sort().pop();
    return {days:Math.max(days.length,bd.length),last:last,lastKc:last?(d.board[last]||(d.profile&&d.profile.days[last]?dayTotal(d.profile.days[last].v):0)):0};
  }
  function restoreVersion(d){
    var p=d.profile||{v:1,sec:{}},cur=combineProfiles((PROF_RAW.profiles||{})[myId()],(PROF_RAW.profiles||{})[SYNC.name])||{};
    // stamp newer than anything in the account now (phones' clocks can be ahead), so the restore wins
    var now=Date.now();[cur.sec||{}].concat(ITEM_MAPS.map(function(im){return cur[im.field]||{};})).forEach(function(m){
      Object.keys(m).forEach(function(k){var t=+(m[k]&&m[k].ts)||0;if(t>=now)now=t+1;});});
    wipePersonal();
    var sts={};
    SYNC_KEYS.forEach(function(k){var s=(p.sec||{})[k];if(s&&s.v!=null)LS.raw(k,s.v);sts[k]=now;});
    LS.raw("wa-sects-ts",sts);
    ITEM_MAPS.forEach(function(im){
      var items={},mts={},old=p[im.field]||{},now2=now;
      Object.keys(old).forEach(function(k){items[k]=old[k].v;mts[k]=now2;});
      Object.keys(cur[im.field]||{}).forEach(function(k){if(k in items)return;
        items[k]=im.key==="wa-meals"?{}:{id:k,del:true};mts[k]=now2;});
      if(im.key==="wa-meals")Object.keys(d.board||{}).forEach(function(day){  // versions before account sync: board only
        if(items[day]&&!isEmptyVal(items[day]))return;var v=d.board[day],kc=typeof v==="number"?v:(v===true?goalForPerson(SYNC.name,day):0);
        if(kc>0){items[day]={_x:[{nm:"Restored",kc:kc}]};mts[day]=now2;}});
      LS.raw(im.key,items);LS.raw(im.ts,mts);
    });
  }
  function renderRecover(list){
    var el=$("recWrap");el.hidden=false;
    if(!list){el.innerHTML='<p class="sub">Loading versions…</p>';return;}
    if(!list.length){el.innerHTML='<p class="empty">No versions found.</p>';return;}
    el.innerHTML='<p class="sub" style="margin-top:0">Pick a time <b>before</b> things went wrong. You\'ll see a preview first.</p>';
    list.slice(0,60).forEach(function(x){
      var row=document.createElement("div");row.className="entry";
      var dt=new Date(x.at);row.innerHTML='<span style="flex:1" class="mono">'+dt.toLocaleDateString("en-GB",{day:"numeric",month:"short"})+' '+dt.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})+'</span>';
      var b=document.createElement("button");b.className="again";b.textContent="preview";
      b.addEventListener("click",function(){b.textContent="…";versionData(x.v).then(function(d){
        var s=summarise(d);
        row.innerHTML='<span style="flex:1"><span class="mono">'+dt.toLocaleString("en-GB")+'</span><br><span class="meta">'+esc(SYNC.name)+': '+s.days+' days logged'+(s.last?' · last '+fmtDay(s.last)+' '+s.lastKc+' kcal':'')+'</span></span>';
        var go=document.createElement("button");go.className="btn";go.textContent="Restore this";
        go.addEventListener("click",function(){
          if(go.textContent!=="Sure? Tap again"){go.textContent="Sure? Tap again";return;}
          readGist().then(function(){restoreVersion(d);return syncOnce();}).then(function(){
            $("recWrap").hidden=true;flash("Restored "+SYNC.name+"'s account from "+dt.toLocaleString("en-GB")+" ✓");renderTab(curTab());
          }).catch(function(e){flash("Restore failed ("+e.message+")");});
        });row.appendChild(go);
      }).catch(function(e){b.textContent="preview";flash("Couldn't load that version ("+e.message+")");});});
      row.appendChild(b);el.appendChild(row);
    });
  }
  $("recBtn").addEventListener("click",function(){
    if(!SYNC.on||!SYNC.name){flash("Connect and pick your name first.");return;}
    if(!$("recWrap").hidden){$("recWrap").hidden=true;return;}
    renderRecover(null);listVersions().then(renderRecover).catch(function(e){$("recWrap").hidden=true;flash("Couldn't list versions ("+e.message+")");});
  });
