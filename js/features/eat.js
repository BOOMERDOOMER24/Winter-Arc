/* Winter Arc — js/features/eat.js
   Recipes tab (id still p-eat / t-eat): my recipes (wa-mymeals) + food notes; the editor code is in meals.js
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- EAT ---------- */
  function renderEat(){
    var ms=myMeals(),el=$("eatMeals");el.innerHTML="";
    if(!ms.length)el.innerHTML='<p class="empty">No recipes yet. Tap <b>Edit recipes</b>, or tick <b>Save as recipe</b> when you log something new.</p>';
    ms.forEach(function(m){var d=document.createElement("div");d.className="meal";
      d.innerHTML='<div class="mh"><b>'+esc(m.nm)+'</b><span class="kc">'+m.kc+' kcal'+(m.p>0?' · '+m.p+'g':'')+'</span></div>'+(m.ds?'<p>'+esc(m.ds)+'</p>':'');el.appendChild(d);});
    $("eatNotes").value=prof().eatNotes||"";$("eatSaved").textContent="";
  }
  var eatT=null;
  $("eatNotes").addEventListener("input",function(){clearTimeout(eatT);eatT=setTimeout(function(){var p=prof();p.eatNotes=$("eatNotes").value;saveProf(p);$("eatSaved").textContent="Saved ✓";},500);});

