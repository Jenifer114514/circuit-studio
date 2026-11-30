// Each run gets a fresh ngspice instance and isolated in-memory filesystem.
import createNgspice from './node_modules/@o.z/ngspice-wasm/ngspice.js';
self.onmessage=async ({data})=>{
 const output=[];let truncated=false;const collect=s=>{if(output.length<10000)output.push(String(s));else truncated=true};
 try{
  const m=await createNgspice({noInitialRun:true,print:collect,printErr:collect});
  m.FS.mkdirTree('/proc');m.FS.writeFile('/proc/meminfo','MemTotal:       1048576 kB\nMemFree:         524288 kB\nMemAvailable:    524288 kB\n');
  m.FS.writeFile('/circuit.cir',data.netlist);
  const args=['ngspice','-b','/circuit.cir'];const argv=m.stackAlloc((args.length+1)*4);
  args.forEach((str,i)=>{const len=m.lengthBytesUTF8(str)+1,ptr=m.stackAlloc(len);m.stringToUTF8(str,ptr,len);m.HEAP32[(argv>>2)+i]=ptr});m.HEAP32[(argv>>2)+args.length]=0;
  let status=0;try{status=m._main(args.length,argv)}catch(e){if(e&&e.name==='ExitStatus')status=e.status;else throw e}
  const text=output.join('\n');
  if(truncated)throw Error('解析結果が大きすぎます。ノード数またはステップ数を減らしてください。');
  if(status!==0||/^(?:error|fatal error):/im.test(text)||!(/No\. of Data Rows\s*:\s*[1-9]/.test(text)))throw Error('ngspiceで解析できませんでした。\n'+text);
  self.postMessage({ok:true,text});
 }catch(e){self.postMessage({ok:false,error:String(e?.message||e)+'\n'+output.join('\n')})}
};
