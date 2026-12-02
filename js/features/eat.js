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
    // "Share" on my recipes that aren't in the library yet (by name)
    var shared={};libList("meals").forEach(function(x){shared[String(x.nm).toLowerCase()]=1;});
    [].forEach.call(el.querySelectorAll(".meal"),function(d,i){var m=ms[i];if(!m||shared[m.nm.toLowerCase()])return;
      var b=document.createElement("button");b.className="reset";b.textContent="share with everyone";
      b.addEventListener("click",function(){var o={nm:m.nm,kc:m.kc};if(m.p>0)o.p=m.p;if(m.ds)o.ds=m.ds;libPut("meals",libId("L"),o);renderEat();});
      d.appendChild(b);});
    renderLibMeals();
  }
  var LIB_EDIT=null;
  function renderLibMeals(){
    var el=$("libMeals"),ls=libList("meals"),mine={};el.innerHTML="";
    myMeals().forEach(function(m){mine[m.nm.toLowerCase()]=1;});
    if(!ls.length){el.innerHTML='<p class="empty">Nothing shared yet. Tap <b>share with everyone</b> on one of your recipes.</p>';return;}
    ls.forEach(function(m){
      var row=document.createElement("div");row.className="entry";
      if(LIB_EDIT===m.id){
        row.innerHTML='<input type="text" class="tx" aria-label="Name"><input type="number" inputmode="numeric" aria-label="kcal" style="width:70px"><input type="number" inputmode="numeric" aria-label="Protein g" style="width:60px"><button class="btn">Save</button>';
        var ins=row.querySelectorAll("input");ins[0].value=m.nm;ins[1].value=m.kc;ins[2].value=m.p||"";
        row.querySelector(".btn").addEventListener("click",function(){var nm=ins[0].value.trim(),kc=parseInt(ins[1].value,10),p=parseInt(ins[2].value,10);
          if(!nm||!(kc>0))return;var o={nm:nm,kc:kc,by:m.by};if(p>0)o.p=p;if(m.ds)o.ds=m.ds;libPut("meals",m.id,o);LIB_EDIT=null;renderEat();});
      }else{
        row.innerHTML='<span style="flex:1">'+esc(m.nm)+' <span class="meta">· '+esc(m.by||"?")+'</span></span><span class="mono" style="color:var(--accent)">'+m.kc+(m.p>0?' · '+m.p+'g':'')+'</span>';
        if(!mine[String(m.nm).toLowerCase()]){var add=document.createElement("button");add.className="again";add.textContent="+ mine";add.setAttribute("aria-label","Add "+m.nm+" to my recipes");
          add.addEventListener("click",function(){var ms=myMeals(),o={id:"m"+Date.now().toString(36),nm:m.nm,kc:+m.kc,ds:m.ds||""};if(m.p>0)o.p=+m.p;ms.push(o);LS.set("wa-mymeals",ms);renderEat();});row.appendChild(add);}
        var edb=document.createElement("button");edb.className="del";edb.textContent="✎";edb.setAttribute("aria-label","Edit "+m.nm);
        edb.addEventListener("click",function(){LIB_EDIT=m.id;renderLibMeals();});row.appendChild(edb);
        var del=document.createElement("button");del.className="del";del.textContent="×";del.setAttribute("aria-label","Remove "+m.nm+" from the shared recipes");
        del.addEventListener("click",function(){libDel("meals",m.id);renderEat();});row.appendChild(del);
      }
      el.appendChild(row);
    });
  }
  var eatT=null;
  $("eatNotes").addEventListener("input",function(){clearTimeout(eatT);eatT=setTimeout(function(){var p=prof();p.eatNotes=$("eatNotes").value;saveProf(p);$("eatSaved").textContent="Saved ✓";},500);});

