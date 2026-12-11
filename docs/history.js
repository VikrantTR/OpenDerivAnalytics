'use strict';
// Numeric daily OHLCV CSV, one instrument and consistent units.
function parseHistory(csv){
 const lines=csv.trim().split(/\r?\n/);
 if(lines.shift().trim().toLowerCase()!=='date,open,high,low,close,volume')throw Error('Expected date,open,high,low,close,volume');
 if(lines.length<2||lines.length>5000)throw Error('Provide 2–5000 daily observations');
 const rows=lines.map(line=>{
  const a=line.split(',').map(x=>x.trim());
  if(a.length!==6||a.some(x=>!x)||!/^\d{4}-\d{2}-\d{2}$/.test(a[0]))throw Error('Invalid row');
  const d=new Date(a[0]+'T00:00:00Z');
  if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==a[0])throw Error('Invalid date');
  const [o,h,l,c,v]=a.slice(1).map(Number);
  if(![o,h,l,c,v].every(Number.isFinite)||Math.min(o,h,l,c)<=0||v<0||h<Math.max(o,c,l)||l>Math.min(o,c))throw Error('Invalid OHLCV values');
  return {date:a[0],open:o,high:h,low:l,close:c,volume:v};
 }).sort((a,b)=>a.date.localeCompare(b.date));
 if(new Set(rows.map(r=>r.date)).size!==rows.length)throw Error('Duplicate dates');
 return rows;
}
function historyStats(rows){
 const last=rows.at(-1),prev=rows.at(-2);
 const rets=rows.slice(1).map((r,i)=>Math.log(r.close/rows[i].close));
 const mean=rets.reduce((a,b)=>a+b,0)/rets.length;
 let peak=rows[0].close,dd=0;
 for(const r of rows){peak=Math.max(peak,r.close);dd=Math.min(dd,r.close/peak-1);}
 return {close:last.close,change:last.close/prev.close-1,periodReturn:last.close/rows[0].close-1,volatility:rets.length>1?Math.sqrt(rets.reduce((a,b)=>a+(b-mean)**2,0)/(rets.length-1)*252):null,drawdown:dd};
}
if(typeof module!=='undefined')module.exports={parseHistory,historyStats};
if(typeof document!=='undefined'){
 const by=id=>document.getElementById(id);
 const demo='date,open,high,low,close,volume\n2026-01-05,25000,25120,24920,25080,150000\n2026-01-06,25080,25220,25030,25190,180000\n2026-01-07,25190,25200,24970,25010,210000\n2026-01-08,25010,25180,24980,25150,175000\n2026-01-09,25150,25300,25100,25250,220000\n2026-01-12,25250,25310,25090,25120,195000';
 let rows=parseHistory(demo);
 const pct=v=>v===null?'N/A':(100*v).toFixed(2)+'%';
 function render(source){
  by('historySource').textContent=source+' | '+rows[0].date+' to '+rows.at(-1).date+' | '+rows.length+' observations';
  const s=historyStats(rows),items={'Last close':s.close.toFixed(2),'Daily change':pct(s.change),'Period return':pct(s.periodReturn),'Annualized volatility':pct(s.volatility),'Maximum drawdown':pct(s.drawdown)};
  by('historyMetrics').replaceChildren(...Object.entries(items).map(([k,v])=>{const d=document.createElement('div'),b=document.createElement('b');d.textContent=k;b.textContent=v;d.append(b);return d;}));
  const w=760,h=290,lo=Math.min(...rows.map(r=>r.low)),hi=Math.max(...rows.map(r=>r.high)),range=hi-lo||1,x=i=>50+(i+.5)*690/rows.length,y=p=>20+190*(hi-p)/range;
  const candleWidth=Math.max(.5,Math.min(18,450/rows.length)),maxV=Math.max(1,...rows.map(r=>r.volume));
  const candles=rows.map((r,i)=>{const color=r.close>=r.open?'#34d399':'#fb7185';return '<line x1="'+x(i)+'" x2="'+x(i)+'" y1="'+y(r.high)+'" y2="'+y(r.low)+'" stroke="'+color+'"/><rect x="'+(x(i)-candleWidth/2)+'" y="'+Math.min(y(r.open),y(r.close))+'" width="'+candleWidth+'" height="'+Math.max(1,Math.abs(y(r.open)-y(r.close)))+'" fill="'+color+'"/><rect x="'+(x(i)-candleWidth/2)+'" y="'+(270-45*r.volume/maxV)+'" width="'+candleWidth+'" height="'+(45*r.volume/maxV)+'" fill="'+color+'" opacity=".6"/>';}).join('');
  const line='<polyline fill="none" stroke="#60a5fa" stroke-width="2" points="'+rows.map((r,i)=>x(i)+','+y(r.close)).join(' ')+'"/>';
  by('historyChart').innerHTML='<text x="2" y="20" fill="currentColor" font-size="11">'+hi.toFixed(0)+'</text><text x="2" y="210" fill="currentColor" font-size="11">'+lo.toFixed(0)+'</text>'+(by('chartType').value==='line'?line:candles)+'<text x="50" y="286" fill="currentColor" font-size="11">'+rows[0].date+'</text><text x="655" y="286" fill="currentColor" font-size="11">'+rows.at(-1).date+'</text>';
 }
 let source='Synthetic demo — not actual market data';
 by('historyFile').onchange=async()=>{try{const f=by('historyFile').files[0];if(!f)return;if(f.size>2000000)throw Error('File exceeds 2 MB');rows=parseHistory(await f.text());source='User-imported data (unverified)';render(source);}catch(e){by('historySource').textContent='Import failed: '+e.message+'; previous data retained.';}};
 by('historyReset').onclick=()=>{rows=parseHistory(demo);source='Synthetic demo — not actual market data';by('historyFile').value='';render(source);};
 by('chartType').onchange=()=>render(source);
 by('historyDownload').onclick=()=>{const url=URL.createObjectURL(new Blob(['date,open,high,low,close,volume\n'+rows.map(r=>[r.date,r.open,r.high,r.low,r.close,r.volume].join(',')).join('\n')],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='history.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 render(source);
}
