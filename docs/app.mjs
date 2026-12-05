import {normalize,metrics} from './data.mjs';
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const official=document.querySelector('meta[name=pool-source]')?.content==='/api/pools';
if(official){$('source-credit').textContent='Powered by CoinGecko API';$('source-credit').href='https://www.coingecko.com/en/api'}
const publicSource='https://api.geckoterminal.com/api/v2/networks/solana/trending_pools?include=base_token,quote_token,dex';
const cacheKey=official?'pool-lens-coingecko-v1':'pool-lens-public-v1';
const short=new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1});
const currency=v=>Number.isFinite(v)?'US$ '+short.format(v):'—';
const multiple=v=>Number.isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:2})+'×':'—';
const integer=v=>v.toLocaleString('pt-BR');
const h=(tag,value)=>{let e=document.createElement(tag);if(value!==undefined)e.textContent=value;return e};
let pools=[],selected=null;
const svg=(tag,attrs,txt)=>{const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));if(txt)node.textContent=txt;return node};
function chart(data){
 const p=$('plot'); p.replaceChildren();
 data=data.filter(x=>x.volume>0&&x.liquidity>0);
 if(!data.length){p.append(svg('text',{x:80,y:130},'Sem dados positivos para o gráfico'));return}
 const vals=data.flatMap(x=>[x.liquidity,x.volume]);
 const lo=Math.floor(Math.log10(Math.min(...vals))),hi=Math.max(lo+1,Math.ceil(Math.log10(Math.max(...vals))));
 const scale=v=>(Math.log10(v)-lo)/(hi-lo),x=v=>83+scale(v)*527,y=v=>236-scale(v)*203;
 for(let i=lo;i<=hi;i++){
  if((i-lo)%Math.max(1,Math.ceil((hi-lo)/5))!==0)continue;
  const v=10**i,xx=x(v),yy=y(v);
  p.append(svg('line',{x1:83,y1:yy,x2:610,y2:yy,stroke:'#33413a'}),svg('line',{x1:xx,y1:33,x2:xx,y2:236,stroke:'#33413a'}),svg('text',{x:74,y:yy+4,'text-anchor':'end'},short.format(v)),svg('text',{x:xx,y:253,'text-anchor':'middle'},short.format(v)));
 }
 p.append(svg('text',{x:83,y:19},'Volume 24h · USD'),svg('text',{x:609,y:280,'text-anchor':'end'},'Liquidez atual · USD'));
 for(const d of data){const dot=svg('circle',{cx:x(d.liquidity),cy:y(d.volume),r:d.address===selected?8:5.5,fill:d.address===selected?'#eef4ec':'#d0f76b',opacity:d.address===selected?1:.75,tabindex:0,role:'button','aria-label':'Selecionar '+d.name});dot.append(svg('title',{},d.name));dot.addEventListener('click',()=>pick(d.address));dot.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(d.address);$('name').setAttribute('tabindex','-1');$('name').focus()}});p.append(dot)}
}
function selectPane(){
 const d=pools.find(p=>p.address===selected), a=$('explore');
 $('name').textContent=d?.name??'Selecione uma pool'; $('dex').textContent=d?.dex??'Use o gráfico ou a tabela.'; $('detail').replaceChildren();
 if(d){for(const [label,value] of [['Volume 24h',currency(d.volume)],['Liquidez',currency(d.liquidity)],['Giro',multiple(d.turnover)],['Compras + vendas em 24h',integer(d.trades)]]){
   const wrap=h('div');wrap.append(h('dt',label),h('dd',value));$('detail').append(wrap)}
  a.href='https://www.geckoterminal.com/solana/pools/'+d.address;a.hidden=false;
 }else{a.hidden=true;a.removeAttribute('href')}
}
function render(){
 const q=$('search').value.trim().toLowerCase(), s=$('sort').value;
 const data=pools.filter(p=>(p.name+' '+p.dex).toLowerCase().includes(q)).sort((a,b)=>(b[s]??-1)-(a[s]??-1));
 if(!data.some(p=>p.address===selected))selected=data[0]?.address??null;
 const rows=$('rows');rows.replaceChildren();
 for(const d of data){
  const row=h('tr'),cell=h('td'), button=h('button',d.name);button.type='button';button.dataset.pool=d.address;
  button.setAttribute('aria-pressed',String(d.address===selected));
  button.addEventListener('click',()=>{pick(d.address);[...rows.querySelectorAll('button')].find(e=>e.dataset.pool===d.address)?.focus()});cell.append(button);
  row.append(cell,h('td',currency(d.volume)),h('td',currency(d.liquidity)),h('td',multiple(d.turnover)),h('td',integer(d.trades)));rows.append(row);
 }
 if(!data.length){const row=h('tr'), td=h('td',pools.length?'Nenhuma pool corresponde ao filtro.':'Nenhum dado disponível. Tente atualizar.');td.colSpan=5;row.append(td);rows.append(row)}
 chart(data);selectPane();
}
function pick(address){selected=address;render()}
function show(data,stamp,stale,label){
 $('source-credit').textContent=label==='coingecko'?'Powered by CoinGecko API':'On-chain data provided by GeckoTerminal';
 $('source-credit').href=label==='coingecko'?'https://www.coingecko.com/en/api':'https://www.geckoterminal.com';
 pools=normalize(data); if(!pools.length)throw Error('Não há pools na resposta.');
 const m=metrics(pools);
 $('count').textContent=integer(m.count);$('concentration').textContent=m.concentration===null?'—':m.concentration.toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:1});$('median').textContent=multiple(m.median);
 $('status').textContent=(stale?'Falha na atualização. Última consulta local: ':'Consulta recebida: ')+new Date(stamp).toLocaleString('pt-BR');
 render();
}
async function refresh(){
 $('refresh').disabled=true;$('status').textContent='Buscando dados públicos…';
 try{
  const sources=official?[['/api/pools','coingecko'],[publicSource,'geckoterminal']]:[[publicSource,'geckoterminal']];
  let done=false;
  for(const [url,label] of sources)try{
   const r=await fetch(url,{signal:AbortSignal.timeout(9500),headers:{Accept:'application/json'}});
   if(!r.ok)continue;
   const value=await r.json(),data=label==='coingecko'?value.data:value,t=label==='coingecko'?value.received:Date.now();
   show(data,t,false,label);try{localStorage.setItem(cacheKey,JSON.stringify({data,t,label}))}catch{}
   done=true;break;
  }catch{}
  if(!done)throw Error('Data unavailable');
 }catch{try{const previous=JSON.parse(localStorage.getItem(cacheKey)||'null');if(!previous)throw Error();show(previous.data,previous.t,true,previous.label)}
 catch{$('status').textContent='Não foi possível buscar os dados agora.';render()}}
 finally{$('refresh').disabled=false}
}
$('search').addEventListener('input',render);$('sort').addEventListener('change',render);$('refresh').addEventListener('click',refresh);refresh();
