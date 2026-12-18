const fs=require('node:fs');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
let code=['core','grid','viewport','plot','ui','pointer','precision','multi','shape','csv-archive','io','s25d-core','s25d-render','s25d-ui'].map(f=>read(f+'.js')).join('\n');
// Bundle the same UTF-8 guides in both the standalone and hosted versions.
const embed=p=>JSON.stringify(read(p)).replaceAll('<','\\u003c');
code=code.replace('/*AI_GUIDE*/null',()=>embed('../折线图坐标输出规范.txt'));
code=code.replace('/*AI_GUIDE_25D*/null',()=>embed('../折线图2.5D坐标输出规范.txt'));
new Function(code);
const [hdr25,app25]=read('s25d.html').split('<!--SPLIT-->');
const html=read('layout.html')
 .replace('/*STYLES*/',()=>read('style.css')+'\n'+read('s25d.css'))
 .replace('/*HDR25D*/',()=>hdr25.trim())
 .replace('/*APP25D*/',()=>app25.trim())
 .replace('/*CODE*/',()=>code);
fs.writeFileSync('../折线工坊.html',html);
