/* Linear circuit solver: modified nodal analysis, backward Euler transient. */
(function(root){
'use strict';
function solveMatrix(a,b){
 const n=b.length;
 for(let k=0;k<n;k++){
  let pivot=k;for(let i=k+1;i<n;i++)if(Math.abs(a[i][k])>Math.abs(a[pivot][k]))pivot=i;
  if(Math.abs(a[pivot][k])<1e-14)throw Error('回路を解けません。未接続、浮遊ノード、電源の短絡や矛盾を確認してください。');
  [a[k],a[pivot]]=[a[pivot],a[k]];[b[k],b[pivot]]=[b[pivot],b[k]];
  for(let i=k+1;i<n;i++){const f=a[i][k]/a[k][k];for(let j=k;j<n;j++)a[i][j]-=f*a[k][j];b[i]-=f*b[k]}
 }
 const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let v=b[i];for(let j=i+1;j<n;j++)v-=a[i][j]*x[j];x[i]=v/a[i][i];if(!Number.isFinite(x[i]))throw Error('数値計算に失敗しました。部品値を確認してください。')}return x;
}
function prepare(components, groups){
 if(!components.length)throw Error('部品を配置してください。');
 const unsupported=components.filter(c=>!['R','C','L','V','GND'].includes(c.type));
 if(unsupported.length)throw Error('未対応の部品があります: '+unsupported.map(c=>c.reference).join(', ')+'。LEDなどの非線形素子は解析できません。');
 const grounds=components.filter(c=>c.type==='GND');if(!grounds.length)throw Error('基準電位としてGNDを配置してください。');
 const nodeOf=new Map();groups.forEach((ps,i)=>ps.forEach(p=>nodeOf.set(p.id+':'+p.n,i)));
 const groundNodes=new Set(grounds.map(c=>nodeOf.get(c.id+':0')));if(groundNodes.has(undefined))throw Error('GNDの接続情報が不正です。');
 const remap=new Map();let count=0;groups.forEach((g,i)=>{if(!groundNodes.has(i))remap.set(i,count++)});
 const parts=components.filter(c=>c.type!=='GND').map(c=>{
  const names=c.type==='V'?['+','−']:['1','2'];const nodes=names.map(n=>nodeOf.get(c.id+':'+n));
  if(nodes.some(n=>n===undefined))throw Error(c.reference+' の接続情報が不正です。');
  const value=c.properties.value;if(!Number.isFinite(value)||(c.type!=='V'&&value<=0))throw Error(c.reference+' の値は正の有限数にしてください。');
  return {...c, nodes:nodes.map(n=>groundNodes.has(n)?-1:remap.get(n))};
 });
 if(!parts.length)throw Error('解析する部品がありません。');
 return {parts,count,groups,groundNodes,remap};
}
function calculate(model,mode='dc',options={}){
 if(mode!=='dc'&&mode!=='transient')throw Error('解析モードが不正です。');
 const {parts,count,groups,groundNodes,remap}=prepare(model.components,model.groups);
 const dt=Number(options.step),duration=Number(options.duration);
 const ratio=duration/dt,rounded=Math.round(ratio),stepsNeeded=rounded>=1&&Math.abs(ratio-rounded)<=Number.EPSILON*16*Math.max(1,Math.abs(ratio))?rounded:Math.ceil(ratio);
 if(mode==='transient'&&(!Number.isFinite(dt)||dt<=0||!Number.isFinite(duration)||duration<=0||!Number.isFinite(stepsNeeded)||stepsNeeded<1||stepsNeeded>2000))throw Error('時間・刻みは正の有限数で、ステップ数は2000以下にしてください。');
 const branches=parts.filter(c=>c.type==='V'||c.type==='L');const size=count+branches.length;
 if(size>80)throw Error('回路が大きすぎます（最大80未知数）。');
 let history={};const rows=[];const steps=mode==='dc'?1:stepsNeeded;
 for(let step=0;step<steps;step++){
  const h=mode==='transient'?step===steps-1?duration-step*dt:dt:0;
  const A=Array.from({length:size},()=>Array(size).fill(0)),b=Array(size).fill(0);
  const add=(i,j,v)=>{if(i>=0&&j>=0)A[i][j]+=v},rhs=(i,v)=>{if(i>=0)b[i]+=v};
  const conduct=(p,n,g)=>{add(p,p,g);add(n,n,g);add(p,n,-g);add(n,p,-g)};
  parts.forEach(c=>{const [p,n]=c.nodes,v=c.properties.value;
   if(c.type==='R')conduct(p,n,1/v);
   if(c.type==='C'&&mode==='transient'){const g=v/h;conduct(p,n,g);const old=history[c.id]||0;rhs(p,g*old);rhs(n,-g*old)}
  });
  branches.forEach((c,j)=>{const [p,n]=c.nodes,k=count+j;add(p,k,1);add(n,k,-1);add(k,p,1);add(k,n,-1);
   if(c.type==='V')rhs(k,c.properties.value);
   else if(mode==='transient'){const r=c.properties.value/h;add(k,k,-r);rhs(k,-r*(history[c.id]||0))}
  });
  const x=solveMatrix(A,b),volt=n=>n<0?0:x[n];
  const voltages=groups.map((_,i)=>groundNodes.has(i)?0:volt(remap.get(i)));
  const currents={};parts.forEach(c=>{const voltage=volt(c.nodes[0])-volt(c.nodes[1]);
   if(c.type==='R')currents[c.id]=voltage/c.properties.value;
   else if(c.type==='C'){currents[c.id]=mode==='dc'?0:c.properties.value/h*(voltage-(history[c.id]||0));history[c.id]=voltage}
   else {currents[c.id]=x[count+branches.indexOf(c)];if(c.type==='L')history[c.id]=currents[c.id]}
  });
  rows.push({time:mode==='dc'?0:step===steps-1?duration:(step+1)*dt,voltages,currents});
 }
 return rows;
}
const api={calculate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CircuitSimulation=api;
})(typeof globalThis!=='undefined'?globalThis:this);
