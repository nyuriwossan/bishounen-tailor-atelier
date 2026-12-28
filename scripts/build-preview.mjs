// Build one offline HTML. No package install or CDN required.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out=path.resolve(process.argv[2]||path.join(root,'preview.html'));
const imports={};
const visited=new Set();
const dataUrl=(mime,buffer)=>'data:'+mime+';base64,'+Buffer.from(buffer).toString('base64');
const moduleId=f=>'@atelier/'+path.relative(root,f).split(path.sep).join('/');
function visit(file){
 if(visited.has(file))return;visited.add(file);
 let source=fs.readFileSync(file,'utf8');
 source=source.replace(/(\bfrom\s*["']|\bimport\s*["'])(\.{1,2}\/[^"']+)(["'])/g,(_,a,rel,b)=>{
  const dep=path.resolve(path.dirname(file),rel.split(/[?#]/)[0]);visit(dep);return a+moduleId(dep)+b;
 });
 imports[moduleId(file)]=dataUrl('text/javascript',source);
}
const entry=path.join(root,'src/app.js');visit(entry);
const assets=Object.fromEntries(fs.readdirSync(path.join(root,'assets')).filter(f=>f.endsWith('.webp')).map(f=>['assets/'+f,dataUrl('image/webp',fs.readFileSync(path.join(root,'assets',f)))]));
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
html=html.replace(/<link rel="stylesheet" href="\.\/styles\.css(?:\?[^"]*)?">/,'<style>'+css+'</style>')
 .replace('<link rel="icon" href="./favicon.svg" type="image/svg+xml">','<link rel="icon" href="'+dataUrl('image/svg+xml',fs.readFileSync(path.join(root,'favicon.svg')))+'" type="image/svg+xml">')
 .replace(/<script type="module" src="\.\/src\/app\.js(?:\?[^"]*)?"><\/script>/,'<script>window.__ATELIER_EMBEDDED_ASSETS='+JSON.stringify(assets)+';</script>\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">import "'+moduleId(entry)+'";</script>');
fs.writeFileSync(out,html);
console.log('built',out,visited.size+' modules',Object.keys(assets).length+' images',fs.statSync(out).size+' bytes');
