/* Winter Arc — js/features/today.js
   Today tab
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- TODAY ---------- */
  function nextDay(){var n=prof().split.length||1;var r=+LS.get("wa-rot",0)||0;return ((r%n)+n)%n;}
  function renderToday(){
    var p=prof();renderHeader();renderLive();
    var nb=$("noteBanner");nb.hidden=!p.note;if(p.note)nb.innerHTML='<span>📌</span><span>'+esc(p.note)+'</span>';
    $("setupHint").hidden=!!(p.goalKg||p.split.length);
    var ws=LS.get("wa-weights",[]);
    if(ws.length){
      var cur=ws[ws.length-1].w,dlt=cur-ws[0].w;
      $("dashW").textContent=cur.toFixed(1);
      $("dashWd").innerHTML=(dlt>=0?'<span class="up">▲ +':'<span class="down">▼ ')+dlt.toFixed(1)+" kg</span> since start";
    }else{$("dashW").textContent="—";$("dashWd").textContent="log it in Stats";}
    if(p.goalKg){
      $("dashGoalSub").textContent="target "+p.goalKg+" kg";
      $("dashGoal").textContent=ws.length?((p.goalKg-ws[ws.length-1].w>=0?"+":"")+(p.goalKg-ws[ws.length-1].w).toFixed(1)):"—";
    }else{$("dashGoal").textContent="—";$("dashGoalSub").textContent="set a goal in Stats";}
    var pills=$("dayPills");pills.innerHTML="";
    if(!p.split.length){$("nextTitle").textContent="No split yet";$("nextList").textContent="Add your training days in the Train tab.";$("doneBtn").hidden=true;$("woStart").hidden=true;return;}
    $("doneBtn").hidden=false;$("woStart").hidden=false;
    var nd=nextDay();
    p.split.forEach(function(d,i){var b=document.createElement("button");b.className="pill";b.textContent="Day "+(i+1);
      b.setAttribute("aria-pressed",i===nd?"true":"false");
      b.addEventListener("click",function(){LS.set("wa-rot",i);renderToday();});pills.appendChild(b);});
    $("nextTitle").textContent=p.split[nd].t||("Day "+(nd+1));
    $("nextList").textContent=p.split[nd].ex.map(function(e){return e.nm;}).join(" · ")||"No exercises yet";
  }
  $("doneBtn").addEventListener("click",function(){LS.set("wa-rot",nextDay()+1);renderToday();});
  $("toTrain").addEventListener("click",function(){show("train");try{history.replaceState(null,"","#train");}catch(e){}window.scrollTo({top:0});});

