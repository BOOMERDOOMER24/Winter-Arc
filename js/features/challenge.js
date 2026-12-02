/* Winter Arc — js/features/challenge.js
   challenge window, scoreboard, calendars
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- challenge window + calendar ---------- */
  /* ==================== CHALLENGE WINDOW: OPEN-ENDED ON PURPOSE ====================
     Decision (Finn, 2026-12-02; see COORDINATION.md → Decisions): the challenge has NO end date.
     It runs from CH_START for as long as the group wants.
     → Do NOT set CH_END back to a date, and don't add code that assumes a fixed end
       (fixed day counts, "x of N days", grids sized to a range), unless Finn AND Thom agree
       in an issue first. tests/challenge-window.test.js fails if CH_END isn't null.
     CH_END may only be a "YYYY-MM-DD" string or null; everything below handles both.
     Scores always count every day from CH_START up to today (or CH_END, if one is ever set).
     The calendar shows at most CAL_WEEKS weeks ending with the current week; older days
     still count, they're just not drawn.
     ================================================================================== */
  var CH_START="2026-11-30", CH_END=null, CAL_WEEKS=13;
  function isoOf(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  // days that count for the score: start … min(today, end)
  function chScoreDays(){var t=todayISO(),e=CH_END&&CH_END<t?CH_END:t;return e<CH_START?[]:drange(CH_START,e);}
  // days drawn in the calendar: whole weeks (Mon–Sun), last CAL_WEEKS weeks up to the current week
  function chCalDays(){
    var t=todayISO(),last=CH_END&&CH_END<t?CH_END:t,d=new Date(last+"T00:00");
    d.setDate(d.getDate()+((7-d.getDay())%7));var end=isoOf(d);           // Sunday of that week
    if(CH_END&&end>CH_END)end=CH_END;
    var s=new Date(d);s.setDate(s.getDate()-(CAL_WEEKS*7-1));var start=isoOf(s);
    if(start<CH_START)start=CH_START;
    return drange(start,end);
  }
  function chLabel(){return fmtDay(CH_START)+(CH_END?" → "+fmtDay(CH_END):" → open-ended");}
  function drange(a,b){var out=[],d=new Date(a+"T00:00"),e=new Date(b+"T00:00");
    while(d<=e){out.push(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"));d.setDate(d.getDate()+1);}return out;}
  // my daily kcal totals {date: kcal} — this is what gets shared
  function myTotals(){
    var out={},meals=LS.get("wa-meals",{});
    Object.keys(meals).forEach(function(d){var s=dayTotal(meals[d]);if(s>0)out[d]=s;});
    return out;
  }
  var CAL_VIEW=null;
  function isHit(v,d,n){return v===true||(typeof v==="number"&&v>=goalForPerson(n,d));}
  function renderChallenge(){
    var days=chScoreDays(),cal=chCalDays(),t=todayISO();
    var mine=myTotals();
    var board=LS.get("wa-board",{});
    var myName=LS.get("wa-myname","You")||"You";
    board[myName]=mine;
    var view=(CAL_VIEW&&board[CAL_VIEW])?CAL_VIEW:myName,vcol=view===myName?mine:(board[view]||{});
    var names=Object.keys(board).filter(function(n){return n!==myName;});names.unshift(myName);
    var vs=$("vsBox");vs.innerHTML="";
    var scores=names.map(function(n){var h=board[n]||{},c=0;days.forEach(function(d){if(isHit(h[d],d,n))c++;});
      var g=goalForPerson(n,t),td=typeof h[t]==="number"?h[t]:(h[t]===true?g:0);return {n:n,c:c,td:td,g:g};});
    var top=Math.max.apply(null,scores.map(function(s){return s.c;}));
    scores.sort(function(a,b){return b.c-a.c||b.td-a.td;});
    scores.forEach(function(s,i){
      var p=document.createElement("button");p.type="button";p.className="p"+(s.c===top&&top>0?" lead":"")+(s.n===view?" sel":"");
      p.setAttribute("aria-pressed",s.n===view?"true":"false");
      p.addEventListener("click",function(){CAL_VIEW=s.n;renderChallenge();});
      p.innerHTML='<div class="rk">#'+(i+1)+(s.n===myName?' · you':'')+'</div><div class="who">'+esc(s.n||"—")+'</div><div class="sc">'+s.c+'</div><div class="sl">days hit</div><div class="td">today '+s.td.toLocaleString()+' / '+s.g+'</div>';
      vs.appendChild(p);
    });
    if(scores.length<2){var p=document.createElement("div");p.className="p";p.innerHTML='<div class="who">friends</div><div class="sc">—</div><div class="sl">connect to see</div>';vs.appendChild(p);}
    var grid=$("calGrid");grid.innerHTML="";
    cal.forEach(function(d){
      var v=vcol[d],kc=typeof v==="number"?v:(v===true?goalForPerson(view,d):0);
      var cell=document.createElement("div"),future=d>t,hit=isHit(v,d,view);
      var pick=view===myName&&!future;
      cell.className="d"+(hit?" me-hit":"")+(d===t?" today":"")+(future?" future":"")+(pick?" pick":"")+(pick&&d===selDay()&&d!==t?" sel":"");
      if(pick){cell.setAttribute("role","button");cell.tabIndex=0;cell.setAttribute("aria-label","Edit "+fmtDay(d));
        var go=function(){setSelDay(d);renderMeals();renderChallenge();$("p-meals").scrollIntoView({behavior:"smooth",block:"start"});};
        cell.addEventListener("click",go);cell.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();go();}});}
      cell.title=fmtDay(d)+": "+kc+" kcal";
      cell.innerHTML='<span class="dn">'+d.slice(8).replace(/^0/,"")+'</span><span class="mk">'+(hit?"✓":(future?"":(kc?(kc/1000).toFixed(1)+"k":"·")))+'</span>';
      grid.appendChild(cell);
    });
    renderViewOther(view,myName);
    var done=days.length;
    $("calSub").textContent=(view===myName?"Your":view+"'s")+" calendar · Day "+Math.max(0,done)+(CH_END?" of "+drange(CH_START,CH_END).length:"")+(cal.length&&cal[0]>CH_START?" (last "+CAL_WEEKS+" weeks shown, all days count)":"")+" · "+(scores.filter(function(x){return x.n===view;})[0]||{c:0}).c+" hit · tap a name above to switch";
  }

  // read-only look at someone else's today + plan (from the profiles file, cached at sync as wa-pview)
  function renderViewOther(view,myName){
    var box=$("viewOther");if(!box)return;
    var pv=(LS.get("wa-pview",{})||{})[view];
    if(view===myName||!pv){box.hidden=true;box.innerHTML="";return;}
    box.hidden=false;
    var es=pv.day&&pv.d===todayISO()?logEntries(pv.day):[],h='<h3>'+esc(view)+' · today</h3>';
    h+=es.length?es.map(function(e){return '<div class="entry"><span style="flex:1">'+esc(e.nm)+'</span><span class="mono">'+e.kc+' kcal</span></div>';}).join(""):'<p class="empty">Nothing logged today yet.</p>';
    h+='<h3 style="margin-top:12px">'+esc(view)+'\'s split</h3>';
    h+=(pv.split||[]).length?pv.split.map(function(d,i){return '<div class="entry"><span><b>'+esc(d.t||("Day "+(i+1)))+'</b><br><span class="meta">'+esc((d.ex||[]).map(function(e){return e.nm+(e.rx?" "+e.rx:"");}).join(" · "))+'</span></span></div>';}).join(""):'<p class="empty">No split yet.</p>';
    box.innerHTML=h+'<p class="sub" style="font-size:12px">View only · updates when you sync.</p>';
  }
