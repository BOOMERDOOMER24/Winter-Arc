/* Winter Arc — js/goals.js
   shared goal history + personal targets
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- goal history: each day is judged by the goal valid on that day ----------
     entries {from:"YYYY-MM-DD", kcal, ts}; merge = union keyed on "from", newest ts wins */
  var GOAL_SEED={from:"2026-11-30",kcal:3000,ts:0};
  function isoOfTs(ts){var d=new Date(ts);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  // a goal set before the challenge starts applies from the start date: its entry then has the same
  // "from" as the seed and replaces it via the newer ts. That's intended; don't "fix" it.
  function clampFrom(d){return d<GOAL_SEED.from?GOAL_SEED.from:d;}
  function mergeHist(a,b){
    var m={};(a||[]).concat(b||[]).forEach(function(e){
      if(!e||typeof e.from!=="string"||!(+e.kcal>0))return;
      var x={from:e.from,kcal:+e.kcal,ts:+e.ts||0};
      if(!m[x.from]||x.ts>m[x.from].ts)m[x.from]=x;
    });
    return Object.keys(m).sort().map(function(k){return m[k];});
  }
  function histMaxTs(h){var t=0;(h||[]).forEach(function(e){if(e.ts>t)t=e.ts;});return t;}
  // a goal set by an older app version (only goal/goalTs) becomes a history entry from the day it was set
  function foldLegacy(h,goal,ts){
    goal=+goal;ts=+ts||0;
    if(goal>0&&ts>histMaxTs(h))h=mergeHist(h,[{from:clampFrom(isoOfTs(ts)),kcal:goal,ts:ts}]);
    return h;
  }
  function goalFor(d){
    var h=GOAL_HIST,g=h.length?h[0].kcal:GOAL_SEED.kcal;
    for(var i=0;i<h.length;i++){if(h[i].from<=d)g=h[i].kcal;else break;}
    return g;
  }
  var GOAL_HIST=LS.get("wa-goalhist",null);
  if(!Array.isArray(GOAL_HIST)||!GOAL_HIST.length){
    GOAL_HIST=foldLegacy(mergeHist([GOAL_SEED],[]),LS.get("wa-goal",0),LS.get("wa-goal-ts",0));
  }else GOAL_HIST=mergeHist(GOAL_HIST,[]);
  var GOAL=goalFor(todayISO());
  function saveHist(h){
    GOAL_HIST=mergeHist(h,[]);LS.set("wa-goalhist",GOAL_HIST);
    GOAL=goalFor(todayISO());LS.set("wa-goal",GOAL);LS.set("wa-goal-ts",histMaxTs(GOAL_HIST));
    var gi=$("goalIn");if(gi)gi.value=GOAL;
  }
  LS.set("wa-goalhist",GOAL_HIST);
  /* ---------- personal targets ----------
     wa-mygoal = [{from,kcal,ts}] (kcal 0 = back to the shared target from that day); synced in profiles.
     Others' histories come from gist profiles -> wa-pgoals {name: hist} (local cache, not synced).
     Days without a personal entry use the shared goal history. */
  function personalHist(name){
    var me=LS.get("wa-myname","You")||"You";
    var h=name===me?LS.get("wa-mygoal",[]):(LS.get("wa-pgoals",{})[name]||[]);
    return Array.isArray(h)?h.slice().sort(function(a,b){return a.from<b.from?-1:a.from>b.from?1:0;}):[];
  }
  function goalForPerson(name,d){
    var h=personalHist(name),v=0;
    for(var i=0;i<h.length;i++){if(h[i]&&h[i].from<=d)v=+h[i].kcal||0;else break;}
    return v>0?v:goalFor(d);
  }
  function myName_(){return LS.get("wa-myname","You")||"You";}
  function myGoal(){return goalForPerson(myName_(),todayISO());}
  function hasOwnGoal(){var h=personalHist(myName_()),v=0,t=todayISO();h.forEach(function(e){if(e.from<=t)v=+e.kcal||0;});return v>0;}
  function setMyGoal(kcal){
    var t=clampFrom(todayISO()),h=LS.get("wa-mygoal",[]);if(!Array.isArray(h))h=[];
    h=h.filter(function(e){return e&&e.from!==t;});h.push({from:t,kcal:kcal,ts:Date.now()});
    h.sort(function(a,b){return a.from<b.from?-1:1;});LS.set("wa-mygoal",h);
  }
  function myProtein(){var v=+LS.get("wa-myprotein",0);return v>0?v:0;}
