/* PCB prototype: two-pin generic through-hole footprints, one copper layer. mm. */
(function(root){
'use strict';
const pins={R:['1','2'],C:['1','2'],L:['1','2'],LED:['A','K'],D:['A','K'],NPN:['C','B','E'],V:['+','−'],VS:['+','−']};
const key=(id,pin)=>JSON.stringify([id,pin]);
const PAD=2.6,DRILL=0.8,TRACE=0.8,CLEARANCE=0.25,EDGE=0.25;
function build(components,groups,pcb){
 const groundGroups=new Set();groups.forEach((group,i)=>{if(group.some(p=>components.some(c=>c.id===p.id&&c.type==='GND')))groundGroups.add(i)});
 const net=new Map(),pinCount=new Map();groups.forEach((group,i)=>group.forEach(p=>{const n=groundGroups.has(i)?'ground':'n'+i;net.set(key(p.id,p.n),n);pinCount.set(n,(pinCount.get(n)||0)+1)}));
 const footprints=components.filter(c=>Object.hasOwn(pins,c.type)).map((c,i)=>{
  const pos=pcb?.positions&&Object.hasOwn(pcb.positions,c.id)?pcb.positions[c.id]:null,valid=pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)&&[0,90,180,270].includes(pos.rotation);
  const x=valid?pos.x:15+(i%3)*20,y=valid?pos.y:15+Math.floor(i/3)*18,rotation=valid?pos.rotation:0;
  const theta=rotation*Math.PI/180;
  return {id:c.id,reference:c.reference,type:c.type,x,y,rotation,pads:pins[c.type].map((pin,j)=>{const d=c.type==='NPN'?(j-1)*5.08:j===0?-5.08:5.08;return {id:c.id,pin,x:x+d*Math.cos(theta),y:y+d*Math.sin(theta),net:net.get(key(c.id,pin))}})};
 });
 const pads=footprints.flatMap(f=>f.pads),byKey=new Map(pads.map(p=>[key(p.id,p.pin),p]));
 const tracks=(Array.isArray(pcb?.tracks)?pcb.tracks:[]).map(t=>({a:byKey.get(key(t?.a?.id,t?.a?.pin)),b:byKey.get(key(t?.b?.id,t?.b?.pin)),raw:t}));
 return {footprints,pads,tracks,pinCount,unplaced:components.filter(c=>!Object.hasOwn(pins,c.type)&&c.type!=='GND').map(c=>c.reference)};
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function pointSeg(p,a,b){const x=b.x-a.x,y=b.y-a.y,d=x*x+y*y;if(!d)return dist(p,a);const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/d));return Math.hypot(p.x-(a.x+t*x),p.y-(a.y+t*y))}
function segmentDist(a,b,c,d){
 const cross=(u,v,w)=>(v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x);
 const ab1=cross(a,b,c),ab2=cross(a,b,d),cd1=cross(c,d,a),cd2=cross(c,d,b);
 if(((ab1>0&&ab2<0)||(ab1<0&&ab2>0))&&((cd1>0&&cd2<0)||(cd1<0&&cd2>0)))return 0;
 return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b));
}
function check(board,width,height){
 const issues=[];if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return ['基板寸法が不正です。'];
 if(!board.pads.length)issues.push('配置されたパッドがありません。');if(board.pads.length>400||board.tracks.length>1000)return ['基板が大きすぎます（最大400パッド、1000配線）。'];
 if(board.unplaced.length)issues.push('未対応フットプリント: '+board.unplaced.join(', '));
 for(const p of board.pads){if(!p.net||(board.pinCount.get(p.net)||0)<2)issues.push(`${p.id}.${p.pin}: 回路図のピンが未接続です。`);if(p.x<PAD/2+EDGE||p.y<PAD/2+EDGE||p.x>width-PAD/2-EDGE||p.y>height-PAD/2-EDGE)issues.push(`${p.id}.${p.pin}: パッドが基板外または端に近すぎます。`)}
 const valid=[];for(const t of board.tracks)if(!t.a||!t.b||!t.a.net||t.a.net!==t.b.net||dist(t.a,t.b)<1e-9)issues.push('配線の接続先が存在しないか、回路図のネットと一致しません。');else valid.push(t);
 const parent=new Map(board.pads.map(p=>[key(p.id,p.pin),key(p.id,p.pin)]));const find=k=>{while(parent.get(k)!==k)k=parent.get(k);return k};
 for(const t of valid){let a=find(key(t.a.id,t.a.pin)),b=find(key(t.b.id,t.b.pin));parent.set(a,b)}
 const nets=new Map();for(const p of board.pads)if(p.net)(nets.get(p.net)||nets.set(p.net,[]).get(p.net)).push(p);
 for(const ps of nets.values())if(ps.length>1&&new Set(ps.map(p=>find(key(p.id,p.pin)))).size>1)issues.push('未配線のネット: '+ps.map(p=>p.id+'.'+p.pin).join(', '));
 const different=(a,b)=>a.net!==b.net;
 for(let i=0;i<board.pads.length;i++)for(let j=i+1;j<board.pads.length;j++){const a=board.pads[i],b=board.pads[j];if(dist(a,b)<DRILL+CLEARANCE-1e-8)issues.push('ドリル穴間隔不足: '+a.id+'.'+a.pin+' / '+b.id+'.'+b.pin);if(different(a,b)&&dist(a,b)<PAD+CLEARANCE-1e-8)issues.push('異なるネットのパッド間隔不足: '+a.id+'.'+a.pin+' / '+b.id+'.'+b.pin)}
 for(const t of valid)for(const p of board.pads)if(different(t.a,p)&&pointSeg(p,t.a,t.b)<(PAD+TRACE)/2+CLEARANCE-1e-8)issues.push('配線と異なるネットのパッドが接近: '+p.id+'.'+p.pin);
 for(let i=0;i<valid.length;i++)for(let j=i+1;j<valid.length;j++)if(different(valid[i].a,valid[j].a)&&segmentDist(valid[i].a,valid[i].b,valid[j].a,valid[j].b)<TRACE+CLEARANCE-1e-8)issues.push('異なるネットの配線が交差または接近しています。');
 return [...new Set(issues)];
}
const api={build,check,key,PAD,DRILL,TRACE,CLEARANCE,EDGE};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CircuitPCB=api;
})(typeof globalThis!=='undefined'?globalThis:this);
