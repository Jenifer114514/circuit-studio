// Repeatable smoke benchmarks, not a guarantee for all devices or circuit sizes.
const {chromium}=require('playwright-core');const bin=require('@sparticuz/chromium');const fs=require('fs'),zlib=require('zlib'),cp=require('child_process'),path=require('path'),os=require('os');
(async()=>{
 let dir;if(process.platform==='linux'){dir=fs.mkdtempSync(path.join(os.tmpdir(),'cs-perf-'));const tar=zlib.brotliDecompressSync(fs.readFileSync(path.join(path.dirname(require.resolve('@sparticuz/chromium')),'../../bin/al2023.tar.br')));cp.execFileSync('tar',['xf','-','-C',dir],{input:tar});process.env.LD_LIBRARY_PATH=path.join(dir,'lib')+(process.env.LD_LIBRARY_PATH?':'+process.env.LD_LIBRARY_PATH:'')}
 let browser;try{browser=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args,headless:true});const page=await browser.newPage();await page.goto('http://127.0.0.1:8000/');await page.waitForSelector('#lib button');
 const result=await page.evaluate(()=>{
  const times=fn=>{fn();return Array.from({length:5},()=>{const start=performance.now();fn();return performance.now()-start}).sort((a,b)=>a-b)[2]};
  const cs=Array.from({length:100},(_,i)=>({id:'r'+i,type:'R',reference:'R'+i,position:{x:i*120,y:0},rotation:0,properties:{value:1000}}));
  const wires=Array.from({length:99},(_,i)=>({id:'w'+i,points:[{x:i*120+40,y:0},{x:(i+1)*120-40,y:0}]}));
  doc={schema:'circuit-studio',version:1,id:'perf',name:'perf',components:cs,wires};sel=null;mode='select';
  const netMs=times(()=>nets(doc)),renderMs=times(()=>render());const groups=nets(doc).groups,board=CircuitPCB.build(doc.components,groups,{});const pcbMs=times(()=>CircuitPCB.check(board,200,200));
  const c=[{id:'v',type:'V',properties:{value:5}},{id:'g',type:'GND',properties:{}},...Array.from({length:40},(_,i)=>({id:'r'+i,type:'R',properties:{value:1000}}))];const p=(id,n)=>({id,n});const g=[[p('v','+'),p('r0','1')],...Array.from({length:39},(_,i)=>[p('r'+i,'2'),p('r'+(i+1),'1')]),[p('r39','2'),p('v','−'),p('g','0')]];
  const dcMs=times(()=>CircuitSimulation.calculate({components:c,groups:g},'dc'));const rc=[{id:'v',type:'V',properties:{value:5}},{id:'r',type:'R',properties:{value:1000}},{id:'c',type:'C',properties:{value:1e-6}},{id:'g',type:'GND',properties:{}}],rg=[[p('v','+'),p('r','1')],[p('r','2'),p('c','1')],[p('v','−'),p('c','2'),p('g','0')]];const transientMs=times(()=>CircuitSimulation.calculate({components:rc,groups:rg},'transient',{step:0.000001,duration:0.001}));
  return {parts:cs.length,wires:wires.length,pads:board.pads.length,dcResistors:40,medianMs:{nets:netMs,render:renderMs,pcbCheck:pcbMs,dcSolve:dcMs,transient1000:transientMs}};
 });console.log(JSON.stringify(result,null,2));if(Object.values(result.medianMs).some(v=>!Number.isFinite(v)||v>5000))throw Error('Smoke benchmark exceeded 5 seconds');
 }finally{if(browser)await browser.close();if(dir)fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
