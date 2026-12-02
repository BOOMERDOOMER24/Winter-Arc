/* Winter Arc — js/features/workout.js
   Workout mode (#8): log a session live while training.
   wa-live     = the running session, THIS device only (not synced): {id, d, t, day, ex:[{key, nm, sets:[{w, r, done}]}]}
   wa-sessions = finished sessions, synced per session (ITEM_MAPS → profile.sessions):
                 {id: {id, d, t, ex:[{key, nm, sets:[{w, r}]}]}}  delete = {id, del:true}
   The lift tracker (stats.js) reads sessions + old manual sets in wa-lifts, so nothing is stored twice.
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  var WO_STEP=2.5;
  // "3 × 6–8" → 3, "3x8" → 3, "2–3 sets" → 2, "3 × 10–15/side" → 3; unparseable → 3
  function parseSets(rx){
    var m=String(rx||"").match(/(\d+)\s*(?:[–-]\s*\d+\s*)?(?:×|x\b|x(?=\d)|sets?\b)/i);
    var n=m?parseInt(m[1],10):3;return n>=1&&n<=10?n:3;
  }
  // reps after the ×: "3 × 6–8" → 6 (lower bound); none → 8
  function parseReps(rx){var m=String(rx||"").match(/(?:×|x)\s*(\d+)/i);var n=m?parseInt(m[1],10):8;return n>=1&&n<=50?n:8;}
  function sessionsMap(){var s=LS.get("wa-sessions",{});return (s&&typeof s==="object")?s:{};}
  function sessionsList(){
    var m=sessionsMap();
    return Object.keys(m).map(function(k){return m[k];}).filter(function(s){return s&&!s.del&&s.d;})
      .sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:(a.id<b.id?-1:1);});
  }
  // every logged set of one exercise: sessions + old manual sets (Stats). src tells where to edit it.
  function liftSets(key){
    var out=[];
    ((LS.get("wa-lifts",{})[key])||[]).forEach(function(e,i){out.push({d:e.d,w:+e.w,r:+e.r,src:"m",i:i});});
    sessionsList().forEach(function(s){(s.ex||[]).forEach(function(e,ei){if(e.key!==key)return;
      (e.sets||[]).forEach(function(st,si){out.push({d:s.d,w:+st.w,r:+st.r,src:"s",sid:s.id,ei:ei,si:si});});});});
    return out.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0;});
  }
  // what I did last time for this exercise: sets of the newest session, else the newest manual set
  function lastFor(key){
    var ss=sessionsList();
    for(var i=ss.length-1;i>=0;i--){var ex=(ss[i].ex||[]).filter(function(e){return e.key===key&&e.sets&&e.sets.length;})[0];if(ex)return ex.sets;}
    var man=(LS.get("wa-lifts",{})[key])||[];return man.length?[man[man.length-1]]:null;
  }
  function liveGet(){var l=LS.get("wa-live",null);return l&&l.ex?l:null;}
  function liveSet(l){if(l)LS.set("wa-live",l);else{try{localStorage.removeItem("wa-live");}catch(e){}}}
  function exFor(nm,rx){
    var key=liftKey(nm),last=lastFor(key),n=parseSets(rx),sets=[];
    for(var i=0;i<n;i++){var l=last?(last[Math.min(i,last.length-1)]):null;sets.push({w:l?+l.w:0,r:l?+l.r:parseReps(rx),done:false});}
    return {key:key,nm:nm,sets:sets};
  }
  function startWorkout(){
    var p=prof();if(!p.split.length)return;
    var di=nextDay(),day=p.split[di];
    liveSet({id:"w"+Date.now().toString(36),d:todayISO(),t:day.t||("Day "+(di+1)),day:di,
      ex:day.ex.map(function(e){return exFor(e.nm,e.rx);})});
    renderToday();
  }
  function knownExercises(){
    var seen={},out=[];
    prof().split.forEach(function(d){d.ex.forEach(function(e){var k=e.nm.toLowerCase();if(!seen[k]){seen[k]=1;out.push(e.nm);}});});
    sessionsList().forEach(function(s){(s.ex||[]).forEach(function(e){var k=e.nm.toLowerCase();if(!seen[k]){seen[k]=1;out.push(e.nm);}});});
    return out;
  }
  function renderLive(){
    var l=liveGet(),box=$("woLive");
    $("woNext").hidden=!!l;box.hidden=!l;if(!l)return;
    var h='<h3 style="margin-bottom:4px">'+esc(l.t)+' <span class="daytag">LIVE</span></h3><p class="sub" style="margin-top:0">−/+ or tap a number to type · ✓ when a set is done</p>';
    l.ex.forEach(function(e,ei){
      h+='<div class="wo-ex"><div class="wo-h"><b>'+esc(e.nm)+'</b><button class="del" data-a="rmex" data-e="'+ei+'" aria-label="Remove '+esc(e.nm)+'">×</button></div>';
      e.sets.forEach(function(s,si){
        h+='<div class="wo-set'+(s.done?' done':'')+'"><span class="wo-n">'+(si+1)+'</span>'
          +'<button class="pm" data-a="w-" data-e="'+ei+'" data-s="'+si+'" aria-label="Less weight">−</button><input type="number" inputmode="decimal" step="0.5" min="0" class="wo-in" data-f="w" data-e="'+ei+'" data-s="'+si+'" value="'+s.w+'" aria-label="kg set '+(si+1)+'"><button class="pm" data-a="w+" data-e="'+ei+'" data-s="'+si+'" aria-label="More weight">+</button><span class="wo-u">kg</span>'
          +'<button class="pm" data-a="r-" data-e="'+ei+'" data-s="'+si+'" aria-label="Fewer reps">−</button><input type="number" inputmode="numeric" step="1" min="1" class="wo-in wo-r" data-f="r" data-e="'+ei+'" data-s="'+si+'" value="'+s.r+'" aria-label="reps set '+(si+1)+'"><button class="pm" data-a="r+" data-e="'+ei+'" data-s="'+si+'" aria-label="More reps">+</button>'
          +'<button class="wo-ok" data-a="ok" data-e="'+ei+'" data-s="'+si+'" aria-pressed="'+(s.done?"true":"false")+'" aria-label="Set '+(si+1)+' done">✓</button></div>';
      });
      h+='<button class="reset" data-a="addset" data-e="'+ei+'">+ set</button></div>';
    });
    h+='<div class="xrow" style="margin-top:12px"><input type="text" class="tx" id="woExName" list="woExList" placeholder="+ exercise" aria-label="Add exercise"><button class="btn ghost" data-a="addex">Add</button></div>';
    h+='<datalist id="woExList">'+knownExercises().map(function(n){return '<option value="'+esc(n)+'">';}).join("")+'</datalist>';
    h+='<div class="field" style="margin-top:12px"><button class="btn" data-a="finish">Finish workout</button><button class="btn ghost" data-a="discard">Discard</button></div><p class="sub" id="woMsg" role="status" style="min-height:16px;font-size:12px;margin:4px 0 0"></p>';
    box.innerHTML=h;
  }
  function woChange(fn){var l=liveGet();if(!l)return;fn(l);liveSet(l);}
  $("woLive").addEventListener("click",function(ev){
    var b=ev.target.closest("[data-a]");if(!b)return;
    var a=b.getAttribute("data-a"),ei=+b.getAttribute("data-e"),si=+b.getAttribute("data-s");
    if(a==="finish"){finishWorkout();return;}
    if(a==="discard"){liveSet(null);renderToday();return;}
    woChange(function(l){
      var e=l.ex[ei],s=e&&e.sets[si];
      if(a==="w-"&&s)s.w=Math.max(0,Math.round((s.w-WO_STEP)*100)/100);
      if(a==="w+"&&s)s.w=Math.round((s.w+WO_STEP)*100)/100;
      if(a==="r-"&&s)s.r=Math.max(1,s.r-1);
      if(a==="r+"&&s)s.r=s.r+1;
      if(a==="ok"&&s)s.done=!s.done;
      if(a==="addset"&&e){var p=e.sets[e.sets.length-1]||{w:0,r:8};e.sets.push({w:p.w,r:p.r,done:false});}
      if(a==="rmex"&&e)l.ex.splice(ei,1);
      if(a==="addex"){var nm=($("woExName").value||"").trim();if(nm){var rx="";prof().split.forEach(function(d){d.ex.forEach(function(x){if(x.nm.toLowerCase()===nm.toLowerCase())rx=x.rx;});});l.ex.push(exFor(nm,rx));}}
    });
    renderLive();
  });
  $("woLive").addEventListener("change",function(ev){
    var i=ev.target;if(!i.classList||!i.classList.contains("wo-in"))return;
    var v=parseFloat(i.value),ei=+i.getAttribute("data-e"),si=+i.getAttribute("data-s"),f=i.getAttribute("data-f");
    woChange(function(l){var s=l.ex[ei]&&l.ex[ei].sets[si];if(!s||isNaN(v))return;s[f]=f==="r"?Math.max(1,Math.round(v)):Math.max(0,v);});
    renderLive();
  });
  function finishWorkout(){
    var l=liveGet();if(!l)return;
    var ex=l.ex.map(function(e){return {key:e.key,nm:e.nm,sets:e.sets.filter(function(s){return s.done;}).map(function(s){return {w:+s.w,r:+s.r};})};})
      .filter(function(e){return e.sets.length;});
    if(!ex.length){$("woMsg").textContent="Tick ✓ on at least one set, or Discard.";return;}
    var all=sessionsMap();all[l.id]={id:l.id,d:l.d,t:l.t,ex:ex};LS.set("wa-sessions",all);
    var names=LS.get("wa-liftnames",{}),ch=false;ex.forEach(function(e){if(names[e.key]!==e.nm){names[e.key]=e.nm;ch=true;}});if(ch)LS.set("wa-liftnames",names);
    LS.set("wa-rot",(typeof l.day==="number"?l.day:nextDay())+1);
    liveSet(null);renderToday();
  }
  function deleteSession(id){var all=sessionsMap();if(!all[id])return;all[id]={id:id,del:true};LS.set("wa-sessions",all);}
  // edit one set of a finished session (Stats → lift tracker); r<=0 deletes the set
  function editSessionSet(sid,ei,si,w,r){
    var all=sessionsMap(),s=all[sid];if(!s||s.del||!s.ex[ei]||!s.ex[ei].sets[si])return;
    s=JSON.parse(JSON.stringify(s));
    if(r>0){s.ex[ei].sets[si]={w:w,r:r};}else{s.ex[ei].sets.splice(si,1);if(!s.ex[ei].sets.length)s.ex.splice(ei,1);}
    all[sid]=s.ex.length?s:{id:sid,del:true};LS.set("wa-sessions",all);
  }
  $("woStart").addEventListener("click",startWorkout);
