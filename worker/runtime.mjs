const CACHE_TTL=120;
let requestInFlight=null;
async function api(request,env,ctx){
 if(!env.COINGECKO_API_KEY)return Response.json({error:'Data source not configured'},{status:503});
 const storage=globalThis.caches?.default;
 const cacheRequest=new Request(new URL('/api/pools',request.url));
 const cached=await storage?.match(cacheRequest);
 if(cached)return cached;
 if(!requestInFlight){
  requestInFlight=(async()=>{
   const url=new URL('https://pro-api.coingecko.com/api/v3/onchain/networks/solana/trending_pools');
   url.searchParams.set('include','base_token,quote_token,dex');
   const r=await fetch(url,{headers:{Accept:'application/json','x-cg-pro-api-key':env.COINGECKO_API_KEY},redirect:'error',signal:AbortSignal.timeout(8500)});
   if(!r.ok)throw Error('Source unavailable');
   const data=await r.json();if(!Array.isArray(data?.data)||!data.data.length)throw Error('Invalid data');
   return {data,received:Date.now()};
  })().finally(()=>{requestInFlight=null});
 }
 try{
  const body=await requestInFlight;
  const res=Response.json(body,{headers:{'cache-control':'public, max-age='+CACHE_TTL,'x-content-type-options':'nosniff'}});
  if(storage)ctx.waitUntil(storage.put(cacheRequest,res.clone()).catch(()=>{}));
  return res;
 }catch{return Response.json({error:'Data provider not available'},{status:502});}
}
export default {async fetch(request,env,ctx){
 if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});
 const path=new URL(request.url).pathname;
 if(path==='/api/pools')return api(request,env,ctx);
 if(!Object.hasOwn(ASSETS,path))return new Response('Not found',{status:404});
 const [type,content]=ASSETS[path];
 return new Response(content,{headers:{'content-type':type,'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'"}});
}};
