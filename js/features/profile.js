/* Winter Arc — js/features/profile.js
   personal profile (wa-profile) + header
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ====================================================
     PERSONAL PROFILE — stored locally, synced to gist.profiles[myName] when connected
     wa-profile = {goalKg, note, split:[{t, ex:[{nm,rx,note}]}], eatNotes, shop:[{id,nm,pr}]}
     ==================================================== */
  function prof(){var p=LS.get("wa-profile",null);if(!p||typeof p!=="object")p={};
    if(!Array.isArray(p.split))p.split=[];if(!Array.isArray(p.shop))p.shop=[];return p;}
  function saveProf(p){LS.set("wa-profile",p);}
  function renderHeader(){var p=prof(),ws=LS.get("wa-weights",[]);
    var start=ws.length?ws[0].w:null;
    $("hdrGoal").textContent=p.goalKg?((start?Math.round(start)+" → ":"→ ")+p.goalKg+" kg"):"";
  }

