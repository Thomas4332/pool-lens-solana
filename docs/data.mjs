const n=v=>typeof v==='number'||typeof v==='string'&&v.trim()!==''?Math.max(0,Number(v)||0):0;
const clean=v=>typeof v==='string'?v.slice(0,110):'';
const finite=v=>Number.isFinite(v)?v:0;
export function normalize(response){
 if(!Array.isArray(response?.data))throw Error('Formato de dados inesperado.');
 const refs=new Map((Array.isArray(response.included)?response.included:[]).map(r=>[r.id,r.attributes||{}]));
 const unique=new Set();
 return response.data.flatMap(({attributes:a,relationships:r})=>{
  if(!a||!(/^[1-9A-HJ-NP-Za-km-z]{30,46}$/.test(a.address))||unique.has(a.address))return [];
  unique.add(a.address);
  const dex=r?.dex?.data?.id;
  const liquidity=finite(n(a.reserve_in_usd)),volume=finite(n(a.volume_usd?.h24));
  return [{address:a.address,name:clean(a.name)||a.address.slice(0,8),dex:clean(refs.get(dex)?.name)||clean(dex)||'DEX não informada',volume,liquidity,turnover:liquidity>0?finite(volume/liquidity):null,trades:finite(n(a.transactions?.h24?.buys)+n(a.transactions?.h24?.sells))}];
 });
}
export function metrics(pools){
 const ordered=pools.map(p=>p.volume).sort((a,b)=>b-a);
 const total=ordered.reduce((s,n)=>s+n,0);
 const turnovers=pools.map(p=>p.turnover).filter(Number.isFinite).sort((a,b)=>a-b);
 const m=Math.floor(turnovers.length/2);
 return {count:pools.length,concentration:total>0?ordered.slice(0,3).reduce((s,n)=>s+n,0)/total:null,median:turnovers.length?(turnovers.length%2?turnovers[m]:(turnovers[m-1]+turnovers[m])/2):null};
}
