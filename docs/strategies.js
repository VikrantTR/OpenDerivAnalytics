'use strict';
function analyze(legs,lotSize,spot){
 if(!Array.isArray(legs)||!legs.length||legs.length>20||!Number.isSafeInteger(lotSize)||lotSize<=0||!Number.isFinite(spot)||spot<0)throw Error('Invalid portfolio inputs');
 for(const l of legs)if(!['call','put'].includes(l.kind)||!Number.isFinite(l.strike)||l.strike<=0||!Number.isFinite(l.premium)||l.premium<0||!Number.isSafeInteger(l.qty)||l.qty===0)throw Error('Invalid option leg');
 const pnl=x=>lotSize*legs.reduce((a,l)=>a+l.qty*(Math.max(l.kind==='call'?x-l.strike:l.strike-x,0)-l.premium),0);
 const knots=[0,...new Set(legs.map(l=>l.strike).sort((a,b)=>a-b))],ys=knots.map(pnl);
 const slope=lotSize*legs.filter(l=>l.kind==='call').reduce((a,l)=>a+l.qty,0);
 const eps=1e-7,roots=[],flat=[];
 for(let i=0;i<knots.length-1;i++){
  const a=knots[i],b=knots[i+1],u=ys[i],v=ys[i+1];
  if(Math.abs(u)<eps&&Math.abs(v)<eps)flat.push([a,b]);
  else if(u*v<0)roots.push(a-u*(b-a)/(v-u));
 }
 knots.forEach((x,i)=>{if(Math.abs(ys[i])<eps)roots.push(x);});
 const k=knots.at(-1),y=ys.at(-1);
 if(slope===0&&Math.abs(y)<eps)flat.push([k,Infinity]);
 if(slope!==0&&k-y/slope>k)roots.push(k-y/slope);
 return {pnl:pnl(spot),premiumCashflow:-lotSize*legs.reduce((a,l)=>a+l.qty*l.premium,0),max:slope>0?Infinity:Math.max(...ys),min:slope<0?-Infinity:Math.min(...ys),roots:[...new Set(roots)].sort((a,b)=>a-b),flat,knots,evaluate:pnl};
}
const presets={
 'Iron condor':[['put',24500,60,1],['put',24800,150,-1],['call',25200,150,-1],['call',25500,60,1]],
 'Long call butterfly':[['call',24500,650,1],['call',25000,350,-2],['call',25500,150,1]],
 'Long strangle':[['put',24800,150,1],['call',25200,150,1]],
 'Short strangle':[['put',24800,150,-1],['call',25200,150,-1]],
 'Bull put credit spread':[['put',24500,60,1],['put',24800,150,-1]],
 'Bear call credit spread':[['call',25200,150,-1],['call',25500,60,1]],
 'Long straddle':[['call',25000,350,1],['put',25000,350,1]]
};
if(typeof module!=='undefined')module.exports={analyze,presets};
if(typeof document!=='undefined'){
 const $=x=>document.getElementById(x),body=$('multiRows'),fmt=x=>Number.isFinite(x)?x.toLocaleString('en-IN',{maximumFractionDigits:2}):x>0?'Unlimited':'Unlimited loss';
 function row(values=['call',25000,100,1]){
  if(body.children.length>=20)return;
  const tr=document.createElement('tr');
  const td=()=>{const t=document.createElement('td');tr.append(t);return t;};
  const sel=document.createElement('select');for(const k of ['call','put'])sel.add(new Option(k,k));sel.value=values[0];sel.setAttribute('aria-label','Option type');td().append(sel);
  for(let i=1;i<4;i++){const n=document.createElement('input');n.type='number';n.step=i===3?'1':'any';if(i<3)n.min=i===1?'0.01':'0';n.value=values[i];n.setAttribute('aria-label',['','Strike','Premium','Signed lots'][i]);td().append(n);}
  const b=document.createElement('button');b.type='button';b.textContent='Remove';b.onclick=()=>{tr.remove();render();};td().append(b);body.append(tr);
 }
 function get(){return Array.from(body.rows,tr=>{const [k,s,p,q]=tr.querySelectorAll('input,select');if([s,p,q].some(i=>i.value.trim()===''))throw Error('Fill every leg field');return {kind:k.value,strike:Number(s.value),premium:Number(p.value),qty:Number(q.value)};});}
 function render(){try{
  const legs=get(),lot=Number($('multiLot').value),spot=Number($('multiSpot').value);if(!$('multiSpot').value.trim())throw Error('Enter expiry spot');
  const a=analyze(legs,lot,spot);$('multiStatus').textContent='Expiry scenario only · same underlying and expiry · excluding fees and margin';
  const items={'Scenario P/L (₹)':fmt(a.pnl),'Net premium cash flow (₹)':fmt(a.premiumCashflow),'Maximum P/L (₹)':fmt(a.max),'Minimum P/L (₹)':fmt(a.min),'Breakeven(s)':a.roots.map(fmt).join(', ')||'None','Zero-P/L ranges':a.flat.map(([l,h])=>fmt(l)+' to '+(h===Infinity?'∞':fmt(h))).join('; ')||'None'};
  $('multiMetrics').replaceChildren(...Object.entries(items).map(([k,v])=>{const d=document.createElement('div'),b=document.createElement('b');d.textContent=k;b.textContent=v;d.append(b);return d;}));
  const strikes=a.knots.slice(1),low=Math.max(0,Math.min(spot,...strikes,...a.roots)*.95),high=Math.max(1,spot,...strikes,...a.roots)*1.05;
  const xs=[low,high,spot,...a.knots,...a.roots].filter(x=>x>=low&&x<=high).sort((a,b)=>a-b),ys=xs.map(a.evaluate),mn=Math.min(0,...ys),mx=Math.max(0,...ys),range=mx-mn||1;
  const X=x=>65+660*(x-low)/(high-low),Y=y=>220-190*(y-mn)/range;
  $('multiPlot').innerHTML='<line x1="65" x2="725" y1="'+Y(0)+'" y2="'+Y(0)+'" stroke="#94a3b8" stroke-dasharray="4 4"/><polyline fill="none" stroke="#60a5fa" stroke-width="3" points="'+xs.map((x,i)=>X(x)+','+Y(ys[i])).join(' ')+'"/><circle cx="'+X(spot)+'" cy="'+Y(a.pnl)+'" r="5" fill="#fbbf24"/><text x="65" y="245" fill="currentColor">'+low.toFixed(0)+'</text><text x="665" y="245" fill="currentColor">'+high.toFixed(0)+'</text><text x="4" y="30" fill="currentColor" font-size="11">'+mx.toFixed(0)+'</text><text x="4" y="220" fill="currentColor" font-size="11">'+mn.toFixed(0)+'</text>';
 }catch(e){$('multiStatus').textContent=e.message;$('multiMetrics').replaceChildren();$('multiPlot').replaceChildren();}}
 const select=$('multiPreset');for(const k of Object.keys(presets))select.add(new Option(k,k));function load(){body.replaceChildren();presets[select.value].forEach(row);render();}
 $('multiLoad').onclick=load;$('multiAdd').onclick=()=>{row();render();};$('multiCalculate').onclick=render;load();
}
