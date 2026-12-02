/* Winter Arc — js/library.js
   Shared libraries (#7): recipes and workouts everyone can use. Own gist file
   winter-arc-library.json = {app, meals:{id:{nm,kc,p?,ds?,by,ts,del?}}, workouts:{id:{t,ex:[{nm,rx,note}],by,ts,del?}}}
   Local copy: wa-library (same shape). Merge = union by id, newest ts wins; delete = tombstone,
   pruned after 60 days. Everyone may add, edit and delete (Thom's decision in #7).
   Logging/copying from the library copies the values, so later edits never change history or plans.
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  var LIB_KINDS=["meals","workouts"],LIB_PRUNE_MS=60*24*3600*1000;
  function libGet(){var l=LS.get("wa-library",null);l=(l&&typeof l==="object")?l:{};LIB_KINDS.forEach(function(k){if(!l[k]||typeof l[k]!=="object")l[k]={};});return l;}
  function mergeLib(a,b){
    var out={},now=Date.now();
    LIB_KINDS.forEach(function(k){
      var m={},A=(a&&a[k])||{},B=(b&&b[k])||{};
      [A,B].forEach(function(src){Object.keys(src).forEach(function(id){var e=src[id];if(!e||typeof e!=="object")return;
        if(!m[id]||(+e.ts||0)>(+m[id].ts||0))m[id]=e;});});
      Object.keys(m).forEach(function(id){if(m[id].del&&now-(+m[id].ts||0)>LIB_PRUNE_MS)delete m[id];});
      out[k]=m;
    });
    return out;
  }
  function libList(kind){var m=libGet()[kind];return Object.keys(m).map(function(id){var e=m[id];e.id=id;return e;}).filter(function(e){return !e.del;})
    .sort(function(a,b){return String(a.nm||a.t||"").localeCompare(String(b.nm||b.t||""));});}
  // add or replace one entry (stamps ts + by), then push
  function libPut(kind,id,obj){
    var l=libGet(),e=JSON.parse(JSON.stringify(obj));delete e.id;
    e.ts=Date.now();if(!e.del)e.by=e.by||myName_();l[kind][id]=e;
    LS.raw("wa-library",l);schedulePush();
  }
  function libDel(kind,id){libPut(kind,id,{del:true});}
  function libId(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);}
