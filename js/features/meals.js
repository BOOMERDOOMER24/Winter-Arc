/* Winter Arc — js/features/meals.js
   Meals tab: day log (+ Add meal picker), recipe editor (shown in the Recipes tab), targets UI
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ====================================================
     MEALS — personal meals + off-plan log toward a SHARED goal
     ==================================================== */
  // old shared plan: kept ONLY so days ticked with it before personal meals still count. Never shown.
  var LEGACY_MEALS=[
    {id:"bf",nm:"Breakfast",kc:950,ds:"Cereal + oats, 250g yoghurt, banana + nuts + honey, glass of milk"},
    {id:"ln",nm:"Lunch",kc:750,ds:"Mensa protein dish + carb side + bread, or a quark bowl / eggs"},
    {id:"sh",nm:"Shake",kc:320,ds:"1 scoop in 300ml whole milk"},
    {id:"sn",nm:"Snack",kc:300,ds:"Banana + nuts, or cheese on dark bread"},
    {id:"dn",nm:"Dinner",kc:700,ds:"Pick one: quark bowl ★ / tuna pasta / egg scramble / lentil bowl"}
  ];
  function myMeals(){var m=LS.get("wa-mymeals",null);return Array.isArray(m)?m:[];}
  function findMeal(id){var a=myMeals().concat(LEGACY_MEALS);for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null;}
  // day being edited in Meals: today by default; a past day picked on my calendar (never the future)
  var SEL_DAY=null;
  function selDay(){var t=todayISO();return SEL_DAY&&SEL_DAY<t?SEL_DAY:t;}
  function setSelDay(d){SEL_DAY=(d&&d<todayISO())?d:null;}
  function mealState(){
    var all=LS.get("wa-meals",{}),t=selDay();
    if(!all[t])all[t]={};
    return {all:all,day:all[t],t:t};
  }
  // a ticked meal stores its kcal at tick time, so editing meals later never rewrites history
  function dayTotal(day){
    var s=0;
    Object.keys(day||{}).forEach(function(k){
      if(k==="_x")return;var v=day[k];
      if(typeof v==="number")s+=v;else if(v===true){var m=findMeal(k);if(m)s+=m.kc;}
    });
    (day&&day._x||[]).forEach(function(x){s+=+x.kc||0;});
    return s;
  }
  function dayProtein(day){
    var s=0,pm=(day&&day._p)||{};
    Object.keys(pm).forEach(function(k){if(day[k])s+=+pm[k]||0;});
    (day&&day._x||[]).forEach(function(x){s+=+x.p||0;});
    return Math.round(s);
  }
  function saveDay(s){s.all[s.t]=s.day;LS.set("wa-meals",s.all);updateFuel();pushMyDay();renderChallenge();}
  /* ---------- day log ----------
     A day's entries: ticked meals from the old ticklist (day[mealId] = kcal, still counted and
     shown) + day._x = [{nm, kc, p?, rid?}] (rid = recipe id). New logs always go to _x, so the
     same meal can be logged any number of times. Format unchanged for older clients. */
  function logEntries(day){
    var out=[];
    Object.keys(day||{}).forEach(function(k){
      if(k.charAt(0)==="_")return;var v=day[k];if(v!==true&&typeof v!=="number")return;
      var m=findMeal(k),kc=typeof v==="number"?v:(m?m.kc:0);if(!kc)return;
      out.push({tick:k,nm:m?m.nm:k,kc:kc,p:+(((day._p||{})[k])||0)});
    });
    (day&&day._x||[]).forEach(function(x,i){out.push({xi:i,nm:x.nm,kc:+x.kc||0,p:+x.p||0,rid:x.rid});});
    return out;
  }
  function renderMeals(){
    var st=mealState(),day=st.day,el=$("logList");el.innerHTML="";
    var es=logEntries(day);
    if(!es.length)el.innerHTML='<p class="empty">Nothing logged yet. Tap <b>+ Add meal</b>.</p>';
    es.forEach(function(e){
      var row=document.createElement("div");row.className="logrow";
      row.innerHTML='<span class="lnm">'+esc(e.nm)+'</span><span class="lkc">'+e.kc+' kcal'+(e.p>0?' · '+e.p+'g':'')+'</span>';
      var again=document.createElement("button");again.className="again";again.textContent="+1";again.setAttribute("aria-label","Log "+e.nm+" again");
      again.addEventListener("click",function(){addExtra(e.nm,e.kc,e.p,e.rid);});
      var del=document.createElement("button");del.className="del";del.textContent="×";del.setAttribute("aria-label","Remove "+e.nm);
      del.addEventListener("click",function(){
        var s=mealState();
        if(e.tick){s.day[e.tick]=false;var pm=s.day._p||{};delete pm[e.tick];if(Object.keys(pm).length)s.day._p=pm;else delete s.day._p;}
        else (s.day._x||[]).splice(e.xi,1);
        saveDay(s);renderMeals();});
      row.appendChild(again);row.appendChild(del);el.appendChild(row);
    });
    var sd=selDay(),past=sd!==todayISO();
    $("pastDay").hidden=!past;$("pastDayLbl").textContent=past?fmtDay(sd):"";
    $("mealEyebrow").textContent=past?"Log for "+fmtDay(sd):"Today's log";
    if(!$("pickWrap").hidden)renderPicker();
    updateFuel();
    $("chTitle").innerHTML='<span>🔥</span><span><b>'+myGoal()+' Challenge.</b> Nov 30 → Feb 28. Log what you eat to hit your target each day.</span>';
  }
  function updateFuel(){
    var G=goalForPerson(myName_(),selDay()),day=mealState().day,tot=dayTotal(day),pct=Math.min(100,Math.round(tot/G*100));
    $("fbNow").textContent=tot.toLocaleString();$("fbGoal").textContent=G;$("lgGoal").textContent=myGoal();
    $("fbFill").style.width=pct+"%";
    var hit=tot>=G;$("fuelbar").className="fuelbar"+(hit?" hit":"");
    $("fbLeft").textContent=hit?"✓ Target hit — nice.":(G-tot).toLocaleString()+" kcal to go";
    var P=myProtein(),pr=dayProtein(day),pb=$("protbar");pb.hidden=!P&&!pr;
    $("pbNow").textContent=pr;$("pbGoal").textContent=P||"—";
    $("pbFill").style.width=(P?Math.min(100,Math.round(pr/P*100)):0)+"%";
    var ph=P&&pr>=P;pb.className="fuelbar prot"+(ph?" hit":"");
    $("pbLeft").textContent=!P?"set a protein goal in My targets":(ph?"✓ Protein goal hit.":(P-pr)+" g protein to go");
  }
  $("mealReset").addEventListener("click",function(){
    var s=mealState();s.all[s.t]={};LS.set("wa-meals",s.all);renderMeals();pushMyDay();renderChallenge();
  });

  /* ---------- + Add meal: recipes + everything logged before ---------- */
  // choices = my recipes, then every distinct meal from my whole log (most logged first, newest kcal)
  function mealChoices(){
    var seen={},out=[];
    myMeals().forEach(function(m){var k=m.nm.toLowerCase();if(seen[k])return;seen[k]=1;out.push({nm:m.nm,kc:m.kc,p:+m.p||0,rid:m.id,recipe:true,n:0});});
    libList("meals").forEach(function(m){var k=String(m.nm||"").toLowerCase();if(!k||seen[k]||!(m.kc>0))return;seen[k]=1;out.push({nm:m.nm,kc:+m.kc,p:+m.p||0,shared:m.by||"?",n:0});});
    var hist={},all=LS.get("wa-meals",{});
    Object.keys(all).sort().forEach(function(d){
      logEntries(all[d]).forEach(function(e){var k=e.nm.toLowerCase();var h=hist[k]||(hist[k]={nm:e.nm,n:0});h.n++;h.kc=e.kc;h.p=e.p;h.last=d;});
    });
    LS.get("wa-recent",[]).forEach(function(r){var k=(r.nm||"").toLowerCase();if(k&&!hist[k])hist[k]={nm:r.nm,kc:+r.kc||0,p:+r.p||0,n:0,last:""};});
    Object.keys(hist).map(function(k){return hist[k];})
      .sort(function(a,b){return b.n-a.n||(b.last>a.last?1:b.last<a.last?-1:0);})
      .forEach(function(h){var k=h.nm.toLowerCase();if(seen[k]||!(h.kc>0))return;seen[k]=1;out.push({nm:h.nm,kc:h.kc,p:h.p,n:h.n});});
    return out;
  }
  function renderPicker(){
    var q=($("pickQ").value||"").trim().toLowerCase(),el=$("pickList");el.innerHTML="";
    var cs=mealChoices().filter(function(c){return !q||c.nm.toLowerCase().indexOf(q)>=0;});
    if(!cs.length){el.innerHTML='<p class="empty">'+(q?"No match. Add it below as something new.":"No recipes or past meals yet. Add something new below.")+'</p>';return;}
    cs.forEach(function(c){
      var b=document.createElement("button");b.className="pick";b.setAttribute("role","listitem");
      b.innerHTML='<span class="pnm">'+esc(c.nm)+'</span>'+(c.recipe?'<span class="tag">recipe</span>':'')+(c.shared?'<span class="tag sh">shared · '+esc(c.shared)+'</span>':'')+'<span class="pkc">'+c.kc+' kcal'+(c.p>0?' · '+c.p+'g':'')+'</span>';
      b.addEventListener("click",function(){addExtra(c.nm,c.kc,c.p,c.rid);closePicker();});
      el.appendChild(b);
    });
  }
  function openPicker(){$("pickWrap").hidden=false;$("addMealBtn").setAttribute("aria-expanded","true");$("pickQ").value="";renderPicker();}
  function closePicker(){$("pickWrap").hidden=true;$("addMealBtn").setAttribute("aria-expanded","false");}
  $("addMealBtn").addEventListener("click",function(){if($("pickWrap").hidden)openPicker();else closePicker();});
  $("pickQ").addEventListener("input",renderPicker);
  // kcal/protein are copied into the day at log time: editing a recipe later never changes history
  function addExtra(nm,kc,p,rid){
    var e={nm:nm,kc:kc};if(p>0)e.p=p;if(rid)e.rid=rid;
    var s=mealState();(s.day._x=s.day._x||[]).push(e);saveDay(s);
    var r={nm:nm,kc:kc};if(p>0)r.p=p;
    var rec=LS.get("wa-recent",[]).filter(function(x){return x.nm.toLowerCase()!==nm.toLowerCase();});
    rec.unshift(r);LS.set("wa-recent",rec.slice(0,8));renderMeals();
  }
  $("xAdd").addEventListener("click",function(){
    var nm=$("xName").value.trim(),kc=parseInt($("xKc").value,10);
    if(!nm){$("xName").focus();return;}if(isNaN(kc)||kc<1||kc>5000){$("xKc").focus();return;}
    var pg=parseInt($("xP").value,10);pg=(!isNaN(pg)&&pg>0&&pg<=300)?pg:0;
    var rid=null;
    if($("xSave").checked){
      var ms=myMeals(),ex=ms.filter(function(m){return m.nm.toLowerCase()===nm.toLowerCase();})[0];
      if(ex){rid=ex.id;}else{var o={id:"m"+Date.now().toString(36),nm:nm,kc:kc,ds:""};if(pg>0)o.p=pg;ms.push(o);LS.set("wa-mymeals",ms);rid=o.id;}
    }
    addExtra(nm,kc,pg,rid);$("xName").value="";$("xKc").value="";$("xP").value="";$("xSave").checked=false;closePicker();
  });

  /* ---------- meal editor ---------- */
  var draft=[];
  function renderEditor(){
    var el=$("edList");el.innerHTML="";
    draft.forEach(function(m,i){
      var d=document.createElement("div");d.className="ed";
      d.innerHTML='<div class="xrow"><input type="text" class="tx" placeholder="Recipe name" aria-label="Recipe name"><input type="number" inputmode="numeric" min="0" max="5000" placeholder="kcal" aria-label="kcal"><input type="number" inputmode="numeric" min="0" max="300" placeholder="prot g" aria-label="Protein grams (optional)"><button class="del" aria-label="Remove recipe">×</button></div><input type="text" class="tx" placeholder="Description (optional)" aria-label="Description" style="font-size:13px;padding:8px 12px">';
      var ins=d.querySelectorAll("input");
      ins[0].value=m.nm;ins[1].value=m.kc||"";ins[2].value=m.p||"";ins[3].value=m.ds||"";
      ins[0].addEventListener("input",function(){m.nm=ins[0].value;});
      ins[1].addEventListener("input",function(){m.kc=parseInt(ins[1].value,10)||0;});
      ins[2].addEventListener("input",function(){m.p=parseInt(ins[2].value,10)||0;});
      ins[3].addEventListener("input",function(){m.ds=ins[3].value;});
      d.querySelector(".del").addEventListener("click",function(){draft.splice(i,1);renderEditor();});
      el.appendChild(d);
    });
  }
  $("edToggle").addEventListener("click",function(){
    var w=$("edWrap");w.hidden=!w.hidden;
    if(!w.hidden){draft=JSON.parse(JSON.stringify(myMeals()));if(!draft.length)draft.push({id:"m"+Date.now().toString(36),nm:"",kc:0,ds:""});renderEditor();}
    $("edToggle").textContent=w.hidden?"Edit recipes":"Close editor";
  });
  $("edAdd").addEventListener("click",function(){draft.push({id:"m"+Date.now().toString(36),nm:"",kc:0,ds:""});renderEditor();});
  $("edSave").addEventListener("click",function(){
    var clean=draft.filter(function(m){return m.nm.trim()&&m.kc>0;}).map(function(m){var o={id:m.id,nm:m.nm.trim(),kc:m.kc,ds:(m.ds||"").trim()};if(m.p>0&&m.p<=300)o.p=m.p;return o;});
    LS.set("wa-mymeals",clean);$("edWrap").hidden=true;$("edToggle").textContent="Edit recipes";renderEat();renderMeals();
  });
  function fillTargets(){
    $("tgKcal").value=hasOwnGoal()?myGoal():"";$("tgKcal").placeholder="shared: "+goalFor(todayISO());
    $("tgProt").value=myProtein()||"";$("tgMsg").textContent="";
  }
  $("tgToggle").addEventListener("click",function(){var w=$("tgWrap");w.hidden=!w.hidden;if(!w.hidden)fillTargets();});
  $("tgCancel").addEventListener("click",function(){$("tgWrap").hidden=true;});
  $("tgSave").addEventListener("click",function(){
    var kr=$("tgKcal").value.trim(),pr=$("tgProt").value.trim(),k=parseInt(kr,10),pg=parseInt(pr,10);
    if(kr&&(isNaN(k)||k<1000||k>8000)){$("tgMsg").textContent="kcal target must be 1000–8000, or empty for the shared one.";$("tgKcal").focus();return;}
    if(pr&&(isNaN(pg)||pg<20||pg>400)){$("tgMsg").textContent="Protein goal must be 20–400 g, or empty.";$("tgProt").focus();return;}
    var want=kr?k:0;
    if(want!==(hasOwnGoal()?myGoal():0))setMyGoal(want);
    LS.set("wa-myprotein",pr?pg:0);
    $("tgWrap").hidden=true;renderMeals();renderChallenge();
  });
  $("pastDayBack").addEventListener("click",function(){setSelDay(null);renderMeals();renderChallenge();});
  function alertless(m){$("fbLeft").textContent=m;}

