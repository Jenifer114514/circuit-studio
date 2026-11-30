import * as THREE from './node_modules/three/build/three.module.js';
// Approximate visualisation, not a manufacturing or component-clearance model.
export function showBoard(host,board,width,height){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x15241f);
 const camera=new THREE.PerspectiveCamera(40,1,0.1,1000);const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));host.replaceChildren(renderer.domElement);
 const geometry=[],materials=[];const mat=(color)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.7});materials.push(m);return m};
 const pcbMat=mat(0x20654e),padMat=mat(0xeac271),bodyMat=mat(0xd5d0b6),trackMat=mat(0xb8853b);
 const box=(x,y,z,a,b,c,material,angle=0)=>{const g=new THREE.BoxGeometry(a,b,c);geometry.push(g);const mesh=new THREE.Mesh(g,material);mesh.position.set(x,y,z);mesh.rotation.y=angle;scene.add(mesh)};
 const px=x=>x-width/2,pz=y=>y-height/2;
 box(0,-.8,0,width,1.6,height,pcbMat);
 for(const f of board.footprints){box(px(f.x),1.5,pz(f.y),6,3,4,bodyMat,-f.rotation*Math.PI/180);for(const p of f.pads){const g=new THREE.CylinderGeometry(1.3,1.3,.25,16);geometry.push(g);const m=new THREE.Mesh(g,padMat);m.position.set(px(p.x),.15,pz(p.y));scene.add(m)}}
 for(const t of board.tracks)if(t.a&&t.b){const dx=t.b.x-t.a.x,dz=t.b.y-t.a.y,len=Math.hypot(dx,dz);if(len>0)box(px((t.a.x+t.b.x)/2),.12,pz((t.a.y+t.b.y)/2),len,.16,.8,trackMat,-Math.atan2(dz,dx))}
 scene.add(new THREE.HemisphereLight(0xffffff,0x506c60,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(20,100,40);scene.add(light);
 let azimuth=.8,elevation=.75,distance=Math.max(width,height)*1.8,drag=null;
 function draw(){const w=host.clientWidth||640,h=host.clientHeight||380;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.set(distance*Math.cos(elevation)*Math.sin(azimuth),distance*Math.sin(elevation),distance*Math.cos(elevation)*Math.cos(azimuth));camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.render(scene,camera)}
 const down=e=>{drag={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)},move=e=>{if(!drag)return;azimuth-=(e.clientX-drag.x)*.01;elevation=Math.max(.15,Math.min(1.5,elevation+(e.clientY-drag.y)*.01));drag={x:e.clientX,y:e.clientY};draw()},up=()=>{drag=null},wheel=e=>{e.preventDefault();distance=Math.max(10,Math.min(500,distance*Math.exp(e.deltaY*.001)));draw()};
 const canvas=renderer.domElement;canvas.style.cssText='width:100%;height:100%;touch-action:none';canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});const observer=new ResizeObserver(draw);observer.observe(host);draw();
 return ()=>{observer.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('wheel',wheel);geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();host.replaceChildren()};
}
