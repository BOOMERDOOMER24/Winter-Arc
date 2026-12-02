/* Winter Arc — js/people.js
   People list + account ids (#5). Own gist file winter-arc-people.json = {app, people:{id:{name, ts, del?}}}.
   - The account key is the id (profiles[id]); the name is for display and stays the board key
     (board[name]) so older clients keep working. Rename isn't offered yet (v1).
   - Ids for people that already existed are derived from the name ("n:" + lowercase name), so two
     phones seeding the list at the same time create the same entries. New people get random ids.
   - Pick your name instead of typing it; typing is checked: same name ignoring case → that person,
     1–2 letters off → "Did you mean …?", never merged automatically (Tim ≠ Tom).
   Local: wa-people (copy of the list), wa-myid (who I am on this device, not synced).
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  function peopleGet(){var p=LS.get("wa-people",null);return (p&&typeof p==="object")?p:{};}
  function peopleList(){var m=peopleGet();return Object.keys(m).filter(function(id){return m[id]&&!m[id].del&&m[id].name;})
    .map(function(id){return {id:id,name:m[id].name};}).sort(function(a,b){return a.name.localeCompare(b.name);});}
  function nameId(name){return "n:"+String(name).trim().toLowerCase();}
  function mergePeople(a,b){var m={};[a||{},b||{}].forEach(function(src){Object.keys(src).forEach(function(id){var e=src[id];
    if(e&&typeof e==="object"&&(!m[id]||(+e.ts||0)>(+m[id].ts||0)))m[id]=e;});});return m;}
  // ensure everyone on the board (and me) is in the list; deterministic ids, ts 0 so real edits win
  function seedPeople(m,names){names.forEach(function(n){n=String(n||"").trim();if(!n||n==="You")return;
    var hit=Object.keys(m).some(function(id){return m[id]&&!m[id].del&&String(m[id].name).toLowerCase()===n.toLowerCase();});
    if(!hit)m[nameId(n)]={name:n,ts:0};});return m;}
  function personById(id){var p=peopleGet()[id];return p&&!p.del?p:null;}
  function personByName(name){var n=String(name||"").trim().toLowerCase();return peopleList().filter(function(p){return p.name.toLowerCase()===n;})[0]||null;}
  function lev(a,b){a=a.toLowerCase();b=b.toLowerCase();var d=[],i,j;for(i=0;i<=a.length;i++)d[i]=[i];for(j=0;j<=b.length;j++)d[0][j]=j;
    for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length];}
  // typed name → {exact:person} | {close:person} | {fresh:true}
  function checkName(name){
    name=String(name||"").trim();var ex=personByName(name);if(ex)return {exact:ex};
    var lim=name.length>=6?2:1,best=null,bd=99;
    peopleList().forEach(function(p){var dd=lev(name,p.name);if(dd<bd){bd=dd;best=p;}});
    return best&&bd<=lim?{close:best}:{fresh:true};
  }
  function addPerson(name){var m=peopleGet(),id="p"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
    m[id]={name:String(name).trim(),ts:Date.now()};LS.raw("wa-people",m);PEOPLE_DIRTY=true;schedulePush();return id;}
  var PEOPLE_DIRTY=false;
  function myId(){return LS.get("wa-myid","")||"";}
  /* SWITCHING PERSON — the bug fixed here (2026-12-02.9): tapping another name used to switch the
     identity but KEEP this phone's data, so the next sync merged it into the other person's account
     and overwrote their board column. Now a switch: 1) pushes the current person's latest data,
     2) clears every personal key on this phone, 3) sets the new person, 4) pulls their account.
     Never merge one person's local data into another account. */
  var PERSONAL_KEYS=null;
  function personalKeys(){
    if(!PERSONAL_KEYS){PERSONAL_KEYS=SYNC_KEYS.concat(["wa-sects-ts","wa-live"]);
      ITEM_MAPS.forEach(function(im){PERSONAL_KEYS.push(im.key,im.ts);});}
    return PERSONAL_KEYS;
  }
  function wipePersonal(){personalKeys().forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});}
  function setMe(id){var p=personById(id);if(!p)return;LS.raw("wa-myid",id);LS.set("wa-myname",p.name);SYNC.name=p.name;reflectSync();}
  function switchTo(id){
    var cur=myId()||(SYNC.name?nameId(SYNC.name):"");
    if(!cur||cur===id||(!myId()&&!SYNC.name)){setMe(id);renderPeople();if(SYNC.on)return syncOnce().then(function(){renderTab(curTab());});return Promise.resolve();}
    var first=SYNC.on&&SYNC.name?syncOnce():Promise.resolve();
    return first.then(function(){
      wipePersonal();setMe(id);renderPeople();
      return SYNC.on?syncOnce():null;
    }).then(function(){renderTab(curTab());syncFlash("This phone is now "+SYNC.name+".");})
      .catch(function(e){syncFlash("Switch failed ("+e.message+"). Nothing was mixed; try again.");});
  }
  var SWITCHING=false,ASK_SWITCH=null;
  // UI: once this phone is someone, show "You are X" + a guarded "Switch person"
  function renderPeople(){
    var box=$("peopleBox");if(!box)return;var me=myId(),ps=peopleList(),mp=me&&personById(me);
    var h="";
    if(mp&&!SWITCHING){
      h='<div class="field" style="align-items:center"><span>This phone is <b>'+esc(mp.name)+'</b></span><button class="btn ghost" id="pSwitch">Switch person…</button></div>';
    }else{
      if(mp)h+='<p class="sub" style="margin-top:0">⚠️ Only switch if <b>someone else</b> uses this phone now. '+esc(mp.name)+'\'s data stays safe in their account; this phone will then show the other person\'s data.</p>';
      h+='<div class="chips" role="group" aria-label="Who are you?">';
      ps.forEach(function(p){h+='<button class="chip'+(p.id===me?' on':'')+'" data-pid="'+esc(p.id)+'" aria-pressed="'+(p.id===me?"true":"false")+'">'+esc(p.name)+(p.id===me?' · you':'')+'</button>';});
      h+='</div>';
      if(ASK_SWITCH){var ap=personById(ASK_SWITCH);h+='<div class="field" style="align-items:center;margin-top:6px"><span>Make this phone <b>'+esc(ap?ap.name:"?")+'</b>?</span><button class="btn" id="pYes">Yes, switch</button><button class="btn ghost" id="pNo">Cancel</button></div>';}
      else if(mp)h+='<div class="field" style="margin-top:6px"><button class="btn ghost" id="pNo">Cancel</button></div>';
      if(!ps.length)h='<p class="empty">No people yet: connect once, or add the first person below.</p>';
    }
    box.innerHTML=h;
    if($("pSwitch"))$("pSwitch").addEventListener("click",function(){SWITCHING=true;ASK_SWITCH=null;renderPeople();});
    if($("pNo"))$("pNo").addEventListener("click",function(){SWITCHING=false;ASK_SWITCH=null;renderPeople();});
    if($("pYes"))$("pYes").addEventListener("click",function(){var id=ASK_SWITCH;SWITCHING=false;ASK_SWITCH=null;switchTo(id);});
    [].forEach.call(box.querySelectorAll("[data-pid]"),function(b){b.addEventListener("click",function(){
      var id=b.getAttribute("data-pid");
      if(!me){switchTo(id);return;}                 // first pick on this phone: nothing to protect
      if(id===me){SWITCHING=false;renderPeople();return;}
      ASK_SWITCH=id;renderPeople();});});
  }
  function tryAddPerson(name,force){
    name=String(name||"").trim();if(!name)return {msg:"Enter a name."};
    var c=checkName(name);
    if(c.exact)return {msg:'"'+c.exact.name+'" is already in the list. Tap it above.',id:c.exact.id};
    if(c.close&&!force)return {msg:'Did you mean "'+c.close.name+'"?',close:c.close};
    return {id:addPerson(name),added:true};
  }
