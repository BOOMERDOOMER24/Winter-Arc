/* Winter Arc — js/features/stats.js
   Stats tab: profile, bodyweight, lifts, backup/restore
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- PROFILE (in Stats) ---------- */
  function renderProfile(){var p=prof();$("pfGoal").value=p.goalKg||"";$("pfNote").value=p.note||"";
    $("wTitle").textContent="Bodyweight"+(p.goalKg?" → "+p.goalKg+" kg":"");}
  $("pfSave").addEventListener("click",function(){
    var p=prof(),g=parseFloat($("pfGoal").value);
    p.goalKg=(!isNaN(g)&&g>=30&&g<=200)?g:null;p.note=$("pfNote").value.trim();saveProf(p);
    renderProfile();renderHeader();renderWeight();$("pfMsg").textContent="Saved ✓";
  });

  /* ---------- BODYWEIGHT ---------- */
  function renderWeight(){
    var ws=LS.get("wa-weights",[]),goal=prof().goalKg;
    var wrap=$("wChartWrap");
    var vals=ws.map(function(e){return e.w;});if(goal)vals.push(goal);
    var lo=vals.length?Math.floor(Math.min.apply(null,vals))-2:60,hi=vals.length?Math.ceil(Math.max.apply(null,vals))+2:80;
    var W=320,H=120,pad=6;
    function y(v){return H-pad-((v-lo)/(hi-lo))*(H-2*pad);}
    var svg='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Bodyweight trend">';
    if(goal){svg+='<line class="goal" x1="0" y1="'+y(goal).toFixed(1)+'" x2="'+W+'" y2="'+y(goal).toFixed(1)+'"/>';
      svg+='<text class="glabel" x="'+(W-2)+'" y="'+(y(goal)-4).toFixed(1)+'" text-anchor="end">'+goal+' goal</text>';}
    if(ws.length>=2){
      var n=ws.length,step=W/(n-1),pts=ws.map(function(e,i){return [i*step,y(e.w)];});
      var dLine=pts.map(function(p,i){return (i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1);}).join(" ");
      svg+='<path class="area" d="'+dLine+" L "+W+" "+(H-pad)+" L 0 "+(H-pad)+' Z"/><path class="line" d="'+dLine+'"/>';
      svg+='<circle class="dot" cx="'+pts[n-1][0].toFixed(1)+'" cy="'+pts[n-1][1].toFixed(1)+'" r="3.5"/>';
    }
    svg+='</svg>';if(ws.length<2)svg+='<p class="empty">Log a few days to see your trend line.</p>';
    wrap.innerHTML=svg;
    var el=$("wEntries");el.innerHTML="";
    if(!ws.length){el.innerHTML='<p class="empty">No weigh-ins yet.</p>';return;}
    ws.slice(-8).reverse().forEach(function(e,i){
      var row=document.createElement("div");row.className="entry";
      row.innerHTML='<span class="meta">'+fmtDay(e.d)+'</span><span style="flex:1"></span><span class="mono" style="font-weight:600">'+e.w.toFixed(1)+' kg</span>';
      if(i===0){var del=document.createElement("button");del.className="del";del.setAttribute("aria-label","Delete latest");del.textContent="×";
        del.addEventListener("click",function(){var a=LS.get("wa-weights",[]);a.pop();LS.set("wa-weights",a);renderWeight();renderHeader();});row.appendChild(del);}
      el.appendChild(row);
    });
  }
  $("wSave").addEventListener("click",function(){
    var v=parseFloat($("wInput").value);if(isNaN(v)||v<30||v>200){$("wInput").focus();return;}
    var ws=LS.get("wa-weights",[]),t=todayISO();
    if(ws.length&&ws[ws.length-1].d===t){ws[ws.length-1].w=v;}else{ws.push({d:t,w:v});}
    LS.set("wa-weights",ws);$("wInput").value="";renderWeight();renderHeader();
  });

  /* ---------- LIFTS: options = my split's exercises + anything already logged ---------- */
  var LEGACY_LIFTS={bench:"Flat Bench",incline:"Incline Press",dips:"Weighted Dips",trap:"Trap-bar Deadlift",ohext:"Overhead Triceps Ext.",pulldown:"Lat Pulldown"};
  function liftKey(nm){return "x:"+nm.toLowerCase().replace(/\s+/g," ").trim();}
  function fillLiftSel(){
    var sel=$("liftSel"),cur=sel.value||LS.get("wa-liftsel",""),seen={},opts=[];
    prof().split.forEach(function(d){d.ex.forEach(function(e){var k=liftKey(e.nm);if(!seen[k]){seen[k]=1;opts.push([k,e.nm]);}});});
    var all=LS.get("wa-lifts",{});
    Object.keys(all).forEach(function(k){if(!seen[k]&&all[k]&&all[k].length){seen[k]=1;opts.push([k,LEGACY_LIFTS[k]||(LS.get("wa-liftnames",{})[k])||k.replace(/^x:/,"")]);}});
    sessionsList().forEach(function(s){s.ex.forEach(function(e){if(!seen[e.key]){seen[e.key]=1;opts.push([e.key,e.nm]);}});});
    sel.innerHTML="";
    if(!opts.length){var o=document.createElement("option");o.value="";o.textContent="Add exercises in Train first";sel.appendChild(o);sel.disabled=true;return;}
    sel.disabled=false;
    opts.forEach(function(o){var e=document.createElement("option");e.value=o[0];e.textContent=o[1];sel.appendChild(e);});
    if(seen[cur])sel.value=cur;
  }
  // sets come from finished workouts (wa-sessions) + manual sets saved here (wa-lifts); tap a set to edit/delete it
  var LIFT_EDIT=null;
  function renderLifts(){
    var key=$("liftSel").value,el=$("liftEntries");el.innerHTML="";
    if(!key){el.innerHTML='<p class="empty">No exercises to track yet.</p>';return;}
    var list=liftSets(key);
    if(!list.length){el.innerHTML='<p class="empty">No sets logged for this lift yet.</p>';return;}
    var best=0;list.forEach(function(e){var o=e1rm(e.w,e.r);if(o>best)best=o;});
    list.slice(-8).reverse().forEach(function(e){
      var o=e1rm(e.w,e.r),row=document.createElement("div"),id=e.src+":"+(e.src==="m"?e.i:e.sid+":"+e.ei+":"+e.si);
      row.className="entry"+(o===best?" best":"");
      if(LIFT_EDIT===id){
        row.innerHTML='<span class="meta">'+fmtDay(e.d)+'</span><input type="number" class="le-w" inputmode="decimal" step="0.5" min="0" value="'+e.w+'" aria-label="kg" style="width:76px"><input type="number" class="le-r" inputmode="numeric" min="1" value="'+e.r+'" aria-label="reps" style="width:64px"><button class="btn" data-le="save">Save</button><button class="del" data-le="del" aria-label="Delete set">×</button>';
        row.querySelector('[data-le="save"]').addEventListener("click",function(){
          var w=parseFloat(row.querySelector(".le-w").value),r=parseInt(row.querySelector(".le-r").value,10);
          if(isNaN(w)||w<0||isNaN(r)||r<1)return;saveLiftSet(key,e,w,r);});
        row.querySelector('[data-le="del"]').addEventListener("click",function(){saveLiftSet(key,e,0,0);});
      }else{
        row.innerHTML='<span class="meta">'+fmtDay(e.d)+'</span><button class="le-open mono" style="flex:1" aria-label="Edit set">'+e.w+' kg × '+e.r+'</button><span class="e1">'+o+' e1RM</span>';
        row.querySelector(".le-open").addEventListener("click",function(){LIFT_EDIT=id;renderLifts();});
      }
      el.appendChild(row);
    });
  }
  function saveLiftSet(key,e,w,r){
    if(e.src==="m"){var a=LS.get("wa-lifts",{}),l=a[key]||[];if(r>0)l[e.i]={d:e.d,w:w,r:r};else l.splice(e.i,1);a[key]=l;LS.set("wa-lifts",a);}
    else editSessionSet(e.sid,e.ei,e.si,w,r);
    LIFT_EDIT=null;renderLifts();renderWoHist();
  }
  function renderWoHist(){
    var el=$("woHist");if(!el)return;el.innerHTML="";
    var ss=sessionsList().slice(-10).reverse();
    if(!ss.length){el.innerHTML='<p class="empty">No workouts yet. Start one on Today.</p>';return;}
    ss.forEach(function(s){
      var n=0;s.ex.forEach(function(e){n+=e.sets.length;});
      var row=document.createElement("div");row.className="entry";
      row.innerHTML='<span class="meta">'+fmtDay(s.d)+'</span><span style="flex:1">'+esc(s.t||"Workout")+'</span><span class="meta">'+s.ex.length+' ex · '+n+' sets</span>';
      var del=document.createElement("button");del.className="del";del.textContent="×";del.setAttribute("aria-label","Delete workout "+fmtDay(s.d));
      del.addEventListener("click",function(){deleteSession(s.id);renderWoHist();renderLifts();});
      row.appendChild(del);el.appendChild(row);
    });
  }
  $("liftSel").addEventListener("change",function(){LS.set("wa-liftsel",$("liftSel").value);LIFT_EDIT=null;renderLifts();});
  $("liftSave").addEventListener("click",function(){
    var w=parseFloat($("liftW").value),r=parseInt($("liftR").value,10),key=$("liftSel").value;
    if(!key)return;
    if(isNaN(w)||w<0||isNaN(r)||r<1){($("liftW").value?$("liftR"):$("liftW")).focus();return;}
    var all=LS.get("wa-lifts",{});(all[key]=all[key]||[]).push({d:todayISO(),w:w,r:r});
    if(all[key].length>60)all[key]=all[key].slice(-60);
    var names=LS.get("wa-liftnames",{});names[key]=$("liftSel").selectedOptions[0].textContent;LS.set("wa-liftnames",names);
    LS.set("wa-lifts",all);$("liftW").value="";$("liftR").value="";renderLifts();
  });

  /* ---------- BACKUP / EXPORT ---------- */
  var BK_KEYS=["wa-weights","wa-lifts","wa-liftnames","wa-profile","wa-mymeals","wa-meals","wa-recent","wa-shop","wa-sessions","wa-acts","wa-goalhist","wa-mygoal","wa-myprotein"];
  function allData(){var d={app:"winter-arc",v:2};BK_KEYS.forEach(function(k){d[k]=LS.get(k,null);});
    // v1 field names, so an older app version can still restore weights/lifts
    d.weights=d["wa-weights"]||[];d.lifts=d["wa-lifts"]||{};return d;}
  function flash(m){$("expMsg").textContent=m;}
  $("expBtn").addEventListener("click",function(){
    var txt=JSON.stringify(allData());
    function fallback(){$("impWrap").hidden=false;var ta=$("impText");ta.value=txt;ta.focus();ta.select();flash("Select the text above and copy it manually.");}
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(function(){flash("Copied ✓ — keep it somewhere safe.");},fallback);
    }else fallback();
  });
  $("impToggle").addEventListener("click",function(){$("impWrap").hidden=!$("impWrap").hidden;if(!$("impWrap").hidden)$("impText").focus();});
  $("impBtn").addEventListener("click",function(){
    try{var d=JSON.parse($("impText").value);
      if(!d||d.app!=="winter-arc"){flash("That doesn't look like a Winter Arc backup.");return;}
      if(d.v>=2){BK_KEYS.forEach(function(k){if(d[k]!=null)LS.set(k,d[k]);});}
      else{ // v1 backups
        LS.set("wa-weights",Array.isArray(d.weights)?d.weights:[]);
        LS.set("wa-lifts",(d.lifts&&typeof d.lifts==="object")?d.lifts:{});
        if(d.mymeals)LS.set("wa-mymeals",d.mymeals);if(d.meals)LS.set("wa-meals",d.meals);if(d.recent)LS.set("wa-recent",d.recent);
      }
      $("impWrap").hidden=true;$("impText").value="";flash("Restored ✓");
      fillLiftSel();renderProfile();renderWeight();renderLifts();renderHeader();
    }catch(e){flash("Couldn't read that — check you pasted the whole thing.");}
  });

