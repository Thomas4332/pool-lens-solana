import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const root=new URL('./docs/',import.meta.url);
const key=process.env.COINGECKO_API_KEY?.trim();
const plan=process.env.COINGECKO_PLAN==='demo'?'demo':'pro';
const urls={demo:'https://api.coingecko.com/api/v3/onchain/networks/solana/trending_pools',pro:'https://pro-api.coingecko.com/api/v3/onchain/networks/solana/trending_pools'};
const path='/api/pools',maxAge=120000;
let cache=null,pending=null;
async function getPools(){
 if (cache&&Date.now()-cache.received<maxAge)return cache;
 if (pending)return pending;
 pending=(async()=>{
  if(!key)throw Error('not configured');
  const url=new URL(urls[plan]);url.searchParams.set('include','base_token,quote_token,dex');
  const upstream=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:'error',headers:{Accept:'application/json',[`x-cg-${plan}-api-key`]:key}});
  if(!upstream.ok)throw Error('source unavailable');
  const data=await upstream.json();if(!Array.isArray(data.data))throw Error('source invalid');
  cache={data,received:Date.now()};return cache;
 })();
 try{return await pending}finally{pending=null}
}
const files=new Map([['/',['index.html','text/html; charset=utf-8']],['/index.html',['index.html','text/html; charset=utf-8']],['/app.mjs',['app.mjs','text/javascript; charset=utf-8']],['/data.mjs',['data.mjs','text/javascript; charset=utf-8']],['/styles.css',['styles.css','text/css; charset=utf-8']]]);
const s=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.writeHead(405,{Allow:'GET'});return res.end()}
 if(u.pathname===path){
  res.setHeader('Content-Type','application/json');
  res.setHeader('Cache-Control','no-store');
  try{const d=await getPools();return res.end(JSON.stringify(d))}
  catch{res.statusCode=key?502:503;return res.end(JSON.stringify({error:'CoinGecko indisponível'}))}
 }
 const f=files.get(u.pathname);if(!f){res.statusCode=404;return res.end('Não encontrado')}
 try{
  let data=await readFile(new URL(f[0],root));res.setHeader('Content-Type',f[1]);
  if(key&&f[0]==='index.html')data=data.toString().replace('<head>','<head><meta name="pool-source" content="/api/pools">');
  return res.end(data);
 }catch{res.statusCode=500;return res.end()}
});
s.listen(Number(process.env.PORT||8000),process.env.HOST||'127.0.0.1',()=>console.log('Pool Lens disponível; fonte:',key?'CoinGecko API':'GeckoTerminal público'));
