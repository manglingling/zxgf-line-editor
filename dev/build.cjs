const fs=require('node:fs');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
let code=['core','grid','viewport','plot','ui','pointer','precision','multi','shape','csv-archive','io'].map(f=>read(f+'.js')).join('\n');
// Bundle the same UTF-8 guide in both the standalone and hosted versions.
const guide=JSON.stringify(read('../折线图坐标输出规范.txt')).replaceAll('<','\\u003c');
code=code.replace('/*AI_GUIDE*/null',()=>guide);
new Function(code);
fs.writeFileSync('../折线工坊.html',read('layout.html').replace('/*STYLES*/',()=>read('style.css')).replace('/*CODE*/',()=>code));
