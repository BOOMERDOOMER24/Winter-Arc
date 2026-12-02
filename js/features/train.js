/* Winter Arc — js/features/train.js
   Train tab + split editor
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- TRAIN ---------- */
  function renderTrain(){
    var p=prof(),v=$("trainView");v.innerHTML="";
    renderLibWos();
    if(!p.split.length){v.innerHTML='<div class="hint">No training split yet. Tap <b>Edit my split</b> to add your days and exercises, or copy one from the shared workouts below.</div>';return;}
    p.split.forEach(function(d,i){
      var c=document.createElement("div");c.className="card";
      var h='<h3><span class="daytag">DAY '+(i+1)+'</span> '+esc(d.t||"")+'</h3>';
      d.ex.forEach(function(e){h+='<div class="row"><span class="nm">'+esc(e.nm)+'</span>'+(e.rx?'<span class="rx">'+esc(e.rx)+'</span>':'')+(e.note?'<span class="note">'+esc(e.note)+'</span>':'')+'</div>';});
      c.innerHTML=h;
      var sb=document.createElement("button");sb.className="reset";sb.textContent="share with everyone";
      sb.addEventListener("click",function(){libPut("workouts",libId("W"),{t:d.t||("Day "+(i+1)),ex:d.ex.map(function(e){return {nm:e.nm,rx:e.rx||"",note:e.note||""};})});sb.textContent="shared ✓";sb.disabled=true;renderLibWos();});
      c.appendChild(sb);v.appendChild(c);
    });
  }
  function renderLibWos(){
    var el=$("libWos"),ls=libList("workouts");el.innerHTML="";
    if(!ls.length){el.innerHTML='<p class="empty">Nothing shared yet. Tap <b>share with everyone</b> under one of your days.</p>';return;}
    ls.forEach(function(wo){
      var row=document.createElement("div");row.className="entry";
      row.innerHTML='<span style="flex:1"><b>'+esc(wo.t||"Workout")+'</b> <span class="meta">· '+esc(wo.by||"?")+'</span><br><span class="meta">'+esc((wo.ex||[]).map(function(e){return e.nm;}).join(" · "))+'</span></span>';
      var add=document.createElement("button");add.className="again";add.textContent="+ my split";add.setAttribute("aria-label","Copy "+(wo.t||"workout")+" into my split");
      add.addEventListener("click",function(){var p=prof();p.split.push({t:wo.t||"",ex:(wo.ex||[]).map(function(e){return {nm:e.nm,rx:e.rx||"",note:e.note||""};})});saveProf(p);renderTrain();add.textContent="added ✓";add.disabled=true;});
      var del=document.createElement("button");del.className="del";del.textContent="×";del.setAttribute("aria-label","Remove "+(wo.t||"workout")+" from the shared workouts");
      del.addEventListener("click",function(){libDel("workouts",wo.id);renderLibWos();});
      row.appendChild(add);row.appendChild(del);el.appendChild(row);
    });
  }
  var trDraft=[];
  // ↑/↓ to reorder days and exercises in the editor
  function mvBtns(arr,i,what){
    var w=document.createElement("span");w.className="mv";
    [["↑",-1],["↓",1]].forEach(function(x){var b=document.createElement("button");b.className="mvb";b.textContent=x[0];
      b.setAttribute("aria-label","Move "+what+(x[1]<0?" up":" down"));b.disabled=(i+x[1]<0||i+x[1]>=arr.length);
      b.addEventListener("click",function(){var j=i+x[1],t=arr[i];arr[i]=arr[j];arr[j]=t;renderTrEditor();});w.appendChild(b);});
    return w;
  }
  function renderTrEditor(){
    var box=$("trDays");box.innerHTML="";
    trDraft.forEach(function(d,i){
      var c=document.createElement("div");c.className="card pad";
      c.innerHTML='<div class="xrow"><input type="text" class="tx" aria-label="Day name" placeholder="Day '+(i+1)+' name, e.g. Push"><button class="del" aria-label="Remove day">×</button></div><div class="exs"></div><button class="btn ghost" style="margin-top:8px">+ Exercise</button>';
      var nm=c.querySelector("input");nm.value=d.t||"";nm.addEventListener("input",function(){d.t=nm.value;});
      c.querySelector(".del").addEventListener("click",function(){trDraft.splice(i,1);renderTrEditor();});
      c.querySelector(".xrow").insertBefore(mvBtns(trDraft,i,"day"),c.querySelector(".xrow .del"));
      var exs=c.querySelector(".exs");
      d.ex.forEach(function(e,j){
        var r=document.createElement("div");r.className="ed";
        r.innerHTML='<div class="xrow"><input type="text" class="tx" placeholder="Exercise" aria-label="Exercise"><input type="text" class="tx" placeholder="3 × 8–10" aria-label="Sets × reps" style="flex:none;width:100px"><button class="del" aria-label="Remove exercise">×</button></div><input type="text" class="tx" placeholder="Note (optional)" aria-label="Note" style="font-size:13px;padding:8px 12px">';
        var ins=r.querySelectorAll("input");ins[0].value=e.nm||"";ins[1].value=e.rx||"";ins[2].value=e.note||"";
        ins[0].addEventListener("input",function(){e.nm=ins[0].value;});
        ins[1].addEventListener("input",function(){e.rx=ins[1].value;});
        ins[2].addEventListener("input",function(){e.note=ins[2].value;});
        r.querySelector(".del").addEventListener("click",function(){d.ex.splice(j,1);renderTrEditor();});
        r.querySelector(".xrow").insertBefore(mvBtns(d.ex,j,"exercise"),r.querySelector(".xrow .del"));
        exs.appendChild(r);
      });
      c.querySelector(".btn").addEventListener("click",function(){d.ex.push({nm:"",rx:"",note:""});renderTrEditor();});
      box.appendChild(c);
    });
  }
  $("trEdit").addEventListener("click",function(){trDraft=JSON.parse(JSON.stringify(prof().split));
    trDraft.forEach(function(d){d.ex.forEach(function(e){e._orig=e.nm;});}); // remember names to carry lift history on renameif(!trDraft.length)trDraft.push({t:"",ex:[{nm:"",rx:"",note:""}]});
    $("trEditor").hidden=false;$("trainView").hidden=true;$("trEdit").hidden=true;renderTrEditor();});
  function closeTr(){$("trEditor").hidden=true;$("trainView").hidden=false;$("trEdit").hidden=false;renderTrain();}
  $("trAddDay").addEventListener("click",function(){trDraft.push({t:"",ex:[{nm:"",rx:"",note:""}]});renderTrEditor();});
  $("trCancel").addEventListener("click",closeTr);
  $("trSave").addEventListener("click",function(){
    var p=prof();
    // renamed exercises keep their lift history (manual sets + workout sessions move to the new name)
    var keep={};trDraft.forEach(function(d){d.ex.forEach(function(e){if((e.nm||"").trim())keep[liftKey(e.nm)]=1;});});
    trDraft.forEach(function(d){d.ex.forEach(function(e){var nm=(e.nm||"").trim();if(!e._orig||!nm)return;
      var ok=liftKey(e._orig),nk=liftKey(nm);if(ok!==nk&&!keep[ok])renameLift(ok,nk,nm);});});
    p.split=trDraft.map(function(d){return {t:(d.t||"").trim(),ex:d.ex.filter(function(e){return (e.nm||"").trim();}).map(function(e){return {nm:e.nm.trim(),rx:(e.rx||"").trim(),note:(e.note||"").trim()};})};})
      .filter(function(d){return d.t||d.ex.length;});
    saveProf(p);closeTr();
  });

  function renameLift(ok,nk,nm){
    var l=LS.get("wa-lifts",{});if(l[ok]){l[nk]=(l[nk]||[]).concat(l[ok]).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0;});delete l[ok];LS.set("wa-lifts",l);}
    var ss=LS.get("wa-sessions",{}),ch=false;
    Object.keys(ss).forEach(function(id){var s=ss[id];if(!s||s.del||!s.ex)return;var hit=false;
      var c=JSON.parse(JSON.stringify(s));c.ex.forEach(function(e){if(e.key===ok){e.key=nk;e.nm=nm;hit=true;}});if(hit){ss[id]=c;ch=true;}});
    if(ch)LS.set("wa-sessions",ss);
    var n=LS.get("wa-liftnames",{});delete n[ok];n[nk]=nm;LS.set("wa-liftnames",n);
    if(LS.get("wa-liftsel","")===ok)LS.set("wa-liftsel",nk);
  }
