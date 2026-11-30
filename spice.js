/* Generate restricted, deterministic ngspice-compatible analysis decks. */
(function(root){
'use strict';
function generate(components,groups,options={}){
 if(!components.length)throw Error('部品を配置してください。');
 const supported=new Set(['R','C','L','V','VS','GND','LED','D','NPN']);const unknown=components.filter(c=>!supported.has(c.type));if(unknown.length)throw Error('未対応の部品が含まれています。');
 const ids=new Set();for(const c of components){if(!c.id||ids.has(c.id))throw Error('部品IDが不正です。');ids.add(c.id)}
 const nodes=new Map();groups.forEach((group,i)=>group.forEach(p=>nodes.set(p.id+':'+p.n,i)));
 const grounds=components.filter(c=>c.type==='GND');if(!grounds.length)throw Error('GNDを配置してください。');const g=new Set(grounds.map(c=>nodes.get(c.id+':0')));if(g.has(undefined))throw Error('GNDの接続情報が不正です。');
 let n=1;const nodeNames=groups.map((_,i)=>g.has(i)?'0':String(n++));
 const source=options.mode==='ac'?(options.sourceId||components.find(c=>c.type==='V'||c.type==='VS')?.id):null;if(options.mode==='ac'&&!components.some(c=>(c.type==='V'||c.type==='VS')&&c.id===source))throw Error('AC解析に使用する電源を選択してください。');
 const counters={R:0,C:0,L:0,V:0,D:0,NPN:0},mapping=[],lines=['Circuit Studio analysis','* Educational export. Verify component models before using for design.'];let hasLed=false,hasDiode=false,hasNpn=false;
 for(const c of components){if(c.type==='GND')continue;const pins=c.type==='V'||c.type==='VS'?['+','−']:c.type==='LED'||c.type==='D'?['A','K']:c.type==='NPN'?['C','B','E']:['1','2'];const pn=pins.map(p=>nodes.get(c.id+':'+p));if(pn.some(i=>i===undefined))throw Error('部品の接続情報が不正です。');const prefix=c.type==='LED'||c.type==='D'?'D':c.type==='NPN'?'Q':c.type==='VS'?'V':c.type;const counter=c.type==='LED'?'D':c.type==='VS'?'V':c.type;const name=prefix+(++counters[counter]);mapping.push({name,reference:String(c.reference||'')});
  if(c.type==='D'){hasDiode=true;lines.push(`${name} ${nodeNames[pn[0]]} ${nodeNames[pn[1]]} D_GENERIC`)}
  else if(c.type==='NPN'){hasNpn=true;lines.push(`${name} ${nodeNames[pn[0]]} ${nodeNames[pn[1]]} ${nodeNames[pn[2]]} NPN_GENERIC`)}
  else if(c.type==='LED'){hasLed=true;lines.push(`${name} ${nodeNames[pn[0]]} ${nodeNames[pn[1]]} LED_GENERIC`)}
  else{const v=c.properties?.value,isSource=c.type==='V'||c.type==='VS';if(!Number.isFinite(v)||(!isSource&&v<=0))throw Error('部品値が不正です。');let waveform='';if(c.type==='VS'){const a=c.properties?.amplitude,f=c.properties?.frequency;if(!Number.isFinite(a)||a<=0||!Number.isFinite(f)||f<=0)throw Error('正弦波の振幅・周波数は正の有限数にしてください。');if(options.mode==='transient')waveform=` SIN(${v} ${a} ${f})`;}lines.push(`${name} ${nodeNames[pn[0]]} ${nodeNames[pn[1]]} ${isSource?'DC ':''}${v}${isSource&&options.mode==='ac'&&c.id===source?' AC 1':''}${waveform}`)}
 }
 if(hasLed)lines.push('* Generic diode approximation, not a real LED model; colour and ratings are not modelled.','.model LED_GENERIC D(IS=1e-20 N=2)');
 if(hasDiode)lines.push('* Generic diode model, not a manufacturer model.','.model D_GENERIC D(IS=1e-14 N=1)');
 if(hasNpn)lines.push('* Generic NPN model, not a manufacturer model.','.model NPN_GENERIC NPN(IS=1e-14 BF=100 VAF=100)');
 if(options.mode==='transient'){const step=Number(options.step),duration=Number(options.duration);if(!Number.isFinite(step)||step<=0||!Number.isFinite(duration)||duration<=0||Math.ceil(duration/step)>2000)throw Error('時間・刻みは正の有限数で、ステップ数は2000以下にしてください。');const nodes=[...new Set(nodeNames.filter(x=>x!=='0'))];if(!nodes.length||nodes.length>80)throw Error('過渡解析のノード数は1〜80にしてください。');lines.push(`.tran ${step} ${duration} 0 ${step} uic`,'.print tran '+nodes.map(n=>`v(${n})`).join(' '));}else if(options.mode==='ac'){const start=Number(options.start),stop=Number(options.stop),points=Number(options.points);if(!Number.isFinite(start)||!Number.isFinite(stop)||start<=0||stop<=start||!Number.isInteger(points)||points<1||points>100||Math.ceil(Math.log10(stop/start)*points)>1000)throw Error('周波数範囲・刻みが不正です（開始 < 終了、最大1000点）。');const nodes=[...new Set(nodeNames.filter(x=>x!=='0'))];if(!nodes.length||nodes.length>80)throw Error('AC解析のノード数は1〜80にしてください。');lines.push(`.ac dec ${points} ${start} ${stop}`,'.print ac '+nodes.flatMap(n=>[`vm(${n})`,`vp(${n})`]).join(' '));}else if(options.mode&&options.mode!=='dc')throw Error('解析方法が不正です。');else lines.push('.op');lines.push('.end');return {netlist:lines.join('\n')+'\n',mapping,nodeMapping:groups.map((group,i)=>({node:nodeNames[i],pins:group.map(p=>String(p.ref||components.find(c=>c.id===p.id)?.reference||p.id)+'.'+p.n)})).filter(g=>g.node!=='0')};
}
// ngspice prints separate paginated tables for different output vectors.
function parseAc(text){
 const series=new Map();let columns=null;
 for(const line of text.split(/\r?\n/)){
  const fields=line.trim().split(/\s+/);
  if(fields[0]==='Index'&&fields[1]==='frequency'){columns=fields.slice(2);continue}
  if(!columns||!/^\d+$/.test(fields[0])||fields.length<columns.length+2)continue;
  const frequency=Number(fields[1]);if(!Number.isFinite(frequency)||frequency<=0)continue;
  columns.forEach((name,i)=>{const match=/^v([mp])\((\d+)\)$/i.exec(name),value=Number(fields[i+2]);if(!match||!Number.isFinite(value))return;const node=match[2],key=match[1].toLowerCase();if(!series.has(node))series.set(node,new Map());const rows=series.get(node);if(!rows.has(frequency))rows.set(frequency,{frequency});rows.get(frequency)[key]=value});
 }
 return [...series].map(([node,rows])=>({node,rows:[...rows.values()].filter(r=>Number.isFinite(r.m)&&Number.isFinite(r.p)).sort((a,b)=>a.frequency-b.frequency)})).filter(s=>s.rows.length>1);
}
function parseTransient(text){
 const series=new Map();let columns=null;
 for(const line of text.split(/\r?\n/)){
  const fields=line.trim().split(/\s+/);if(fields[0]==='Index'&&fields[1]==='time'){columns=fields.slice(2);continue}
  if(!columns||!/^\d+$/.test(fields[0])||fields.length<columns.length+2)continue;const time=Number(fields[1]);if(!Number.isFinite(time)||time<0)continue;
  columns.forEach((name,i)=>{const match=/^v\((\d+)\)$/i.exec(name),value=Number(fields[i+2]);if(!match||!Number.isFinite(value))return;const node=match[1];if(!series.has(node))series.set(node,new Map());series.get(node).set(time,{time,value})});
 }
 return [...series].map(([node,rows])=>({node,rows:[...rows.values()].sort((a,b)=>a.time-b.time)})).filter(s=>s.rows.length>1);
}
const api={generate,parseAc,parseTransient};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CircuitSpice=api;
})(typeof globalThis!=='undefined'?globalThis:this);
