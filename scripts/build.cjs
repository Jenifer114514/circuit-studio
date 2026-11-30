// Assemble static files with only the runtime dependencies required by the UI.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dest=path.join(root,'dist');fs.rmSync(dest,{recursive:true,force:true});fs.mkdirSync(dest,{recursive:true});
const files=['index.html','simulation.js','learning.js','spice.js','spice-worker.js','pcb.js','manufacturing.js','viewer3d.js',
 'node_modules/@o.z/ngspice-wasm/ngspice.js','node_modules/@o.z/ngspice-wasm/LICENSE','node_modules/@o.z/ngspice-wasm/COPYING','node_modules/@o.z/ngspice-wasm/README.md',
 'node_modules/three/build/three.module.js','node_modules/three/build/three.core.js','node_modules/three/LICENSE',
 'node_modules/jszip/dist/jszip.min.js','node_modules/jszip/LICENSE.markdown'];
for(const file of files){const target=path.join(dest,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,file),target)}
fs.writeFileSync(path.join(dest,'THIRD_PARTY_NOTICES.txt'),'Circuit Studio dependencies\n\nngspice WASM: node_modules/@o.z/ngspice-wasm/LICENSE, COPYING, README.md\nThree.js: node_modules/three/LICENSE\nJSZip: node_modules/jszip/LICENSE.markdown\nReview dependency licences and source availability requirements before public distribution.\n');
console.log(`Built ${files.length} files in dist/`);
