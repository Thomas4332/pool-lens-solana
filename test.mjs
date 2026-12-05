import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalize,metrics} from './docs/data.mjs';
test('normalizes the public response, deduplicates, and handles zero reserves',()=>{
 const a='11111111111111111111111111111111';
 const base={attributes:{address:a,name:'SOL / USDC',reserve_in_usd:'0',volume_usd:{h24:'1300'},transactions:{h24:{buys:8,sells:5}}}};
 const result=normalize({data:[base,base,{attributes:{address:'not-a-pool'}}]});
 assert.equal(result.length,1);assert.equal(result[0].turnover,null);assert.equal(result[0].trades,13);
});
test('computes full-sample concentration and an even-count median',()=>{
 const all=[{volume:45,turnover:3},{volume:30,turnover:2},{volume:15,turnover:1},{volume:10,turnover:4}];
 assert.deepEqual(metrics(all),{count:4,concentration:.9,median:2.5});
 assert.deepEqual(metrics([]),{count:0,concentration:null,median:null});
});
