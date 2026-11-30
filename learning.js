/* Context-aware learning hints and editable, locally-created examples. */
(function(root){
'use strict';
const lessons={
 divider:{title:'抵抗分圧',intro:'2つの抵抗を直列に接続すると、その接点の電圧は抵抗の比で決まります。GNDを0 Vとして考えます。',question:'抵抗が両方1 kΩ、電源が5 Vのとき、接点の電圧は？',answers:['0 V','2.5 V','5 V'],correct:1,explanation:'Vout = Vin × R2 / (R1 + R2) = 5 × 1 / (1 + 1) = 2.5 V。負荷の影響はない場合です。'},
 sine:{title:'正弦波とRCフィルター',intro:'正弦波電源とRC回路を使います。Simulationで過渡解析、解析時間0.005秒、時間刻み0.00001秒を選び、ngspiceで実行してください。',question:'周波数が高くなると、RCローパスの出力振幅はどうなる？',answers:['小さくなる','大きくなる','必ず変わらない'],correct:0,explanation:'コンデンサーのインピーダンスが小さくなり、出力電圧が減衰します。'},
 transistor:{title:'トランジスタースイッチ',intro:'NPNトランジスターのベースに電流を流すと、コレクターからエミッターに電流が流れます。抵抗で電流を制限します。',question:'NPNトランジスターの制御端子は？',answers:['ベース','コレクター','エミッター'],correct:0,explanation:'ベースに電流が流れると、コレクター側の電流を制御できます。'},
 rc:{title:'RC充電',intro:'抵抗を通してコンデンサーが充電されると、電圧は徐々に変化します。時定数τ = R × Cが目安です。',question:'1 kΩと1 µFの時定数は？',answers:['1 µs','1 ms','1 s'],correct:1,explanation:'τ = 1000 Ω × 0.000001 F = 0.001 秒 = 1 ms。電源を加えて1時定数後、理想的には最終値の約63%です。'}
};
function example(kind,id){
 if(!Object.hasOwn(lessons,kind))throw Error('レッスンが見つかりません。');
 const comp=(suffix,type,reference,x,y,rotation,properties)=>({id:id+'-'+suffix,type,reference,position:{x,y},rotation,properties});
 if(kind==='transistor'){
  const components=[comp('v','V','V1',-100,0,0,{value:5}),comp('rb','R','R1',0,0,0,{value:10000}),comp('rc','R','R2',200,-40,0,{value:1000}),comp('q','NPN','Q1',100,0,0,{}),comp('g','GND','GND1',-100,80,0,{})];
  const wire=(n,points)=>({id:id+'-w'+n,points});
  const wires=[wire(1,[{x:-100,y:-40},{x:-60,y:-40},{x:-60,y:0},{x:-40,y:0}]),wire(2,[{x:40,y:0},{x:60,y:0}]),wire(3,[{x:120,y:-40},{x:160,y:-40}]),wire(4,[{x:240,y:-40},{x:240,y:-80},{x:-100,y:-80},{x:-100,y:-40}]),wire(5,[{x:120,y:40},{x:-100,y:40}])];
  return {schema:'circuit-studio',version:1,id,name:'学習: '+lessons[kind].title,createdAt:Date.now(),updatedAt:Date.now(),components,wires};
 }
 const components=[comp('v',kind==='sine'?'VS':'V','V1',-100,0,0,kind==='sine'?{value:0,amplitude:1,frequency:1000}:{value:5}),comp('r1','R','R1',20,-40,0,{value:1000}),comp('x',kind==='rc'||kind==='sine'?'C':'R',kind==='rc'||kind==='sine'?'C1':'R2',100,0,90,{value:kind==='rc'||kind==='sine'?1e-6:1000}),comp('g','GND','GND1',-100,80,0,{})];
 const wires=[{id:id+'-w1',points:[{x:-100,y:-40},{x:-20,y:-40}]},{id:id+'-w2',points:[{x:60,y:-40},{x:100,y:-40}]},{id:id+'-w3',points:[{x:100,y:40},{x:-100,y:40}]}];
 return {schema:'circuit-studio',version:1,id,name:'学習: '+lessons[kind].title,createdAt:Date.now(),updatedAt:Date.now(),components,wires};
}
function explain(doc,groups,simulation){
 const lines=[];if(!doc.components.length)return ['部品を配置すると、回路の状況に合わせた解説がここに表示されます。'];
 lines.push('この回路には部品が'+doc.components.length+'個、2つ以上のピンを含むネットが'+groups.filter(g=>g.length>1).length+'個あります。');
 const singles=groups.filter(g=>g.length===1);if(singles.length)lines.push('未接続のピンが'+singles.length+'個あります。配線やGNDの接続を確認してください。');
 if(!doc.components.some(c=>c.type==='GND'))lines.push('GNDは電圧を測る基準です。解析するにはGNDを配置してください。');
 if(doc.components.some(c=>c.type==='LED'))lines.push('LEDには極性があり、通常は電流制限抵抗が必要です。現在の線形シミュレーターはLEDを解析できません。');
 if(doc.components.some(c=>c.type==='D'||c.type==='NPN'))lines.push('ダイオードやトランジスターは非線形です。ngspiceで仮モデルを使って解析できます。');
 const resistors=doc.components.filter(c=>c.type==='R'),capacitors=doc.components.filter(c=>c.type==='C');
 if(resistors.length&&capacitors.length)lines.push('抵抗とコンデンサーを含みます。RC直列回路ではτ = R × Cが電圧変化の目安です（回路の接続によって実際の時定数は異なります）。');
 if(simulation){try{const row=simulation.calculate({components:doc.components,groups},'dc')[0];lines.push('直流動作点を計算できました。GNDを基準にした各ノード電圧と部品電流はSimulationで確認できます。');for(const c of resistors){const current=row.currents[c.id];if(Number.isFinite(current))lines.push(c.reference+'：抵抗 '+c.properties.value+' Ω、1→2の電流 '+current.toPrecision(4)+' A。両端電圧は V = I × R です。')}}catch(e){lines.push('直流動作点は未計算です：'+e.message)}}
 return lines;
}
const api={lessons,example,explain};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CircuitLearning=api;
})(typeof globalThis!=='undefined'?globalThis:this);
