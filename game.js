import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb8c9);
scene.fog = new THREE.Fog(0x9bb8c9, 90, 420);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 1000);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xeaf5ff,0x536044,2.0));
const sun = new THREE.DirectionalLight(0xfff0d4,2.6); sun.position.set(-80,130,60); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-160; sun.shadow.camera.right=160; sun.shadow.camera.top=160; sun.shadow.camera.bottom=-160; scene.add(sun);

const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700,700),mat(0x68795a)); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

// Road network: prototype layout, pending replacement with georeferenced Guelma streets.
const roadMat=mat(0x30363b), lineMat=mat(0xe7dfbd), sidewalkMat=mat(0x9b9b8d);
function road(x,z,w,d){
 const r=new THREE.Mesh(new THREE.BoxGeometry(w,.12,d),roadMat);r.position.set(x,.06,z);r.receiveShadow=true;scene.add(r);
 const sw1=new THREE.Mesh(new THREE.BoxGeometry(w+3,.18,2),sidewalkMat);sw1.position.set(x,.1,z-d/2-1);scene.add(sw1);
 const sw2=sw1.clone();sw2.position.z=z+d/2+1;scene.add(sw2);
 if(w>d){for(let p=-w/2+4;p<w/2-2;p+=9){let l=new THREE.Mesh(new THREE.BoxGeometry(4,.02,.16),lineMat);l.position.set(x+p,.13,z);scene.add(l)}}
}
for(let i=-3;i<=3;i++){road(i*55,0,13,420);road(0,i*55,420,13)}
// Buildings and trees in blocks, deterministic placement.
let seed=42; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const buildingMats=[mat(0xd5c6ae),mat(0xc6b69b),mat(0xb7c1c3),mat(0xd9d2c4),mat(0xa9b2a6)];
for(let x=-175;x<=175;x+=18) for(let z=-175;z<=175;z+=18){
 if(Math.abs(x%55)<13 || Math.abs(z%55)<13) continue;
 const h=5+rand()*20, w=7+rand()*7, d=7+rand()*7;
 const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),buildingMats[Math.floor(rand()*buildingMats.length)]);
 b.position.set(x+(rand()-.5)*4,h/2,z+(rand()-.5)*4);b.castShadow=true;b.receiveShadow=true;scene.add(b);
}
const treeMat=mat(0x315b3d), trunkMat=mat(0x59402a);
for(let i=0;i<150;i++){
 const x=(rand()-.5)*380,z=(rand()-.5)*380;
 if(Math.abs(x%55)<10||Math.abs(z%55)<10)continue;
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.25,.4,2.5,7),trunkMat);trunk.position.set(x,1.25,z);scene.add(trunk);
 const crown=new THREE.Mesh(new THREE.SphereGeometry(2.1+rand()*1.2,8,7),treeMat);crown.position.set(x,3.6,z);crown.castShadow=true;scene.add(crown);
}

// Simple detailed placeholder vehicle.
const car=new THREE.Group();scene.add(car);
const body=new THREE.Mesh(new THREE.BoxGeometry(2.2,.65,4.4),mat(0xb51f2b,.35));body.position.y=.85;body.castShadow=true;car.add(body);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.75,.75,2.1),mat(0x263b4a,.25));cabin.position.set(0,1.52,-.15);cabin.castShadow=true;car.add(cabin);
const wheelMat=mat(0x111318,.8);
for(const x of [-1.12,1.12])for(const z of [-1.35,1.35]){
 const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.24,16),wheelMat);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.48,z);wheel.castShadow=true;car.add(wheel);
}
const headMat=new THREE.MeshStandardMaterial({color:0xfff1c2,emissive:0xffd88a,emissiveIntensity:.5});
for(const x of [-.72,.72]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.35,.18,.06),headMat);lamp.position.set(x,.92,-2.23);car.add(lamp)}
car.position.set(0,0,0);

let velocity=0, steering=0; const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function reset(){car.position.set(0,0,0);car.rotation.y=0;velocity=0}
const speedEl=document.querySelector('#speed');
function animate(){
 requestAnimationFrame(animate);
 const forward=keys.w||keys.arrowup, back=keys.s||keys.arrowdown, left=keys.a||keys.arrowleft, right=keys.d||keys.arrowright;
 if(forward)velocity=Math.min(velocity+.012,.85); else if(back)velocity=Math.max(velocity-.025,-.25); else velocity*=.985;
 if(keys[' '])velocity*=.94;
 const target=(left?1:0)-(right?1:0);steering+=(target-steering)*.12;
 car.rotation.y+=steering*velocity*.045;
 car.position.x-=Math.sin(car.rotation.y)*velocity;
 car.position.z-=Math.cos(car.rotation.y)*velocity;
 if(keys.r)reset();
 const behind=new THREE.Vector3(Math.sin(car.rotation.y)*10,6,Math.cos(car.rotation.y)*10);
 const desired=car.position.clone().add(behind);camera.position.lerp(desired,.09);
 camera.lookAt(car.position.x,1.1,car.position.z);
 speedEl.textContent=Math.round(Math.abs(velocity)*180);
 renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
document.querySelector('#loading').remove(); animate();