/* Winter Arc — js/features/shop.js
   Shop tab
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- SHOP ---------- */
  function renderShop(){
    var p=prof(),checked=LS.get("wa-shop",{}),el=$("shList");el.innerHTML="";
    if(!p.shop.length){el.innerHTML='<p class="empty">Your list is empty — add items below.</p>';return;}
    var ul=document.createElement("ul");ul.className="buy";
    p.shop.forEach(function(it,i){
      var li=document.createElement("li"),lab=document.createElement("label");
      var cb=document.createElement("input");cb.type="checkbox";cb.checked=!!checked[it.id];
      cb.addEventListener("change",function(){var c=LS.get("wa-shop",{});c[it.id]=cb.checked;LS.set("wa-shop",c);});
      var tx=document.createElement("span");tx.className="txt";tx.textContent=it.nm;
      var pr=document.createElement("span");pr.className="pr";pr.textContent=it.pr||"";
      var del=document.createElement("button");del.className="del";del.setAttribute("aria-label","Remove "+it.nm);del.textContent="×";
      del.addEventListener("click",function(ev){ev.preventDefault();var q=prof();q.shop.splice(i,1);saveProf(q);renderShop();});
      var edb=document.createElement("button");edb.className="del";edb.textContent="✎";edb.setAttribute("aria-label","Edit "+it.nm);
      edb.addEventListener("click",function(ev){ev.preventDefault();
        li.innerHTML='<div class="xrow" style="padding:8px 0"><input type="text" class="tx" aria-label="Item"><input type="text" class="tx" aria-label="Price (optional)" style="flex:none;width:80px"><button class="btn">Save</button></div>';
        var ins=li.querySelectorAll("input");ins[0].value=it.nm;ins[1].value=it.pr||"";ins[0].focus();
        li.querySelector(".btn").addEventListener("click",function(){var nm=ins[0].value.trim();if(!nm){ins[0].focus();return;}
          var q=prof(),x=q.shop.filter(function(s){return s.id===it.id;})[0];if(x){x.nm=nm;x.pr=ins[1].value.trim();saveProf(q);}renderShop();});});
      lab.appendChild(cb);lab.appendChild(tx);lab.appendChild(pr);lab.appendChild(edb);lab.appendChild(del);li.appendChild(lab);ul.appendChild(li);
    });
    el.appendChild(ul);
  }
  $("shAdd").addEventListener("click",function(){
    var nm=$("shName").value.trim();if(!nm){$("shName").focus();return;}
    var p=prof();p.shop.push({id:"s"+Date.now().toString(36),nm:nm,pr:$("shPr").value.trim()});saveProf(p);
    $("shName").value="";$("shPr").value="";renderShop();
  });
  $("shUncheck").addEventListener("click",function(){LS.set("wa-shop",{});renderShop();});

