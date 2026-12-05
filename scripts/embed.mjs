import {readFile,writeFile} from 'node:fs/promises';
const map={'/':['index.html','text/html; charset=utf-8'],'/styles.css':['styles.css','text/css; charset=utf-8'],'/app.mjs':['app.mjs','text/javascript; charset=utf-8'],'/data.mjs':['data.mjs','text/javascript; charset=utf-8']};
const result={};
for(const [path,[file,type]] of Object.entries(map)){
 let text=await readFile(new URL('../docs/'+file,import.meta.url),'utf8');
 if(path==='/')text=text.replace('<head>','<head><meta name="pool-source" content="/api/pools">');
 result[path]=[type,text];
}
await writeFile(new URL('../worker/index.js',import.meta.url),'const ASSETS='+JSON.stringify(result)+';\n'+await readFile(new URL('../worker/runtime.mjs',import.meta.url),'utf8'));
