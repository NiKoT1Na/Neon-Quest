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
