/* Winter Arc — js/fit.js
   Dependency-free reader for Garmin .FIT activity files (HealthFit / Apple Watch exports).
   Reads only what we need: the `session` message (global 18) → one summary per file.
   GPS records are skipped, never stored. Handles 12/14-byte headers, normal + compressed-timestamp
   record headers, developer fields (skipped by size), per-definition endianness, invalid sentinels.
   Loaded as a classic script (shared global scope), in the order of APP_FILES in index.html. */
"use strict";
  var FIT_EPOCH=631065600; // 1989-12-31T00:00:00Z in unix seconds
  var FIT_SPORTS={0:"other",1:"run",2:"ride",4:"gym",5:"swim",10:"training",11:"walk",13:"other",17:"hike",20:"gym",21:"other"};
  // base type size + invalid value per field size, read as unsigned
  function fitRead(dv,off,size,le){
    if(size===1){var v=dv.getUint8(off);return v===0xFF?null:v;}
    if(size===2){v=dv.getUint16(off,le);return v===0xFFFF?null:v;}
    if(size===4){v=dv.getUint32(off,le);return v===0xFFFFFFFF?null:v;}
    return null;
  }
  // → array of sessions {start (unix s), sport, dist_m, elapsed_s, moving_s, kcal, hr_avg, hr_max, ascent_m, speed_ms}
  function parseFit(buf){
    var dv=new DataView(buf),hs=dv.getUint8(0);
    if((hs!==12&&hs!==14)||dv.byteLength<hs)throw new Error("not a FIT file");
    if(String.fromCharCode(dv.getUint8(8),dv.getUint8(9),dv.getUint8(10),dv.getUint8(11))!==".FIT")throw new Error("not a FIT file");
    var end=Math.min(hs+dv.getUint32(4,true),dv.byteLength),p=hs,defs={},out=[];
    while(p<end){
      var h=dv.getUint8(p++),lt;
      if(h&0x80){lt=(h>>5)&0x3;}                 // compressed timestamp header → data message
      else if(h&0x40){                          // definition message
        lt=h&0x0F;var dev=!!(h&0x20),le=dv.getUint8(p+1)===0,gm=dv.getUint16(p+2,le),nf=dv.getUint8(p+4);p+=5;
        var fl=[];for(var i=0;i<nf;i++){fl.push({n:dv.getUint8(p),s:dv.getUint8(p+1)});p+=3;}
        var devSize=0;if(dev){var nd=dv.getUint8(p++);for(i=0;i<nd;i++){devSize+=dv.getUint8(p+1);p+=3;}}
        defs[lt]={gm:gm,le:le,f:fl,dev:devSize};continue;
      }else lt=h&0x0F;
      var d=defs[lt];if(!d)throw new Error("FIT data without definition");
      if(d.gm===18){
        var f={},q=p;d.f.forEach(function(x){f[x.n]=fitRead(dv,q,x.s,d.le);q+=x.s;});
        var sp=f[124]!=null?f[124]/1000:(f[14]!=null?f[14]/1000:null);
        out.push({start:f[2]!=null?f[2]+FIT_EPOCH:null,sport:FIT_SPORTS[f[5]]||"other",
          dist_m:f[9]!=null?f[9]/100:null,elapsed_s:f[7]!=null?f[7]/1000:null,moving_s:f[8]!=null?f[8]/1000:null,
          kcal:f[11],hr_avg:f[16],hr_max:f[17],ascent_m:f[22],speed_ms:sp});
      }
      d.f.forEach(function(x){p+=x.s;});p+=d.dev;
    }
    return out.filter(function(s){return s.start;});
  }
