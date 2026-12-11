'use strict';
(function(){
function ledger(trades){
 const positions=new Map();let realized=0;
 for(const t of trades){
  if(!/^[A-Z0-9 ._-]{1,40}$/.test(t.symbol)||!['FUT','CE','PE'].includes(t.kind)||!/^\d{4}-\d{2}-\d{2}$/.test(t.expiry)||!Number.isFinite(t.strike)||t.strike<0||(t.kind!=='FUT'&&t.strike<=0)||!Number.isSafeInteger(t.lots)||!t.lots||!Number.isSafeInteger(t.size)||t.size<1||!Number.isFinite(t.price)||t.price<0)throw Error('Invalid trade');
  const key=[t.symbol,t.kind,t.expiry,t.kind==='FUT'?0:t.strike,t.size].join('|'),p=positions.get(key)||{key,qty:0,avg:0,realized:0};const n=t.lots*t.size;
  if(!Number.isSafeInteger(n))throw Error('Quantity too large');
  if(!p.qty||Math.sign(p.qty)===Math.sign(n)){p.avg=(Math.abs(p.qty)*p.avg+Math.abs(n)*t.price)/(Math.abs(p.qty)+Math.abs(n));p.qty+=n;}
  else{const closed=Math.min(Math.abs(p.qty),Math.abs(n)),gain=closed*(t.price-p.avg)*Math.sign(p.qty);p.realized+=gain;realized+=gain;const old=p.qty;p.qty+=n;if(!p.qty)p.avg=0;else if(Math.sign(old)!==Math.sign(p.qty))p.avg=t.price;}
  positions.set(key,p);
 }
 return {positions:[...positions.values()],realized};
}
function valuation(trades,marks,capital){
 if(!Number.isFinite(capital)||capital<=0)throw Error('Positive starting capital required');
 const l=ledger(trades);let unrealized=0;
 for(const p of l.positions){if(!p.qty)continue;const m=marks[p.key];if(!Object.hasOwn(marks,p.key)||!Number.isFinite(m)||m<0)throw Error('Every open position needs a valid manual mark');unrealized+=(m-p.avg)*p.qty;}
 return {realized:l.realized,unrealized,equity:capital+l.realized+unrealized};
}
function performance(points,capital){
 if(!Number.isFinite(capital)||capital<=0||points.some(p=>!Number.isFinite(p.equity)))throw Error('Invalid equity series');
 let peak=capital,drawdown=0,absoluteDrawdown=0;
 for(const p of points){peak=Math.max(peak,p.equity);drawdown=Math.max(drawdown,(peak-p.equity)/peak);absoluteDrawdown=Math.max(absoluteDrawdown,peak-p.equity);}
 const equity=points.length?points.at(-1).equity:capital;
 return {equity,profit:equity-capital,returnPct:100*(equity/capital-1),drawdownPct:100*drawdown,absoluteDrawdown};
}
if(typeof module!=='undefined')module.exports={ledger,valuation,performance};
if(typeof document==='undefined')return;
const el=id=>document.getElementById(id),key='OpenDerivAnalytics.workspace.v1',empty=()=>({watch:[],saved:[],trades:[],marks:{}});let state=empty();
try{const x=JSON.parse(localStorage.getItem(key));if(x&&Array.isArray(x.watch)&&Array.isArray(x.saved)&&Array.isArray(x.trades)&&x.marks&&typeof x.marks==='object'){ledger(x.trades);state=x;}}catch(e){el('wsStatus').textContent='Stored data could not be loaded.';}
function save(){try{localStorage.setItem(key,JSON.stringify(state));el('wsStatus').textContent='Saved on this browser.';}catch(e){el('wsStatus').textContent='Storage unavailable; changes are session-only.';}}
const fmt=x=>Number.isFinite(x)?x.toLocaleString('en-IN',{maximumFractionDigits:2}):'N/A';
function tableRow(body,values){const tr=document.createElement('tr');for(const x of values){const td=document.createElement('td');if(x instanceof Node)td.append(x);else td.textContent=x;tr.append(td);}body.append(tr);}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;}
function render(){const w=el('wsWatchRows'),p=el('wsSavedRows'),tr=el('wsTradeRows'),pos=el('wsPositions');[w,p,tr,pos].forEach(x=>x.replaceChildren());state.watch.forEach((x,i)=>tableRow(w,[x.symbol,fmt(x.price),x.time,button('Remove',()=>{state.watch.splice(i,1);save();render();})]));state.saved.forEach((x,i)=>tableRow(p,[x.name,x.legs.length,x.lot,x.time,button('Load',()=>load(x)),button('Remove',()=>{state.saved.splice(i,1);save();render();})]));state.trades.forEach(t=>tableRow(tr,[t.time,t.symbol,t.kind,t.expiry,t.strike,t.lots,t.size,fmt(t.price)]));
 const l=ledger(state.trades);let unreal=0,missing=0;for(const x of l.positions){if(!x.qty)continue;const mark=Object.hasOwn(state.marks,x.key)?state.marks[x.key]:null;const pnl=mark===null?null:(mark-x.avg)*x.qty;if(pnl===null)missing++;else unreal+=pnl;const input=document.createElement('input');input.type='number';input.min='0';input.step='any';input.placeholder='Manual mark';input.setAttribute('aria-label','Mark for '+x.key);if(mark!==null)input.value=mark;input.onchange=()=>{if(!input.value.trim())delete state.marks[x.key];else if(Number.isFinite(Number(input.value))&&Number(input.value)>=0)state.marks[x.key]=Number(input.value);else return;save();render();};tableRow(pos,[x.key,x.qty,fmt(x.avg),input,fmt(pnl),fmt(x.realized)]);}
 el('wsPnl').textContent='Realized P/L ₹'+fmt(l.realized)+' | Unrealized P/L '+(missing?'incomplete ('+missing+' unmarked positions)':'₹'+fmt(unreal))+' | Marked positions subtotal ₹'+fmt(unreal);}
function getNum(id){const s=el(id).value.trim();if(!s||!Number.isFinite(Number(s)))throw Error('Enter valid '+id);return Number(s);}
function action(fn){try{fn();save();render();}catch(e){el('wsStatus').textContent=e.message;}}
el('wsWatchAdd').onclick=()=>action(()=>{const symbol=el('wsSymbol').value.trim().toUpperCase(),price=getNum('wsPrice');if(!/^[A-Z0-9 ._-]{1,40}$/.test(symbol)||price<0)throw Error('Invalid watchlist entry');const row={symbol,price,time:new Date().toISOString()};state.watch=state.watch.filter(x=>x.symbol!==symbol);if(state.watch.length>=100)throw Error('Watchlist limit 100');state.watch.push(row);});
el('wsSavePortfolio').onclick=()=>action(()=>{const name=el('wsName').value.trim();if(!name||name.length>60)throw Error('Enter a name up to 60 characters');const legs=Array.from(el('multiRows').rows,tr=>{const [k,s,p,q]=tr.querySelectorAll('select,input');if([s,p,q].some(x=>!x.value.trim()))throw Error('Complete all legs');return {kind:k.value,strike:Number(s.value),premium:Number(p.value),qty:Number(q.value)};});const lot=getNum('multiLot'),spot=getNum('multiSpot');analyze(legs,lot,spot);if(state.saved.length>=100)throw Error('Saved portfolio limit 100');state.saved.push({name,legs,lot,spot,time:new Date().toISOString()});});
function load(x){try{analyze(x.legs,x.lot,x.spot);el('multiRows').replaceChildren();for(const l of x.legs){el('multiAdd').click();const [k,s,p,q]=el('multiRows').lastElementChild.querySelectorAll('select,input');k.value=l.kind;s.value=l.strike;p.value=l.premium;q.value=l.qty;}el('multiLot').value=x.lot;el('multiSpot').value=x.spot;el('multiCalculate').click();el('riskRun').click();el('wsStatus').textContent='Portfolio loaded into advanced builder.';}catch(e){el('wsStatus').textContent=e.message;}}
el('wsTradeAdd').onclick=()=>action(()=>{if(state.trades.length>=2000)throw Error('Ledger limit 2000 trades');const t={time:new Date().toISOString(),symbol:el('tradeSymbol').value.trim().toUpperCase(),kind:el('tradeKind').value,expiry:el('tradeExpiry').value,strike:el('tradeKind').value==='FUT'?0:getNum('tradeStrike'),lots:getNum('tradeLots'),size:getNum('tradeSize'),price:getNum('tradePrice')};const d=new Date(t.expiry+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==t.expiry)throw Error('Invalid expiry date');ledger([...state.trades,t]);const affected=ledger([t]).positions[0].key;delete state.marks[affected];state.trades.push(t);});
el('wsUndo').onclick=()=>action(()=>{const t=state.trades.pop();if(t)delete state.marks[ledger([t]).positions[0].key];});
el('wsDownload').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='open-deriv-workspace.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
const perfKey='OpenDerivAnalytics.performance.v1';let perf={capital:null,points:[]};
try{const p=JSON.parse(localStorage.getItem(perfKey));if(p&&Number.isFinite(p.capital)&&p.capital>0&&Array.isArray(p.points)&&p.points.every(x=>Number.isFinite(x.equity)&&Number.isFinite(Date.parse(x.time))&&Number.isFinite(x.realized)&&Number.isFinite(x.unrealized)))perf=p;}catch(e){}
if(perf.capital!==null)el('perfCapital').value=perf.capital;
function persistPerf(){try{localStorage.setItem(perfKey,JSON.stringify(perf));el('perfStatus').textContent='Snapshot history saved locally.';}catch(e){el('perfStatus').textContent='Storage unavailable; history is session-only.';}}
function renderPerf(){
 const c=perf.capital??Number(el('perfCapital').value);el('perfRows').replaceChildren();el('perfMetrics').replaceChildren();el('perfChart').replaceChildren();if(!(c>0&&Number.isFinite(c)))return;
 const a=performance(perf.points,c);el('perfCapital').disabled=perf.points.length>0;
 for(const [k,v] of Object.entries({'Latest recorded equity (₹)':a.equity,'Cumulative P/L (₹)':a.profit,'Return %':a.returnPct,'Maximum drawdown %':a.drawdownPct,'Maximum drawdown (₹)':a.absoluteDrawdown})){const d=document.createElement('div'),b=document.createElement('b');d.textContent=k;b.textContent=fmt(v);d.append(b);el('perfMetrics').append(d);}
 perf.points.forEach(p=>tableRow(el('perfRows'),[p.time,fmt(p.realized),fmt(p.unrealized),fmt(p.equity)]));
 if(!perf.points.length)return;
 const vals=[c,...perf.points.map(p=>p.equity)],lo=Math.min(...vals),hi=Math.max(...vals),range=hi-lo||1;
 const start=Date.parse(perf.points[0].time),end=Date.parse(perf.points.at(-1).time),X=t=>65+650*(end===start?0:(t-start)/(end-start)),Y=v=>205-175*(v-lo)/range;
 const coords=perf.points.map(p=>X(Date.parse(p.time))+','+Y(p.equity)).join(' ');
 el('perfChart').innerHTML='<line x1="65" x2="715" y1="'+Y(c)+'" y2="'+Y(c)+'" stroke="#94a3b8" stroke-dasharray="5 4"/><polyline points="'+coords+'" stroke="#60a5fa" fill="none" stroke-width="3"/>'+perf.points.map(p=>'<circle cx="'+X(Date.parse(p.time))+'" cy="'+Y(p.equity)+'" r="3" fill="#60a5fa"/>').join('')+'<text x="5" y="30" font-size="11">'+hi.toFixed(0)+'</text><text x="5" y="205" font-size="11">'+lo.toFixed(0)+'</text>';
}
el('perfCapture').onclick=()=>{try{if(perf.points.length>=2000)throw Error('Snapshot limit reached; export your history');const c=perf.capital??getNum('perfCapital');const v=valuation(state.trades,state.marks,c);perf.capital=c;perf.points.push({time:new Date().toISOString(),...v});persistPerf();renderPerf();}catch(e){el('perfStatus').textContent=e.message;}};
el('perfReset').onclick=()=>{if(!confirm('Clear performance snapshots? Trades and watchlists are retained.'))return;perf={capital:null,points:[]};el('perfCapital').disabled=false;persistPerf();renderPerf();};
el('perfExport').onclick=()=>{const csv='timestamp_utc,starting_capital,realized_pnl,unrealized_pnl,equity\n'+perf.points.map(p=>[p.time,perf.capital,p.realized,p.unrealized,p.equity].join(',')).join('\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),a=document.createElement('a');a.href=u;a.download='portfolio-performance.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
el('perfCapital').onchange=renderPerf;render();renderPerf();
})();
