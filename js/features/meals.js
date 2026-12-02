/* Winter Arc — js/features/meals.js
   Meals tab: ticklist, off-plan log, meal editor, targets UI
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
  function renderMeals(){
    var st=mealState(),day=st.day;
    var ul=$("mealList");ul.innerHTML="";
    if(!myMeals().length)ul.innerHTML='<li class="empty">No meals yet. Tap <b>Edit my meals</b> to add your own.</li>';
    myMeals().forEach(function(m){
      var li=document.createElement("li"),lab=document.createElement("label");
      var cb=document.createElement("input");cb.type="checkbox";cb.checked=!!day[m.id];
      cb.addEventListener("change",function(){var s=mealState();s.day[m.id]=cb.checked?m.kc:false;
        var pm=s.day._p||{};if(cb.checked&&m.p>0)pm[m.id]=m.p;else delete pm[m.id];
        if(Object.keys(pm).length)s.day._p=pm;else delete s.day._p;saveDay(s);});
      var mi=document.createElement("div");mi.className="mi";
      mi.innerHTML='<span class="nm">'+esc(m.nm)+'</span>'+(m.ds?'<span class="ds">'+esc(m.ds)+'</span>':'');
      var kc=document.createElement("span");kc.className="kc";kc.textContent=m.kc+" kcal"+(m.p>0?" · "+m.p+"g":"");
      lab.appendChild(cb);lab.appendChild(mi);lab.appendChild(kc);li.appendChild(lab);ul.appendChild(li);
    });
    var sd=selDay(),past=sd!==todayISO();
    $("pastDay").hidden=!past;$("pastDayLbl").textContent=past?fmtDay(sd):"";
    $("mealEyebrow").textContent=past?"Meals on "+fmtDay(sd)+" — tick what you ate":"Today's meals — tap as you eat";
    renderExtras();updateFuel();
    $("chTitle").innerHTML='<span>🔥</span><span><b>'+myGoal()+' Challenge.</b> Nov 30 → Feb 28. Tick meals or log what you ate to hit the target each day.</span>';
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

  /* ---------- off-plan log ---------- */
  function renderExtras(){
    var day=mealState().day,list=day._x||[],el=$("xList");el.innerHTML="";
    list.forEach(function(x,i){
      var row=document.createElement("div");row.className="entry";
      row.innerHTML='<span>'+esc(x.nm)+'</span><span style="flex:1"></span><span class="mono" style="font-weight:600;color:var(--accent)">'+x.kc+' kcal'+(x.p>0?' · '+x.p+'g':'')+'</span>';
      var del=document.createElement("button");del.className="del";del.setAttribute("aria-label","Remove "+x.nm);del.textContent="×";
      del.addEventListener("click",function(){var s=mealState();(s.day._x||[]).splice(i,1);saveDay(s);renderExtras();});
      row.appendChild(del);el.appendChild(row);
    });
    var rc=$("xRecent");rc.innerHTML="";
    LS.get("wa-recent",[]).forEach(function(r){
      var b=document.createElement("button");b.className="chip";
      b.innerHTML=esc(r.nm)+'<span class="mono">'+r.kc+'</span>';
      b.addEventListener("click",function(){addExtra(r.nm,r.kc,r.p);});rc.appendChild(b);
    });
  }
  function addExtra(nm,kc,p){
    var e={nm:nm,kc:kc};if(p>0)e.p=p;
    var s=mealState();(s.day._x=s.day._x||[]).push(e);saveDay(s);
    var rec=LS.get("wa-recent",[]).filter(function(r){return r.nm.toLowerCase()!==nm.toLowerCase();});
    rec.unshift(e);LS.set("wa-recent",rec.slice(0,8));renderExtras();
  }
  $("xAdd").addEventListener("click",function(){
    var nm=$("xName").value.trim(),kc=parseInt($("xKc").value,10);
    if(!nm){$("xName").focus();return;}if(isNaN(kc)||kc<1||kc>5000){$("xKc").focus();return;}
    var pg=parseInt($("xP").value,10);pg=(!isNaN(pg)&&pg>0&&pg<=300)?pg:0;
    addExtra(nm,kc,pg);$("xName").value="";$("xKc").value="";$("xP").value="";
  });

  /* ---------- meal editor ---------- */
  var draft=[];
  function renderEditor(){
    var el=$("edList");el.innerHTML="";
    draft.forEach(function(m,i){
      var d=document.createElement("div");d.className="ed";
      d.innerHTML='<div class="xrow"><input type="text" class="tx" placeholder="Meal name" aria-label="Meal name"><input type="number" inputmode="numeric" min="0" max="5000" placeholder="kcal" aria-label="kcal"><input type="number" inputmode="numeric" min="0" max="300" placeholder="prot g" aria-label="Protein grams (optional)"><button class="del" aria-label="Remove meal">×</button></div><input type="text" class="tx" placeholder="Description (optional)" aria-label="Description" style="font-size:13px;padding:8px 12px">';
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
  });
  $("edAdd").addEventListener("click",function(){draft.push({id:"m"+Date.now().toString(36),nm:"",kc:0,ds:""});renderEditor();});
  $("edSave").addEventListener("click",function(){
    var clean=draft.filter(function(m){return m.nm.trim()&&m.kc>0;}).map(function(m){var o={id:m.id,nm:m.nm.trim(),kc:m.kc,ds:(m.ds||"").trim()};if(m.p>0&&m.p<=300)o.p=m.p;return o;});
    if(!clean.length){alertless("Add at least one meal with a name and kcal.");return;}
    LS.set("wa-mymeals",clean);$("edWrap").hidden=true;renderMeals();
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

