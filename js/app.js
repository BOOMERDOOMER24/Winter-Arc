/* Winter Arc — js/app.js
   tabs: show() / renderTab() / curTab()
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- tabs ---------- */
  var tabs=[["t-today","p-today","today"],["t-train","p-train","train"],["t-eat","p-eat","eat"],["t-meals","p-meals","meals"],["t-shop","p-shop","shop"],["t-stats","p-stats","stats"]];
  function show(key){
    tabs.forEach(function(t){var on=t[2]===key;$(t[0]).setAttribute("aria-selected",on?"true":"false");$(t[1]).hidden=!on;});
    LS.set("wa-tab",key);
    renderTab(key);
    if(key==="meals"&&SYNC.on)pullSync();
  }
  function curTab(){for(var i=0;i<tabs.length;i++)if(!$(tabs[i][1]).hidden)return tabs[i][2];return "today";}
  function renderTab(key){
    if(typeof goalFor==="function")GOAL=goalFor(todayISO()); // app left open past midnight → today's goal
    if(typeof renderHeader==="function")renderHeader();
    if(key==="today")renderToday();
    if(key==="meals"){renderMeals();renderChallenge();}
    if(key==="train")renderTrain();
    if(key==="eat")renderEat();
    if(key==="shop")renderShop();
    if(key==="stats"){renderProfile();fillLiftSel();renderWeight();renderLifts();renderWoHist();renderActs();}
  }
  tabs.forEach(function(t){$(t[0]).addEventListener("click",function(){show(t[2]);try{history.replaceState(null,"","#"+t[2]);}catch(e){location.hash=t[2];}window.scrollTo({top:0});});});

