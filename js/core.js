/* Winter Arc — js/core.js
   storage (LS + sync stamps), DOM/date helpers, esc()
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  /* ---------- storage ----------
     LS.set on a SYNC_KEYS key records a change timestamp per section; on an ITEM_MAPS key
     (an object of independent items: meal days, workout sessions, …) it stamps each changed
     item. The account profile in the gist is then merged per section / per item (newest wins).
     LS.raw writes without stamping — used when applying data that came from the gist. */
  var SYNC_KEYS=["wa-profile","wa-mymeals","wa-mygoal","wa-myprotein","wa-weights","wa-lifts","wa-liftnames","wa-shop","wa-recent","wa-rot"];
  // key -> profile field + local stamp key. Items merge one by one, so two devices adding
  // different items between syncs both keep theirs. Delete an item = tombstone {del:true}.
  var ITEM_MAPS=[{key:"wa-meals",field:"days",ts:"wa-meals-ts"},{key:"wa-sessions",field:"sessions",ts:"wa-sessions-ts"},{key:"wa-acts",field:"acts",ts:"wa-acts-ts"}];
  function itemMap(k){for(var i=0;i<ITEM_MAPS.length;i++)if(ITEM_MAPS[i].key===k)return ITEM_MAPS[i];return null;}
  function isEmptyVal(v){return v==null||(Array.isArray(v)&&!v.length)||(typeof v==="object"&&!Array.isArray(v)&&!Object.keys(v).length);}
  var LS={get:function(k,f){try{var v=localStorage.getItem(k);return v?JSON.parse(v):f;}catch(e){return f;}},
          raw:function(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}},
          set:function(k,v){
            var im=itemMap(k);
            if(SYNC_KEYS.indexOf(k)>=0||im){
              var old=LS.get(k,null),now=Date.now();
              if(im){
                var mts=LS.get(im.ts,{}),o=old||{},n=v||{},ch=false;
                Object.keys(n).forEach(function(d){
                  var a=o[d],b=n[d];if(JSON.stringify(a)===JSON.stringify(b))return;
                  if(a===undefined&&isEmptyVal(b))return; // a fresh empty item is not an edit
                  mts[d]=now;ch=true;});
                if(ch){LS.raw(im.ts,mts);schedulePush();}
              }else if(JSON.stringify(old)!==JSON.stringify(v)&&!(old==null&&isEmptyVal(v))){
                var sts=LS.get("wa-sects-ts",{});sts[k]=now;LS.raw("wa-sects-ts",sts);schedulePush();
              }
            }
            LS.raw(k,v);
          }};
  function schedulePush(){if(typeof SYNC!=="undefined"&&SYNC&&SYNC.on)pushMyDay();}
  var $=function(id){return document.getElementById(id);};
  function e1rm(w,r){return Math.round(w*(1+r/30));}
  function todayISO(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  function fmtDay(iso){var p=iso.split("-");var d=new Date(+p[0],+p[1]-1,+p[2]);return d.toLocaleDateString("en-GB",{day:"numeric",month:"short"});}

  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
