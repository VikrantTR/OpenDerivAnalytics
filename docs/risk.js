'use strict';
(function(){
const N=x=>{const z=Math.abs(x),t=1/(1+.2316419*z),p=1-Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>=0?p:1-p;};
function portfolio(legs,lot,s,t,r,v,q=0){
 if(!Array.isArray(legs)||!legs.length||legs.length>20||!Number.isSafeInteger(lot)||lot<=0||![s,t,r,v,q].every(Number.isFinite)||s<=0||t<0||v<=0)throw Error('Invalid portfolio assumptions');
 const a={value:0,delta:0,gamma:0,theta:0,vega:0,rho:0};
 for(const l of legs){
  if(!['call','put'].includes(l.kind)||!Number.isFinite(l.strike)||l.strike<=0||!Number.isSafeInteger(l.qty)||!l.qty)throw Error('Invalid leg');
  const k=l.strike,m=l.qty*lot,c=l.kind==='call';
  if(t===0){a.value+=m*Math.max(c?s-k:k-s,0);continue;}
  const d=(Math.log(s/k)+(r-q+v*v/2)*t)/(v*Math.sqrt(t)),e=d-v*Math.sqrt(t),A=Math.exp(-q*t),B=Math.exp(-r*t),pdf=Math.exp(-d*d/2)/Math.sqrt(2*Math.PI),base=-s*A*pdf*v/(2*Math.sqrt(t));
  a.value+=m*(c?s*A*N(d)-k*B*N(e):k*B*N(-e)-s*A*N(-d));
  a.delta+=m*(c?A*N(d):-A*N(-d));a.gamma+=m*A*pdf/(s*v*Math.sqrt(t));
  a.theta+=m*(c?base-r*k*B*N(e)+q*s*A*N(d):base+r*k*B*N(-e)-q*s*A*N(-d))/365;
  a.vega+=m*s*A*pdf*Math.sqrt(t)/100;a.rho+=m*(c?k*t*B*N(e):-k*t*B*N(-e))/100;
 }
 if(!Object.values(a).every(Number.isFinite))throw Error('Numerical overflow');return a;
}
function tailRisk(losses,confidence){
 if(!Array.isArray(losses)||!losses.length||!losses.every(Number.isFinite)||!(confidence>0&&confidence<1))throw Error('Invalid loss sample');
 const sorted=[...losses].sort((a,b)=>a-b),n=sorted.length,tail=(1-confidence)*n;
 const k=Math.min(n-1,Math.max(0,Math.ceil(confidence*n)-1));
 let remaining=tail,sum=0;for(let i=n-1;i>=0&&remaining>1e-12;i--){const w=Math.min(1,remaining);sum+=w*sorted[i];remaining-=w;}
 return {var:sorted[k],es:sum/tail,n};
}
function historicalRisk(legs,lot,s,t,r,v,q,returns,confidence){
 if(!Array.isArray(returns)||returns.length<Math.ceil(5/(1-confidence)-1e-9)||returns.length>5000||returns.some(x=>!Number.isFinite(x)||x<=-1))throw Error('Require at least five expected tail observations (100 returns at 95%, 500 at 99%)');
 const base=portfolio(legs,lot,s,t,r,v,q).value;
 return tailRisk(returns.map(x=>base-portfolio(legs,lot,s*(1+x),Math.max(0,t-1/365),r,v,q).value),confidence);
}
function stress(legs,lot,s,t,r,v,q){
 const base=portfolio(legs,lot,s,t,r,v,q).value;
 return [-.1,-.05,-.02,0,.02,.05,.1].map(shock=>[-.05,0,.05].map(dv=>v+dv>0?portfolio(legs,lot,s*(1+shock),t,r,v+dv,q).value-base:null));
}
if(typeof module!=='undefined')module.exports={portfolio,tailRisk,historicalRisk,stress};
if(typeof document==='undefined')return;
const el=id=>document.getElementById(id),fmt=x=>x===null?'N/A':x.toLocaleString('en-IN',{maximumFractionDigits:4});
let returns=null,source='No historical returns imported',report=null;
function parse(text){const lines=text.trim().split(/\r?\n/);if(lines.shift().trim().toLowerCase()!=='return')throw Error('Expected single column header: return');if(lines.length>5000||lines.some(x=>!x.trim()||!Number.isFinite(Number(x))||Number(x)<=-1))throw Error('Invalid decimal simple returns');return lines.map(Number);}
el('riskFile').onchange=async()=>{try{const f=el('riskFile').files[0];if(!f)return;if(f.size>500000)throw Error('File too large');returns=parse(await f.text());source='User-imported returns, unverified';run();}catch(e){returns=null;source='Import failed: '+e.message;run();}};
el('riskDemo').onclick=()=>{returns=Array.from({length:500},(_,i)=>.012*Math.sin(i*2.399)+.007*Math.cos(i*.79)-(i%37===0?.045:0));source='Synthetic demonstration returns — not market observations';run();};
function inputs(){const legs=Array.from(el('multiRows').rows,tr=>{const [k,s,p,q]=tr.querySelectorAll('input,select');if([s,p,q].some(x=>!x.value.trim()))throw Error('Complete all strategy legs');return {kind:k.value,strike:Number(s.value),premium:Number(p.value),qty:Number(q.value)};});const ids=['multiLot','riskSpot','riskDays','riskRate','riskVol','riskYield','riskConfidence'];if(ids.some(x=>!el(x).value.trim()))throw Error('Complete risk assumptions');const [lot,s,days,r,v,q,c]=ids.map(x=>Number(el(x).value));if(days<1||!Number.isInteger(days))throw Error('Days must be a positive integer');return {legs,lot,s,t:days/365,r:r/100,v:v/100,q:q/100,c:c/100};}
function run(){report=null;el('riskExport').disabled=true;el('riskMetrics').replaceChildren();el('riskStress').replaceChildren();try{const {legs,lot,s,t,r,v,q,c}=inputs(),a=portfolio(legs,lot,s,t,r,v,q),matrix=stress(legs,lot,s,t,r,v,q);let risk=null,note=source;if(returns){try{risk=historicalRisk(legs,lot,s,t,r,v,q,returns,c);}catch(e){note+=' | '+e.message;}}
 const metrics={'Signed model value (₹)':a.value,'Delta (₹ / point)':a.delta,'Gamma (₹ / point²)':a.gamma,'Theta (₹ / day)':a.theta,'Vega (₹ / vol point)':a.vega,'Rho (₹ / rate point)':a.rho,'1-day VaR (₹)':risk?.var??null,'1-day Expected Shortfall (₹)':risk?.es??null};
 el('riskMetrics').replaceChildren(...Object.entries(metrics).map(([k,v])=>{const d=document.createElement('div'),b=document.createElement('b');d.textContent=k;b.textContent=fmt(v);d.append(b);return d;}));
 const shocks=[-10,-5,-2,0,2,5,10];matrix.forEach((row,i)=>{const tr=document.createElement('tr');[shocks[i]+'%',...row].forEach((x,j)=>{const td=document.createElement('td');td.textContent=j?fmt(x):x;if(j&&x!==null)td.style.color=x<0?'#fb7185':x>0?'#34d399':'';tr.append(td);});el('riskStress').append(tr);});
 el('riskStatus').textContent=note+' | '+(returns?.length||0)+' returns | '+(100*c)+'% confidence | signed loss convention';
 report=[['OpenDerivAnalytics portfolio risk report'],['Generated UTC',new Date().toISOString()],['Data source',source],['Risk note',note],['Spot',s],['Days',t*365],['Rate decimal',r],['Volatility decimal',v],['Yield decimal',q],['Confidence',c],['Lot size',lot],['Historical observations',returns?.length||0],['Option type','Strike','Premium','Signed lots'],...legs.map(l=>[l.kind,l.strike,l.premium,l.qty]),...Object.entries(metrics),['Spot shock %','Vol -5pp','Vol unchanged','Vol +5pp'],...matrix.map((row,i)=>[shocks[i],...row])];el('riskExport').disabled=false;
 }catch(e){el('riskStatus').textContent=e.message;}}
 for(const id of ['advanced','risk']){el(id).addEventListener('input',()=>{report=null;el('riskExport').disabled=true;el('riskStatus').textContent='Inputs changed; recalculate risk.';});}el('advanced').addEventListener('click',e=>{if(e.target.closest('button')){report=null;el('riskExport').disabled=true;el('riskStatus').textContent='Strategy changed; recalculate risk.';}});el('riskRun').onclick=run;el('riskExport').onclick=()=>{if(!report)return;const csv=report.map(row=>row.map(x=>'"'+String(x??'N/A').replace(/"/g,'""')+'"').join(',')).join('\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),a=document.createElement('a');a.href=url;a.download='portfolio-risk.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};run();
})();
