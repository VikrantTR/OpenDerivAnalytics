const test=require('node:test'),assert=require('node:assert/strict');const {ledger}=require('../docs/workspace.js');const t=(lots,price,kind='FUT')=>({symbol:'NIFTY',kind,expiry:'2027-01-28',strike:25000,lots,size:10,price});
test('weighted average entry',()=>{const a=ledger([t(1,100),t(1,120)]);assert.equal(a.positions[0].avg,110);assert.equal(a.positions[0].qty,20);});
test('partial close',()=>{const a=ledger([t(2,100),t(-1,120)]);assert.equal(a.realized,200);assert.equal(a.positions[0].qty,10);});
test('short close',()=>assert.equal(ledger([t(-1,100),t(1,80)]).realized,200));
test('position reversal',()=>{const a=ledger([t(1,100),t(-2,120)]);assert.equal(a.realized,200);assert.equal(a.positions[0].qty,-10);assert.equal(a.positions[0].avg,120);});
test('contracts separate',()=>assert.equal(ledger([t(1,100,'CE'),t(-1,100,'PE')]).positions.length,2));
test('zero lots rejected',()=>assert.throws(()=>ledger([t(0,100)])));

const {valuation,performance}=require('../docs/workspace.js');
test('equity includes realized and unrealized P/L',()=>{const trades=[t(2,100),t(-1,120)],key=ledger(trades).positions[0].key;assert.deepEqual(valuation(trades,{[key]:110},10000),{realized:200,unrealized:100,equity:10300});});
test('missing mark rejected',()=>assert.throws(()=>valuation([t(1,100)],{},10000)));
test('closed positions need no mark',()=>assert.equal(valuation([t(1,100),t(-1,120)],{},10000).equity,10200));
test('drawdown includes starting capital',()=>{const a=performance([{equity:9000},{equity:12000},{equity:9600}],10000);assert.equal(a.drawdownPct,20);assert.equal(a.absoluteDrawdown,2400);assert.ok(Math.abs(a.returnPct+4)<1e-9);});
test('empty performance history',()=>assert.equal(performance([],10000).equity,10000));
