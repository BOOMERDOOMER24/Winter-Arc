// Test helper: runs the app's scripts inside a jsdom window as real classic <script>s,
// in the same order the browser does. Works for the multi-file layout (APP_FILES in
// index.html) and for the old single inline <script>.
//   const {prep,load}=require('./load');
//   const dom=new JSDOM(prep(html),{runScripts:"dangerously",...}); ...set up mocks...; load(w,html);
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const LOADER=/<script id="app-loader">[\s\S]*?<\/script>/;
const INLINE=/<script>\s*\(function\(\)\{[\s\S]*<\/script>/;
function files(html){
  const m=html.match(/APP_FILES=(\[[^\]]*\])/);
  return m?JSON.parse(m[1].replace(/'/g,'"')):null;
}
function prep(html){ // strip the app scripts so nothing runs before the test has set up its mocks
  return files(html)?html.replace(LOADER,''):html.replace(INLINE,'');
}
function load(w,html){
  const list=files(html);
  const srcs=list?list.map(f=>fs.readFileSync(path.join(ROOT,f),'utf8')):[html.match(INLINE)[0].replace(/^<script>|<\/script>$/g,'')];
  srcs.forEach(code=>{const s=w.document.createElement('script');s.textContent=code;w.document.body.appendChild(s);});
}
module.exports={prep,load,files};
