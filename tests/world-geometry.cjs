const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const noop=()=>{};const ctx=new Proxy({createPattern:()=>({setTransform:noop}),createRadialGradient:()=>({addColorStop:noop})},{get(t,k){return k in t?t[k]:noop},set(t,k,v){t[k]=v;return true}});
const canvas=()=>({width:960,height:540,getContext:type=>type==='webgl'?null:ctx});
const box={console,document:{createElement:canvas},Image:class{},DOMMatrix:class{},Math};
vm.createContext(box);vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/src/main/assets/game/world3d.js'),'utf8'),box);
const engine=box.Neon3D;assert.equal(engine.obstacles.length,3);
const overlaps=(x,y)=>engine.obstacles.some(o=>x>o.x-10&&x<o.x+o.w+10&&y>o.y-8&&y<o.y+o.h+8);
assert.ok(overlaps(285,362));for(const [x,y] of [[300,525],[540,370],[890,440],[285,250]])assert.ok(!overlaps(x,y));
const world=engine.create(canvas());assert(world?.software);
world.render({x:300,y:525,actors:[]});
for(const [x,y] of [[300,525],[540,370],[890,440]]){const p=world.project(x,y),q=world.inverse(p.x,p.y);assert.ok(Math.abs(x-q.x)<1e-8&&Math.abs(y-q.y)<1e-8)}
assert.equal(world.isOccluded(300,525),false);
assert.equal(world.isOccluded(300,250),true);
assert.equal(world.isOccluded(540,370),false);
const tri=[[0,0,0],[3,0,3],[0,3,3]],d=1.5,clipped=engine.clipDepth(tri,d);assert.ok(clipped.length>=3&&clipped.every(p=>engine.depthOf(p)>=d-1e-9));
assert.ok(engine.create(canvas(),true)?.software);
console.log('PASS: 3 building footprints, spawn/NPC route free, projection round trip, hidden/visible sprites, depth clipping, software battle renderer.');
// Mobile compatibility avoids even asking the driver for WebGL.
box.navigator={userAgent:'Mozilla/5.0 (Linux; Android 17) Chrome/130 Mobile'};
assert.equal(engine.compatibleDevice(),true);
let webglRequests=0;
const phoneCanvas={width:960,height:540,getContext(type){if(type==='webgl'){webglRequests++;throw Error('Broken mobile driver')}return ctx}};
const phoneWorld=engine.create(phoneCanvas);assert.equal(phoneWorld.mode,'3D COMPAT');assert.equal(webglRequests,0);phoneWorld.render({x:300,y:250,actors:[]});assert.equal(phoneWorld.isOccluded(300,250),true);
delete box.navigator;
// Driver has acquired WebGL and the shader fails to compile. The original
// canvas cannot supply a 2D context; a newly created canvas must be used.
const rejectedGL={createShader:()=>({}),shaderSource:noop,compileShader:noop,getShaderParameter:()=>false,getShaderInfoLog:()=> 'simulated mobile shader error',createProgram:()=>({})};
const lockedCanvas={width:960,height:540,getContext:type=>type==='webgl'?rejectedGL:null};
const recovered=engine.create(lockedCanvas,false,{preferSoftware:false});assert.ok(recovered?.software);assert.notEqual(recovered.canvas,lockedCanvas);recovered.render({x:300,y:525,actors:[]});assert.equal(recovered.isOccluded(300,250),true);
let lost=false;
const mockGL=new Proxy({createShader:()=>({}),createProgram:()=>({}),getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,getUniformLocation:()=>({}),createBuffer:()=>({}),createTexture:()=>({}),isContextLost:()=>lost},{get(t,k){return k in t?t[k]:noop}});
const gpuCanvas={width:960,height:540,getContext:t=>t==='webgl'?mockGL:null};
const gpu=engine.create(gpuCanvas,false,{preferSoftware:false});assert.equal(gpu.mode,'3D GPU');gpu.render({x:300,y:525});lost=true;gpu.render({x:300,y:525});assert.equal(gpu.mode,'3D COMPAT');assert.notEqual(gpu.canvas,gpuCanvas);assert.equal(gpu.isOccluded(300,250),true);
console.log('PASS: Android chooses compatible 3D without WebGL, shader compilation failure and runtime context loss recover to new 3D canvas.');
