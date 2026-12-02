/* Winter Arc — js/features/activities.js
   .fit import (Stats): HealthFit / Apple Watch / Garmin exports → one summary per activity.
   wa-acts = {id: {id, start, d, sport, km, moving_s, elapsed_s, kcal, hr_avg, hr_max, ascent_m}} | {id, del:true}
   id = "a" + start (unix s), so importing the same file twice never duplicates it.
   Synced per activity (ITEM_MAPS → profile.acts). No GPS is ever stored.
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  var ACT_ICON={run:"🏃",ride:"🚴",walk:"🚶",hike:"🥾",swim:"🏊",gym:"🏋️",training:"🏋️",other:"⏱️"};
  function actsMap(){var a=LS.get("wa-acts",{});return (a&&typeof a==="object")?a:{};}
  function actsList(){var m=actsMap();return Object.keys(m).map(function(k){return m[k];}).filter(function(a){return a&&!a.del&&a.start;}).sort(function(a,b){return b.start-a.start;});}
  function isoLocal(unix){var d=new Date(unix*1000);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  function fmtDur(s){s=Math.round(s||0);var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0");}
  // fit session → stored summary (null when it has no start)
  function actFromSession(s){
    if(!s||!s.start)return null;
    var r=function(v,k){return v==null?null:Math.round(v*k)/k;};
    return {id:"a"+s.start,start:s.start,d:isoLocal(s.start),sport:s.sport||"other",km:s.dist_m!=null?r(s.dist_m/1000,100):null,
      moving_s:r(s.moving_s,1),elapsed_s:r(s.elapsed_s,1),kcal:s.kcal,hr_avg:s.hr_avg,hr_max:s.hr_max,ascent_m:s.ascent_m};
  }
  function importFitBuffers(bufs){
    var m=actsMap(),added=0,dup=0,bad=0;
    bufs.forEach(function(b){
      try{parseFit(b).forEach(function(s){var a=actFromSession(s);if(!a)return;if(m[a.id]&&!m[a.id].del){dup++;return;}m[a.id]=a;added++;});}
      catch(e){bad++;}
    });
    if(added)LS.set("wa-acts",m);
    return {added:added,dup:dup,bad:bad};
  }
  function renderActs(){
    var el=$("actList");if(!el)return;el.innerHTML="";
    var ls=actsList().slice(0,15);
    if(!ls.length){el.innerHTML='<p class="empty">No activities yet.</p>';return;}
    ls.forEach(function(a){
      var pace="";
      if(a.km&&a.moving_s){if(a.sport==="run"||a.sport==="walk"||a.sport==="hike"){var sk=a.moving_s/a.km;pace=Math.floor(sk/60)+":"+String(Math.round(sk%60)).padStart(2,"0")+" /km";}
        else pace=(a.km/(a.moving_s/3600)).toFixed(1)+" km/h";}
      var row=document.createElement("div");row.className="entry";
      row.innerHTML='<span class="meta">'+fmtDay(a.d)+'</span><span style="flex:1">'+(ACT_ICON[a.sport]||"⏱️")+' '+(a.km!=null?a.km.toFixed(2)+' km · ':'')+fmtDur(a.moving_s)
        +(pace?' · '+pace:'')+'</span><span class="meta">'+(a.hr_avg?'♥ '+a.hr_avg:'')+(a.kcal?' · '+a.kcal+' kcal':'')+'</span>';
      var del=document.createElement("button");del.className="del";del.textContent="×";del.setAttribute("aria-label","Delete activity "+fmtDay(a.d));
      del.addEventListener("click",function(){var m=actsMap();m[a.id]={id:a.id,del:true};LS.set("wa-acts",m);renderActs();});
      row.appendChild(del);el.appendChild(row);
    });
  }
  $("fitIn").addEventListener("change",function(){
    var files=[].slice.call(this.files||[]),inp=this;if(!files.length)return;
    $("fitMsg").textContent="Reading "+files.length+" file"+(files.length>1?"s":"")+"…";
    // one by one, so a big batch never holds everything in memory at once
    var bufs=[];var next=function(i){
      if(i>=files.length){var r=importFitBuffers(bufs);inp.value="";
        $("fitMsg").textContent="Imported "+r.added+(r.dup?" · "+r.dup+" already there":"")+(r.bad?" · "+r.bad+" unreadable":"");renderActs();return;}
      var fr=new FileReader();fr.onload=function(){bufs.push(fr.result);next(i+1);};fr.onerror=function(){next(i+1);};fr.readAsArrayBuffer(files[i]);
    };next(0);
  });
