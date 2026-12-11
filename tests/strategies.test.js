const test=require('node:test'),assert=require('node:assert/strict');const {analyze,presets}=require('../docs/strategies.js');
const leg=(kind,strike,premium,qty)=>({kind,strike,premium,qty});
test('long call scales with lot size',()=>{const a=analyze([leg('call',100,5,2)],50,110);assert.equal(a.pnl,500);assert.equal(a.min,-500);assert.equal(a.max,Infinity);assert.deepEqual(a.roots,[105]);});
test('short call has unlimited loss',()=>{const a=analyze([leg('call',100,5,-1)],1,120);assert.equal(a.min,-Infinity);assert.equal(a.max,5);});
test('long put bounded at zero spot',()=>{const a=analyze([leg('put',100,5,1)],1,0);assert.equal(a.max,95);assert.equal(a.min,-5);assert.deepEqual(a.roots,[95]);});
test('iron condor',()=>{const a=analyze(presets['Iron condor'].map(x=>leg(...x)),1,25000);assert.equal(a.max,180);assert.equal(a.min,-120);assert.deepEqual(a.roots,[24620,25380]);});
test('zero payoff interval',()=>{const a=analyze([leg('call',100,0,1)],1,50);assert.deepEqual(a.flat,[[0,100]]);});
test('invalid lot rejected',()=>assert.throws(()=>analyze([leg('call',100,5,1)],0,100)));
test('strangle has two roots',()=>{const a=analyze([leg('put',90,2,1),leg('call',110,3,1)],1,100);assert.deepEqual(a.roots,[85,115]);});
