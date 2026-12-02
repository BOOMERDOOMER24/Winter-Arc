/* Winter Arc — js/features/eat.js
   Eat tab
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- EAT ---------- */
  function renderEat(){
    var ms=myMeals(),tot=0,el=$("eatMeals");el.innerHTML="";
    if(!ms.length)el.innerHTML='<p class="empty">No meal plan yet. Add your own meals below.</p>';
    ms.forEach(function(m){tot+=m.kc;var d=document.createElement("div");d.className="meal";
      d.innerHTML='<div class="mh"><b>'+esc(m.nm)+'</b><span class="kc">'+m.kc+' kcal'+(m.p>0?' · '+m.p+'g':'')+'</span></div>'+(m.ds?'<p>'+esc(m.ds)+'</p>':'');el.appendChild(d);});
    $("eatKcal").textContent=tot.toLocaleString();$("eatGoal").textContent=myGoal().toLocaleString();
    $("eatNotes").value=prof().eatNotes||"";$("eatSaved").textContent="";
  }
  $("eatEdit").addEventListener("click",function(){show("meals");if($("edWrap").hidden)$("edToggle").click();$("edWrap").scrollIntoView({block:"start"});});
  var eatT=null;
  $("eatNotes").addEventListener("input",function(){clearTimeout(eatT);eatT=setTimeout(function(){var p=prof();p.eatNotes=$("eatNotes").value;saveProf(p);$("eatSaved").textContent="Saved ✓";},500);});

