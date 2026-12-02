/* Winter Arc — js/boot.js
   startup
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- boot ---------- */
  migrateStamps();
  loadSync();
  if(SYNC.on&&initial()!=="meals")pullSync();
  document.addEventListener("visibilitychange",function(){if(!document.hidden&&SYNC.on)pullSync();});
  renderShop();
  function initial(){var h=(location.hash||"").replace("#","");for(var i=0;i<tabs.length;i++)if(tabs[i][2]===h)return h;var s=LS.get("wa-tab",null);return s||"today";}
  show(initial());
  // build version in the footer: shows at a glance whether this phone runs the latest deploy
  (function(){var f=document.querySelector(".foot");if(f&&typeof APP_VERSION!=="undefined"){var v=document.createElement("span");v.className="ver";v.textContent="v"+APP_VERSION;f.appendChild(document.createElement("br"));f.appendChild(v);}})();
  window.addEventListener("hashchange",function(){var h=(location.hash||"").replace("#","");for(var i=0;i<tabs.length;i++)if(tabs[i][2]===h){show(h);return;}});
