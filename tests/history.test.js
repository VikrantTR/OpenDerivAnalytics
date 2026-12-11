const test=require('node:test'),assert=require('node:assert/strict');const {parseHistory,historyStats}=require('../docs/history.js');
const header='date,open,high,low,close,volume\n',a='2026-01-05,100,110,95,100,10',b='2026-01-06,100,120,99,110,20',c='2026-01-07,110,112,90,99,30';
test('sort and parse',()=>assert.equal(parseHistory(header+b+'\n'+a)[0].date,'2026-01-05'));
test('returns and drawdown',()=>{const s=historyStats(parseHistory(header+[a,b,c].join('\n')));assert.ok(Math.abs(s.periodReturn+.01)<1e-12);assert.ok(Math.abs(s.drawdown+.1)<1e-12);assert.ok(s.volatility>0);});
test('duplicate dates rejected',()=>assert.throws(()=>parseHistory(header+a+'\n'+a)));
test('invalid OHLC rejected',()=>assert.throws(()=>parseHistory(header+a+'\n2026-01-06,100,90,80,110,20')));
test('invalid date rejected',()=>assert.throws(()=>parseHistory(header+a+'\n2026-02-30,100,120,90,110,20')));
test('two rows have unavailable volatility',()=>assert.equal(historyStats(parseHistory(header+a+'\n'+b)).volatility,null));
