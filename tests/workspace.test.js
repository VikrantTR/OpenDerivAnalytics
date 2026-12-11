const test=require('node:test'),assert=require('node:assert/strict');const {ledger}=require('../docs/workspace.js');const t=(lots,price,kind='FUT')=>({symbol:'NIFTY',kind,expiry:'2027-01-28',strike:25000,lots,size:10,price});
test('weighted average entry',()=>{const a=ledger([t(1,100),t(1,120)]);assert.equal(a.positions[0].avg,110);assert.equal(a.positions[0].qty,20);});
test('partial close',()=>{const a=ledger([t(2,100),t(-1,120)]);assert.equal(a.realized,200);assert.equal(a.positions[0].qty,10);});
test('short close',()=>assert.equal(ledger([t(-1,100),t(1,80)]).realized,200));
test('position reversal',()=>{const a=ledger([t(1,100),t(-2,120)]);assert.equal(a.realized,200);assert.equal(a.positions[0].qty,-10);assert.equal(a.positions[0].avg,120);});
test('contracts separate',()=>assert.equal(ledger([t(1,100,'CE'),t(-1,100,'PE')]).positions.length,2));
test('zero lots rejected',()=>assert.throws(()=>ledger([t(0,100)])));
