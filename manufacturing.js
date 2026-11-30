/* Experimental RS-274X / Excellon export. Not validated for fabrication. */
(function(root){
'use strict';
function generate(board,width,height,pcb){
 const issues=pcb.check(board,width,height);if(issues.length)throw Error('出力前に検出された問題を修正してください: '+issues.join(' / '));
 const coord=(p)=>{const n=v=>{if(!Number.isFinite(v)||v<0||v>=10000)throw Error('座標が範囲外です。');return String(Math.round(v*1e6)).padStart(10,'0')};return `X${n(p.x)}Y${n(height-p.y)}`};
 const header=(defs)=>`G04 Circuit Studio experimental output - NOT FOR FABRICATION*\n%FSLAX46Y46*%\n%MOMM*%\n%LPD*%\n${defs}\nG01*\n`;
 const flash=()=>board.pads.map(p=>coord(p)+'D03*').join('\n')+'\n';
 const padDef=`%ADD10C,${pcb.PAD.toFixed(3)}*%`,traceDef=`%ADD11C,${pcb.TRACE.toFixed(3)}*%`,maskDef=`%ADD10C,${(pcb.PAD+0.2).toFixed(3)}*%`;
 const top=header(padDef+'\n'+traceDef)+'D10*\n'+flash()+'D11*\n'+board.tracks.map(t=>coord(t.a)+'D02*\n'+coord(t.b)+'D01*').join('\n')+'\nM02*\n';
 const bottom=header(padDef)+'D10*\n'+flash()+'M02*\n';
 const mask=header(maskDef)+'D10*\n'+flash()+'M02*\n';
 const poly=[{x:0,y:0},{x:width,y:0},{x:width,y:height},{x:0,y:height},{x:0,y:0}];
 const outline=header('%ADD10C,0.100*%')+'D10*\n'+poly.map((p,i)=>coord(p)+(i?'D01*':'D02*')).join('\n')+'\nM02*\n';
 const holes=board.pads.map(p=>`X${p.x.toFixed(4)}Y${(height-p.y).toFixed(4)}`).join('\n');
 const drill=`M48\n; Circuit Studio experimental output - NOT FOR FABRICATION\nMETRIC,TZ\nT01C${pcb.DRILL.toFixed(3)}\n%\nG90\nT01\n${holes}\nM30\n`;
 const note='EXPERIMENTAL OUTPUT - DO NOT SEND TO FABRICATION\nGeneric 10.16 mm two-pin footprints, 2.6 mm pads, 0.8 mm holes, 0.8 mm tracks. Voltage sources are represented as generic two-pin external power connectors. No silkscreen, plating specification, board thickness, drill tolerances, netlist or manufacturer-specific checks. Generated geometry and file format have not been validated by an independent Gerber viewer or manufacturer. DRC is incomplete and is not a guarantee of correctness. Replace all generic footprints with independently verified parts and fully review design and output before fabrication.\n';
 return {'F_Cu.gbr':top,'B_Cu.gbr':bottom,'F_Mask.gbr':mask,'B_Mask.gbr':mask,'Edge_Cuts.gbr':outline,'PTH.drl':drill,'READ_ME_NOT_FOR_FABRICATION.txt':note};
}
const api={generate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CircuitManufacturing=api;
})(typeof globalThis!=='undefined'?globalThis:this);
