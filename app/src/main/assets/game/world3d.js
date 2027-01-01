/* Real 3D geometry with depth-tested, camera-facing sprite planes. No external runtime. */
(()=>{'use strict';
const W=960,H=540,S=50,P=.69,Q=Math.sqrt(1-P*P),YAW=.25,C=Math.cos(YAW),T=Math.sin(YAW);
const assets=globalThis.NeonSprites;
// World-space footprints are shared with the overworld collision system.
const BUILDINGS=[
 {x:5.7,z:7.25,w:3.2,d:2.45,h:2.72,roof:1.35},
 {x:20.2,z:7.0,w:3.6,d:2.75,h:3.05,roof:1.5},
 {x:12.8,z:4.5,w:2.75,d:1.6,h:2.15,roof:1.0}
];
const obstacles=BUILDINGS.map(b=>({x:(b.x-b.w/2)*S,y:(b.z-b.d/2)*S,w:b.w*S,h:b.d*S}));
const horizontal=(x,z)=>[x*C-z*T,x*T+z*C];
const depthOf=p=>horizontal(p[0],p[2])[1]*Q+p[1]*P;
const flat=p=>{const [x,z]=horizontal(p[0],p[2]);return[x,z*P-p[1]*Q]};
const frontFacing=n=>n[1]*P+(n[0]*T+n[2]*C)*Q;
function clipDepth(points,d){const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],da=depthOf(a)-d,db=depthOf(b)-d;if(da>0)out.push(a);if((da>0)!==(db>0)){const t=da/(da-db);out.push(a.map((v,j)=>v+(b[j]-v)*t))}}return out}
function inPoly(x,y,v){let inside=false;for(let i=0,j=v.length-1;i<v.length;j=i++){const a=v[i],b=v[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
function createOcclusion(verts){const grid=new Map(),cell=2;for(let i=0;i<verts.length;i+=36){const m=verts[i+11];if(m===1||m===5||m===11)continue;const n=verts.slice(i+3,i+6);if(frontFacing(n)<-.01)continue;const v=[verts.slice(i,i+3),verts.slice(i+12,i+15),verts.slice(i+24,i+27)];if(v.every(p=>p[1]<.13))continue;const f=v.map(flat),minX=Math.min(...f.map(p=>p[0])),maxX=Math.max(...f.map(p=>p[0])),minY=Math.min(...f.map(p=>p[1])),maxY=Math.max(...f.map(p=>p[1])),maxD=Math.max(...v.map(depthOf));const item={v,minX,maxX,minY,maxY,maxD};for(let a=Math.floor(minX/cell);a<=Math.floor(maxX/cell);a++)for(let b=Math.floor(minY/cell);b<=Math.floor(maxY/cell);b++){const k=a+','+b;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(item)}}
 function nearest(x0,y0,x1,y1,d){const out=new Set();for(let a=Math.floor(x0/cell);a<=Math.floor(x1/cell);a++)for(let b=Math.floor(y0/cell);b<=Math.floor(y1/cell);b++)for(const f of grid.get(a+','+b)||[])if(f.maxD>d+.005&&f.minX<=x1&&f.maxX>=x0&&f.minY<=y1&&f.maxY>=y0)out.add(f);return out}
 function isOccluded(x,y,height=1.25){const [a,b0]=horizontal(x/S,y/S),b=b0*P-height,d=b0*Q;for(const f of nearest(a,b,a,b,d))if(inPoly(a,b,clipDepth(f.v,d+.005).map(flat)))return true;return false}
 return{nearest,isOccluded}}

function create(canvas,battle=false,preferSoftware=false){
 const gl=preferSoftware?null:canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});
 const vs=`attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute vec2 uv;attribute float m;uniform mediump vec2 camera;uniform vec2 span;varying mediump vec3 col;varying mediump vec3 norm;varying mediump vec2 tex;varying mediump vec3 pos;varying mediump float mat;void main(){pos=p;norm=n;col=c;tex=uv;mat=m;vec3 a=p-vec3(camera.x,0.,camera.y);a=vec3(a.x*${C.toFixed(8)}-a.z*${T.toFixed(8)},a.y,a.x*${T.toFixed(8)}+a.z*${C.toFixed(8)});gl_Position=vec4(a.x*2./span.x,(a.y*${Q.toFixed(8)}-a.z*${P})*2./span.y,(-a.z*${Q.toFixed(8)}-a.y*${P})/65.,1.);}`;
 const fs=`precision mediump float;varying mediump vec3 col;varying mediump vec3 norm;varying mediump vec2 tex;varying mediump vec3 pos;varying mediump float mat;uniform sampler2D material;uniform sampler2D village;uniform sampler2D sprite;uniform float loaded;uniform float villageLoaded;uniform float clock;uniform float spriteMode;uniform mediump vec2 camera;float hash(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}void main(){if(spriteMode>.5){vec4 t=texture2D(sprite,tex);if(t.a<.45)discard;gl_FragColor=vec4(t.rgb*col,t.a);return;}vec3 rgb=col;float grain=.80+.20*hash(floor(tex*45.));if(mat>.5&&mat<4.5){vec2 q=vec2(mod(mat-1.,2.),floor((mat-1.)/2.));vec2 st=(q+.012+.976*fract(tex))*.5;vec3 detail=texture2D(material,st).rgb;rgb=mix(rgb*grain,detail*rgb*1.65,loaded*.86);}else if(mat>4.5&&mat<5.5){float ripple=sin(pos.x*5.+pos.z*3.+clock*1.6)*sin(pos.z*7.-clock*1.2);rgb+=vec3(.035,.18,.20)*(.5+.5*ripple);rgb+=vec3(.18,.37,.35)*pow(max(0.,ripple),9.);}else if(mat>6.5&&mat<10.5){float id=mat-7.;vec2 q=vec2(mod(id,2.),floor(id/2.));vec3 detail=texture2D(village,(q+.012+.976*fract(tex))*.5).rgb;rgb=mix(rgb*grain,detail*rgb*1.85,villageLoaded*.90);}else if(mat>5.5&&mat<6.5){gl_FragColor=vec4(rgb,1.);return;}else{rgb*=.92+.08*hash(floor(pos.xz*12.));}float lam=.58+.42*max(0.,dot(normalize(norm),normalize(vec3(-.48,.88,.40))));vec3 light=rgb*lam+vec3(.025,.035,.055);float fog=smoothstep(7.,29.,camera.y-pos.z);gl_FragColor=vec4(mix(light,vec3(.085,.16,.20),fog*.80),1.);}`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 let prog,loc,buf,dyn;if(gl){prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 loc={};for(const k of ['p','n','c','uv','m'])loc[k]=gl.getAttribLocation(prog,k);for(const k of ['camera','span','material','village','sprite','loaded','villageLoaded','clock','spriteMode'])loc[k]=gl.getUniformLocation(prog,k);
 buf=gl.createBuffer();dyn=gl.createBuffer();}const verts=[];let seed=98173;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const rgb=(hex)=>[parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255];
 const v=(a,n,c,t,m)=>verts.push(...a,...n,...c,...t,m);
 function tri(a,b,c,col,m=0,t0=[0,0],t1=[1,0],t2=[1,1]){const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],s=Math.hypot(...n)||1;const nn=n.map(x=>x/s);v(a,nn,col,t0,m);v(b,nn,col,t1,m);v(c,nn,col,t2,m)}
 function quad(a,b,c,d,col,m=0,scale=1){tri(a,b,c,col,m,[0,0],[scale,0],[scale,scale]);tri(a,c,d,col,m,[0,0],[scale,scale],[0,scale])}
 function box(x,y,z,w,h,d,col,m=0,rot=0){const cs=Math.cos(rot),sn=Math.sin(rot),pt=(a,b,c)=>[x+a*cs+c*sn,y+b,z-a*sn+c*cs],a=pt(-w/2,0,-d/2),b=pt(w/2,0,-d/2),c=pt(w/2,0,d/2),e=pt(-w/2,0,d/2),A=pt(-w/2,h,-d/2),B=pt(w/2,h,-d/2),C=pt(w/2,h,d/2),E=pt(-w/2,h,d/2);quad(A,E,C,B,col,m,Math.max(1,w/1.2));quad(e,a,A,E,col,m,Math.max(1,d/1.2));quad(b,c,C,B,col,m,Math.max(1,d/1.2));quad(a,b,B,A,col,m,Math.max(1,w/1.2));quad(c,e,E,C,col,m,Math.max(1,w/1.2))}
 function cone(x,y,z,r0,r1,h,col,m=0,k=10){for(let i=0;i<k;i++){const t=i*2*Math.PI/k,u=(i+1)*2*Math.PI/k;const a=[x+r0*Math.cos(t),y,z+r0*Math.sin(t)],b=[x+r0*Math.cos(u),y,z+r0*Math.sin(u)],c=[x+r1*Math.cos(u),y+h,z+r1*Math.sin(u)],d=[x+r1*Math.cos(t),y+h,z+r1*Math.sin(t)];quad(b,a,d,c,col,m);tri(c,d,[x,y+h,z],col,m)}}
 function sphere(x,y,z,rx,ry,rz,col,m=0,lat=6,lon=10){if(!gl){lat=Math.min(lat,4);lon=Math.min(lon,6)}const pt=(a,b)=>[x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)];for(let j=0;j<lat;j++){const a=Math.PI*j/lat,b=Math.PI*(j+1)/lat;for(let i=0;i<lon;i++){const c=2*Math.PI*i/lon,d=2*Math.PI*(i+1)/lon;const shade=.86+rand()*.24,cc=col.map(q=>q*shade);quad(pt(a,c),pt(a,d),pt(b,d),pt(b,c),cc,m)}}}
 const GR=rgb('45664a'),STONE=rgb('697f77'),BARK=rgb('675044'),NEON=rgb('43dbd9'),MAG=rgb('c56af2');
 quad([-40,-.11,-70],[-40,-.11,60],[60,-.11,60],[60,-.11,-70],GR,1,38);
 // Organic woodland trails, with ochre earth and scattered stepping stones.
 function trail(points,width){const pairs=points.map(([x,z],i)=>{const before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)],dx=after[0]-before[0],dz=after[1]-before[1],l=Math.hypot(dx,dz)||1,r=width/2*(.94+.06*Math.sin(i*2.1)),nx=-dz/l*r,nz=dx/l*r;return[[x+nx,.012,z+nz],[x-nx,.012,z-nz]]});for(let i=0;i<pairs.length-1;i++)quad(pairs[i][0],pairs[i+1][0],pairs[i+1][1],pairs[i][1],rgb('ad9572'),10);for(const [x,z] of [points[0],points.at(-1)])for(let i=0;i<16;i++){const a=i*Math.PI/8,b=(i+1)*Math.PI/8;tri([x,.013,z],[x+Math.cos(b)*width*.48,.013,z+Math.sin(b)*width*.48],[x+Math.cos(a)*width*.48,.013,z+Math.sin(a)*width*.48],rgb('ad9572'),10)}}
 const path=Array.from({length:42},(_,i)=>{const x=2+i*.53;return[x,10.8-4.25*Math.sin(i/41*Math.PI*.78)]});
 if(!battle){trail(path,2.0);trail([[10.5,7.7],[10.8,5.8],[12.5,4.1]],1.45);trail([[20.3,7.8],[20.3,9.45],[21.0,10.4]],1.1);}else{for(let i=0;i<60;i++){const a=i*Math.PI/30,b=(i+1)*Math.PI/30;tri([16,.015,8],[16+7*Math.cos(b),.015,8+4.3*Math.sin(b)],[16+7*Math.cos(a),.015,8+4.3*Math.sin(a)],rgb("8c937e"),2)}}
 for(let i=0;i<112;i++){const j=Math.floor(rand()*(path.length-1)),[x,z]=path[j];sphere(x+(rand()-.5)*.6,.035,z+(rand()-.5)*1.8,.04+rand()*.09,.045,.05+rand()*.10,rgb(i%3?'8f9181':'bcb29a'),4,3,5)}
 // Buildings with actual roofs, window recesses, chimneys, trim and stone foundations.
 function cabin(b,i){const {x,z,w,d,h,roof}=b,front=z+d/2,back=z-d/2,left=x-w/2,right=x+w/2;const wall=rgb(i===1?'a3ac98':'afac94'),wood=rgb('826246'),roofCol=rgb(i===1?'596f74':'557d78'),trim=rgb('9c7144'),window=rgb('9ddbd1'),warm=rgb('ffc06a');
  box(x,0,z,w+.16,.26,d+.16,STONE,4);
  box(x,.26,z,w,h-.26,d,wall,4);
  // Timber frame with a deep sill and a band around the structure.
  for(const xx of [left+.07,right-.07])for(const zz of [back+.07,front-.07])box(xx,.24,zz,.15,h-.20,.15,wood,9);
  box(x,.27,front+.035,w,.16,.12,wood,9);box(x,h-.23,front+.045,w,.20,.13,wood,9);
  box(left+.02,h-.23,z,.14,.20,d,wood,9);box(right-.02,h-.23,z,.14,.20,d,wood,9);
  // Pitched gable roof; front and back slopes are separate textured planes.
  const L=left-.23,R=right+.23,F=front+.26,B=back-.26,E=h+.05,T=h+roof;
  tri([L,E,B],[L,E,F],[L,T,z],wood,9);tri([R,E,F],[R,E,B],[R,T,z],wood,9);
  quad([L,E,F],[R,E,F],[R,T,z],[L,T,z],roofCol,8,1.35);
  quad([R,E,B],[L,E,B],[L,T,z],[R,T,z],roofCol,8,1.35);
  box(x,E-.08,F,w+.54,.16,.16,trim,9);box(x,E-.08,B,w+.54,.16,.16,trim,9);
  box(x,T-.035,z,w+.49,.12,.17,rgb('8d9f9e'),8);
  // Raised roof seams and capped chimney give the silhouette real depth.
  for(let j=1;j<6;j++){const zz=z+(F-z)*j/6,yy=T-(T-E)*j/6;box(x,yy+.006,zz,w+.43,.035,.050,rgb('385a61'),8)}
  box(x+w*.27,h+roof*.44,z-.32,.42,.93,.43,STONE,4);box(x+w*.27,h+roof*.44+.9,z-.32,.58,.14,.57,rgb('9b9f90'),4);
  // Main entrance, luminous window panes, shutters, lamps and steps.
  const doorX=x-w*.16;box(doorX,.28,front+.055,.67,1.42,.10,wood,9);box(doorX,.34,front+.118,.52,1.26,.05,rgb('273c3a'),9);box(doorX+.19,.93,front+.15,.055,.07,.04,warm,6);
  for(const wx of [x+w*.23]){box(wx,1.05,front+.08,.88,.90,.13,wood,9);box(wx,1.15,front+.158,.68,.70,.045,i===1?window:warm,6);box(wx,1.15,front+.19,.055,.70,.025,wood,9);box(wx,1.48,front+.19,.68,.05,.025,wood,9);box(wx-.51,1.10,front+.09,.20,.82,.14,roofCol,9);box(wx+.51,1.10,front+.09,.20,.82,.14,roofCol,9);box(wx,1.005,front+.16,1.02,.11,.24,trim,9)}
  box(doorX,.0,front+.25,.87,.13,.48,STONE,4);box(doorX,.13,front+.13,.82,.13,.36,STONE,4);
  for(const lx of [left+.28,right-.28]){box(lx,1.78,front+.12,.10,.20,.20,trim,9);box(lx,1.83,front+.22,.15,.18,.16,warm,6);box(lx,2.01,front+.22,.24,.06,.23,wood,9)}
  // Side windows visible as the camera looks down on the scene.
  box(right+.045,1.12,z,.11,.78,.90,wood,9);box(right+.11,1.21,z,.035,.59,.70,window,6);box(right+.14,1.21,z,.025,.59,.055,wood,9);
  box(left-.045,1.12,z,.11,.78,.90,wood,9);box(left-.11,1.21,z,.035,.59,.70,warm,6);
  // Flower box beside the door and a little mechanical signal panel.
  box(x+w*.24,.02,front+.40,1.05,.28,.35,wood,9);for(let k=0;k<5;k++){sphere(x+w*.24-.43+k*.21,.33,front+.40,.16,.18,.16,rgb('589658'),7,4,6);sphere(x+w*.24-.43+k*.21,.46,front+.40,.075,.08,.075,rgb(k%2?'e6af77':'c58ddc'),0,3,5)}
  if(i===1){box(x+w*.37,1.0,front+.13,.30,.57,.15,rgb('243c46'),9);box(x+w*.37,1.16,front+.22,.10,.20,.04,NEON,6)}
 }
 if(!battle)BUILDINGS.forEach(cabin);
 // Water surface and bank, physically located at the existing collision zone.
 
 for(let i=0;i<40;i++){const a=i*Math.PI/20,b=(i+1)*Math.PI/20;tri([22.7,.10,11.65],[22.7+2.4*Math.cos(b),.10,11.65+1.82*Math.sin(b)],[22.7+2.4*Math.cos(a),.10,11.65+1.82*Math.sin(a)],rgb('157d88'),5)}
 for(let i=0;i<28;i++){const a=i*Math.PI/14;const x=22.7+2.55*Math.cos(a),z=11.7+1.97*Math.sin(a);sphere(x,.06,z,.37,.24,.30,STONE,4,4,6)}
 function tree(x,z,scale=1){cone(x,0,z,.39*scale,.15*scale,3.8*scale,BARK,3,9);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;cone(x+Math.cos(a)*.23*scale,0,z+Math.sin(a)*.23*scale,.16*scale,.04*scale,.65*scale,BARK,3,6)}const cols=['2b6840','407e42','4f9249','376f43','6ba651'];for(let i=0;i<7;i++){const a=i*2.4,r=i?(.55+rand()*.4)*scale:0;const yy=(3.2+rand()*1.25)*scale;sphere(x+Math.cos(a)*r,yy,z+Math.sin(a)*r,1.25*scale,1.06*scale,1.04*scale,rgb(cols[i%cols.length]),7,6,10)}}
 for(let i=0;i<22;i++)tree(-1+rand()*29,-2+rand()*4.1,.82+rand()*.64);
 for(let i=0;i<9;i++){tree(-1+rand()*1.6,3+rand()*12,.8+rand()*.45);tree(25+rand()*2,3+rand()*12,.85+rand()*.5);}
 for(let i=0;i<8;i++)tree(-2+rand()*29,-10+rand()*4,1.3+rand()*.8);
 // Ruined gate, columns, lintels and glowing inset panels: all solid meshes.
 for(const x of [19.8,24.0]){for(let k=0;k<5;k++)box(x,k*.58,3.6,1.03,.56,1.1,STONE,4,(k%2-.5)*.03);box(x,0,3.6,1.45,.32,1.45,STONE,4);box(x,2.88,3.6,1.29,.30,1.28,STONE,4);box(x,1.18,4.18,.19,1.37,.035,MAG,6);}
 for(let i=0;i<13;i++){const a=Math.PI*i/12,x=21.9+2.1*Math.cos(a),y=3.05+1.76*Math.sin(a);box(x,y-.27,3.6,.66,.64,1.05,STONE,4,0)}
 for(let i=0;i<9;i++){const x=3+i*1.6;for(let j=0;j<2+(i%3===0?1:0);j++)box(x,j*.45,3.05,1.51,.43,.72,STONE,4);if(i%2===0)box(x,1.0,3.48,.12,.43,.03,NEON,6)}
 // Understory, tall grass, wildflowers and fern clusters. Keep corridors and NPCs clear.
 function onBuilding(x,z){return BUILDINGS.some(b=>Math.abs(x-b.x)<b.w/2+.35&&Math.abs(z-b.z)<b.d/2+.35)}
 for(let i=0;i<560;i++){const x=.6+rand()*25,z=1.8+rand()*12.6;if((battle&&Math.hypot((x-16)/7,(z-8)/4.3)<.98)||onBuilding(x,z)||path.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.12)||Math.hypot(x-10.8,z-7.4)<1.2||Math.hypot(x-17.8,z-8.8)<1.4||Math.hypot(x-22.7,z-11.65)<2.9)continue;
  const col=rgb(['658c49','76a755','3c7845','a3b86c'][i%4]);const h=.14+rand()*.28;
  for(let j=0;j<3;j++){const a=rand()*6.28,xx=x+(rand()-.5)*.20,zz=z+(rand()-.5)*.20;tri([xx-.035,.018,zz],[xx+.035,.018,zz],[xx+Math.cos(a)*.11,h,zz+Math.sin(a)*.11],col)}
  if(i%7===0){cone(x,.02,z,.025,.012,h*.8,rgb('7a9757'),0,4);sphere(x,h*.85,z,.07,.047,.07,rgb(i%2?'f6da8c':'bba9e8'),0,3,5)}
 }
 for(const [x,z,r] of [[2.6,8.1,.74],[3,11.9,.6],[8.2,5.6,.5],[9.2,10.7,.5],[15.4,4.8,.8],[17.9,5.0,.6],[23.5,5.6,.8],[24,9,.6],[13.5,12,.65],[7.8,12.3,.7]])for(let j=0;j<4;j++)sphere(x+(rand()-.5)*r,.25+rand()*.22,z+(rand()-.5)*r,r*.68,r*.45,r*.57,rgb(j%2?'6b934d':'467b43'),7,5,8);
 for(const [x,z] of [[2,5],[5.2,3.8],[13.8,3.8],[18.1,4.1],[24,7.8],[20.3,13.1],[1.7,12.9]]){for(let j=0;j<4;j++){const xx=x+(rand()-.5)*.55,zz=z+(rand()-.5)*.55,h=.37+rand()*.65;cone(xx,0,zz,.17,.07,h,MAG,0,5);cone(xx,h,zz,.07,0,.25,NEON,6,5)}}
 const occlusion=createOcclusion(verts);if(!gl)return software(canvas,battle,verts,occlusion);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);const count=verts.length/12;
 function texture(src,nearest=false){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,nearest?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,nearest?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
 const terrain=texture(),villageTex=texture(),spriteTextures=new WeakMap();let loaded=0;const art=new Image();art.onload=()=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,terrain);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);loaded=1};art.src='assets/terrain-materials.webp';let villageLoaded=0;const villageArt=new Image();villageArt.onload=()=>{gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,villageTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,villageArt);villageLoaded=1};villageArt.src='assets/village-materials.webp';
 function spriteTexture(im){if(!im||!im.complete||!im.naturalWidth)return null;if(spriteTextures.has(im))return spriteTextures.get(im);gl.activeTexture(gl.TEXTURE1);const t=texture(null,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);spriteTextures.set(im,t);return t}
 function attrs(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const [k,size,off] of [['p',3,0],['n',3,3],['c',3,6],['uv',2,9],['m',1,11]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],size,gl.FLOAT,false,48,off*4)}}
 let cx=12,cz=7,spanX=23.4,spanY=13.1625;
 function project(x,y,height=0){const [u,v]=horizontal(x/S-cx,y/S-cz);return{x:W/2+u*W/spanX,y:H/2+(v*P-height*Q)*H/spanY}}
 function inverse(px,py){const u=(px-W/2)*spanX/W,v=(py-H/2)*spanY/H/P;return{x:(cx+u*C+v*T)*S,y:(cz-u*T+v*C)*S}}
 function drawBillboard(a){const image=a.sheet?assets?.sheets[a.sheet]:a.img,t=spriteTexture(image);if(!t)return;const frame=a.frame||0,cell=a.sheet?128:0,cols=a.sheet?8:1,ww=image.naturalWidth,hh=image.naturalHeight,scale=a.sheet?2.65:1.86,aw=a.sheet?scale:scale*ww/hh,top=a.sheet?scale*110/128:scale,bottom=a.sheet?-scale*18/128:0,x=a.x/S,z=a.y/S;
 const pt=(u,h)=>[x+u*C-h*P*T,h*Q,z-u*T-h*P*C],x0=a.sheet?(frame%cols)*cell/ww:0,x1=a.sheet?x0+cell/ww:1,y0=a.sheet?Math.floor(frame/cols)*cell/hh:0,y1=a.sheet?y0+cell/hh:1;
 const p0=pt(-aw/2,bottom),p1=pt(aw/2,bottom),p2=pt(aw/2,top),p3=pt(-aw/2,top),c=a.dim?[.5,.5,.5]:[1,1,1],data=[];
 const push=(p,u,v)=>data.push(...p,0,1,0,...c,u,v,0);push(p0,x0,y1);push(p1,x1,y1);push(p2,x1,y0);push(p0,x0,y1);push(p2,x1,y0);push(p3,x0,y0);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1f(loc.spriteMode,1);attrs(dyn);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);}
 function render({x,y,actors=[],time=0}={}){cx=battle?16:Math.max(6.6,Math.min(20,(x||300)/S));cz=battle?7:Math.max(4.7,Math.min(11,(y||450)/S-1.25));spanX=battle?18:17.8;spanY=spanX*H/W;
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.075,.15,.20,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(prog);gl.uniform2f(loc.camera,cx,cz);gl.uniform2f(loc.span,spanX,spanY);gl.uniform1f(loc.loaded,loaded);gl.uniform1f(loc.clock,time/1000);gl.uniform1f(loc.spriteMode,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,terrain);gl.uniform1i(loc.material,0);gl.uniform1i(loc.sprite,1);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,villageTex);gl.uniform1i(loc.village,2);gl.uniform1f(loc.villageLoaded,villageLoaded);attrs(buf);gl.drawArrays(gl.TRIANGLES,0,count);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);actors.slice().sort((a,b)=>a.y-b.y).forEach(drawBillboard);gl.disable(gl.BLEND);
 }
 return{render,project,inverse,canvas,triangleCount:count/3,isOccluded:occlusion.isOccluded,isLost:()=>gl.isContextLost()};
}
/* CPU projection of the same 3D mesh for browsers without a GPU context. */
function software(canvas,battle,verts,occlusion){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 const back=document.createElement('canvas');back.width=1920;back.height=1080;const BW=back.width,BH=back.height,bg=back.getContext('2d');
 let cx=12,cz=7,spanX=23.4,spanY=13.1625,cacheX=Infinity,cacheZ=Infinity,dirty=true;
 const material=new Image(),ground=document.createElement('canvas');ground.width=ground.height=512;let groundPattern=null;const patterns={};
 material.onload=()=>{const g=ground.getContext('2d');g.drawImage(material,0,0,material.naturalWidth/2,material.naturalHeight/2,0,0,512,512);groundPattern=bg.createPattern(ground,'repeat');for(let m=1;m<=4;m++){const tile=document.createElement('canvas');tile.width=tile.height=256;tile.getContext('2d').drawImage(material,(m-1)%2*material.naturalWidth/2,Math.floor((m-1)/2)*material.naturalHeight/2,material.naturalWidth/2,material.naturalHeight/2,0,0,256,256);const pat=bg.createPattern(tile,'repeat');if(pat?.setTransform&&typeof DOMMatrix==='function')pat.setTransform(new DOMMatrix().scale(m===3?.3:.21));patterns[m]=pat;}dirty=true};
 material.src='assets/terrain-materials.webp';
 const villageArt=new Image();villageArt.onload=()=>{for(let m=7;m<=10;m++){const tile=document.createElement('canvas');tile.width=tile.height=256;tile.getContext('2d').drawImage(villageArt,(m-7)%2*villageArt.naturalWidth/2,Math.floor((m-7)/2)*villageArt.naturalHeight/2,villageArt.naturalWidth/2,villageArt.naturalHeight/2,0,0,256,256);const pat=bg.createPattern(tile,'repeat');if(pat?.setTransform&&typeof DOMMatrix==='function')pat.setTransform(new DOMMatrix().scale(m===7?.25:m===10?.55:.42));patterns[m]=pat;}dirty=true};villageArt.src='assets/village-materials.webp';
 const spriteLayer=document.createElement('canvas');const sc=spriteLayer.getContext('2d');

 function project(x,y,height=0){const [u,v]=horizontal(x/S-cx,y/S-cz);return{x:W/2+u*W/spanX,y:H/2+(v*P-height*Q)*H/spanY}}
 function inverse(px,py){const u=(px-W/2)*spanX/W,v=(py-H/2)*spanY/H/P;return{x:(cx+u*C+v*T)*S,y:(cz-u*T+v*C)*S}}
 const faces=[];
 for(let i=0;i<verts.length;i+=36){const mat=verts[i+11];if(mat===1||mat===5)continue;const n=verts.slice(i+3,i+6),v=[verts.slice(i,i+3),verts.slice(i+12,i+15),verts.slice(i+24,i+27)];
 // Back faces do not contribute to the visible opaque mesh.
 if(frontFacing(n)<-.01)continue;
 const fog=Math.max(0,Math.min(.53,(8-(v[0][2]+v[1][2]+v[2][2])/3)*.035)),lam=mat===6?1:.58+.42*Math.max(0,n[0]*-.43+n[1]*.83+n[2]*.36);
 const col=verts.slice(i+6,i+9).map((x,j)=>Math.round(Math.min(255,255*((x*lam+.025)*(1-fog)+[.08,.16,.20][j]*fog))));
 const c='rgb('+col.join(',')+')';const depth=v.reduce((sum,p)=>sum+depthOf(p),0)/3;
 faces.push({v,c,depth,mat,uv:[verts.slice(i+9,i+11),verts.slice(i+21,i+23),verts.slice(i+33,i+35)]})
 }
 faces.sort((a,b)=>Number(a.v.some(p=>p[1]>.13))-Number(b.v.some(p=>p[1]>.13))||a.depth-b.depth);
 function redraw(){const k=W/spanX,ky=H/spanY;cacheX=13;cacheZ=8;const [cacheU,cacheV]=horizontal(cacheX,cacheZ);bg.fillStyle='#244b3d';bg.fillRect(0,0,BW,BH);
 if(groundPattern){bg.save();bg.translate(BW/2-cacheU*k,BH/2-cacheV*P*ky);bg.scale(k/180,P*ky/180);bg.fillStyle=groundPattern;bg.fillRect((cacheU-BW/(2*k))*180,(cacheV-BH/(2*P*ky))*180,BW/k*180,BH/(P*ky)*180);bg.restore();bg.fillStyle='#69924b25';bg.fillRect(0,0,BW,BH)}
 // Soft ambient contact shadows, projected from the buildings onto the ground.
 for(const b of battle?[]:BUILDINGS){const [bu,bv]=horizontal(b.x-cacheX+.48,b.z-cacheZ+.48),px=BW/2+bu*k,py=BH/2+bv*P*ky;bg.save();bg.translate(px,py);bg.scale(1,.55);const r=(b.w+1.4)*k*.65,g=bg.createRadialGradient(0,0,r*.25,0,0,r);g.addColorStop(0,'#07171085');g.addColorStop(1,'#07171000');bg.fillStyle=g;bg.fillRect(-r,-r,2*r,2*r);bg.restore()}
 let drawnPond=false;
 function drawPond(){const [u,v]=horizontal(22.7-cacheX,11.65-cacheZ),px=BW/2+u*k,py=BH/2+(v*P-.10*Q)*ky;bg.save();bg.translate(px,py);bg.scale(1,P);bg.rotate(-YAW*.35);const g=bg.createRadialGradient(-.45*k,-.3*k,.1*k,0,0,2.5*k);g.addColorStop(0,'#36939b');g.addColorStop(.65,'#205d78');g.addColorStop(1,'#133e50');bg.beginPath();bg.ellipse(0,0,2.4*k,1.82*k,0,0,Math.PI*2);bg.fillStyle=g;bg.fill();bg.clip();for(let j=0;j<9;j++){bg.strokeStyle=j%3?'#a0e8d424':'#b3e3ca50';bg.lineWidth=1.4;bg.beginPath();bg.ellipse((j%3-1)*.45*k,(j/8-.5)*1.7*k,(.28+(j%4)*.28)*k,.10*k,0,.1,Math.PI*1.6);bg.stroke()}bg.restore()}
 for(const f of faces){if(!drawnPond&&f.v.some(p=>p[1]>.13)){drawPond();drawnPond=true}const p=f.v.map(v=>{const [u,y]=flat(v);return{x:BW/2+(u-cacheU)*k,y:BH/2+(y-cacheV*P)*ky}});if(p.every(a=>a.x<-2)||p.every(a=>a.x>BW+2)||p.every(a=>a.y<-2)||p.every(a=>a.y>BH+2))continue;
 bg.beginPath();bg.moveTo(p[0].x,p[0].y);bg.lineTo(p[1].x,p[1].y);bg.lineTo(p[2].x,p[2].y);bg.closePath();bg.fillStyle=f.c;bg.fill();const detail=patterns[f.mat]||(f.mat===0&&f.v[0][1]>1.5?patterns[1]:null);if(detail){bg.globalAlpha=f.mat===0?.28:f.mat===7?.47:.76;
 // Affine material coordinates for planar architecture.
 if([3,4,8,9].includes(f.mat)&&detail.setTransform&&typeof DOMMatrix==='function'){const [u0,v0]=f.uv[0].map(v=>v*256),[u1,v1]=f.uv[1].map(v=>v*256),[u2,v2]=f.uv[2].map(v=>v*256),du=u1-u0,dv=v1-v0,eu=u2-u0,ev=v2-v0,det=du*ev-dv*eu;if(Math.abs(det)>.001){const ax=((p[1].x-p[0].x)*ev-(p[2].x-p[0].x)*dv)/det,ay=((p[1].y-p[0].y)*ev-(p[2].y-p[0].y)*dv)/det,bx=((p[2].x-p[0].x)*du-(p[1].x-p[0].x)*eu)/det,by=((p[2].y-p[0].y)*du-(p[1].y-p[0].y)*eu)/det;if(Math.abs(ax*by-ay*bx)>.000001)detail.setTransform(new DOMMatrix([ax,ay,bx,by,p[0].x-ax*u0-bx*v0,p[0].y-ay*u0-by*v0]));}}
 bg.fillStyle=detail;bg.fill();bg.globalAlpha=1;bg.globalAlpha=f.mat===7?.40:.26;bg.fillStyle=f.c;bg.fill();bg.globalAlpha=1; }
 // A subpixel edge closes the tiny raster seams between adjacent triangles.
 bg.strokeStyle=f.c;bg.lineWidth=.25;bg.stroke();
 }
 dirty=false;
 }
 function render({x,y,actors=[],time=0}={}){cx=battle?16:Math.max(6.6,Math.min(20,(x||300)/S));cz=battle?7:Math.max(4.7,Math.min(11,(y||450)/S-1.25));spanX=battle?18:17.8;spanY=spanX*H/W;
 if(dirty)redraw();
 const k=W/spanX,ky=H/spanY,[du,dv]=horizontal(cx-cacheX,cz-cacheZ),[cu,cv]=horizontal(cx,cz);ctx.drawImage(back,BW/2-W/2+du*k,BH/2-H/2+dv*P*ky,W,H,0,0,W,H);
 // Draw sprites into a small layer and cut out precisely those solid mesh polygons
 // which lie closer to the camera than the billboard. This matches GPU depth testing.
 for(const a of actors.slice().sort((a,b)=>a.y-b.y)){const im=a.sheet?assets?.sheets[a.sheet]:a.img;if(!im||!im.complete||!im.naturalWidth)continue;const p=project(a.x,a.y),size=(a.sheet?2.65:1.86)*k,ww=a.sheet?size:size*im.naturalWidth/im.naturalHeight,top=a.sheet?size*110/128:size;
 const lx=Math.floor(p.x-Math.max(ww/2,18)-2),ly=Math.floor(p.y-top-2),sw=Math.ceil(Math.max(ww,36)+5),sh=Math.ceil(size+15);
 if(lx+sw<0||lx>W||ly+sh<0||ly>H)continue;
 if(spriteLayer.width!==sw)spriteLayer.width=sw;if(spriteLayer.height!==sh)spriteLayer.height=sh;sc.clearRect(0,0,sw,sh);sc.imageSmoothingEnabled=false;
 const px=p.x-lx,py=p.y-ly;sc.fillStyle='#07180b70';sc.beginPath();sc.ellipse(px,py,18,6,0,0,Math.PI*2);sc.fill();sc.globalAlpha=a.dim?.55:1;
 if(a.sheet){const frame=a.frame||0;sc.drawImage(im,(frame%8)*128,Math.floor(frame/8)*128,128,128,px-ww/2,py-top,ww,size)}else sc.drawImage(im,px-ww/2,py-top,ww,size);sc.globalAlpha=1;
 const d=depthOf([a.x/S,0,a.y/S]),x0=cu+(lx-W/2)/k,x1=x0+sw/k,y0=cv*P+(ly-H/2)/ky,y1=y0+sh/ky;
 sc.globalCompositeOperation='destination-out';sc.fillStyle='#000';for(const f of occlusion.nearest(x0,y0,x1,y1,d)){const poly=clipDepth(f.v,d+.005).map(flat);if(poly.length<3)continue;sc.beginPath();poly.forEach(([xx,yy],i)=>{const sx= W/2+(xx-cu)*k-lx,sy=H/2+(yy-cv*P)*ky-ly;i?sc.lineTo(sx,sy):sc.moveTo(sx,sy)});sc.closePath();sc.fill();}sc.globalCompositeOperation='source-over';
 ctx.imageSmoothingEnabled=false;ctx.drawImage(spriteLayer,lx,ly);
 }

 }
 return{render,project,inverse,canvas,triangleCount:faces.length,software:true,isOccluded:occlusion.isOccluded}
}
// Both backends use the same mesh, depth projection, collisions and sprite occlusion.
 // Android/touch defaults to the cached CPU projection; it does not depend on WebGL drivers.
 function compatibleDevice(){return !!(globalThis.matchMedia?.('(pointer: coarse)')?.matches||/Android|iPhone|iPad|iPod/i.test(globalThis.navigator?.userAgent||''))}
 function freshCanvas(canvas){const c=document.createElement('canvas');c.width=canvas.width||W;c.height=canvas.height||H;return c}
 function safeCreate(canvas,battle=false,options={}){
  const preferSoftware=options.preferSoftware??compatibleDevice();
  let active=null;
  try{active=create(canvas,battle,preferSoftware)}catch(e){console.warn('WebGL no disponible; usando geometría 3D compatible.',e)}
  // A canvas which acquired WebGL cannot acquire a 2D context: always allocate a new canvas on failure.
  const fallback=()=>{const result=create(freshCanvas(canvas),battle,true);if(!result)throw Error('No hay contexto de dibujo compatible');return result};
  if(!active){try{active=fallback()}catch(e){console.error('No se pudo iniciar el escenario 3D:',e);return null}}
  let contextLost=false;
  active.canvas.addEventListener?.('webglcontextlost',e=>{e.preventDefault();contextLost=true});
  return{
   get canvas(){return active.canvas},
   get software(){return !!active.software},
   get triangleCount(){return active.triangleCount},
   get mode(){return active.software?'3D COMPAT':'3D GPU'},
   project(...args){return active.project(...args)},
   inverse(...args){return active.inverse(...args)},
   isOccluded(...args){return active.isOccluded(...args)},
   render(args){
    try{if(!active.software&&(contextLost||active.isLost?.()))throw Error('Contexto WebGL perdido');active.render(args)}
    catch(e){if(active.software)throw e;console.warn('Recuperando escena con geometría 3D compatible.',e);active=fallback();active.render(args)}
   }
  };
 }
 globalThis.Neon3D={obstacles,depthOf,clipDepth,createOcclusion,create:safeCreate,compatibleDevice};
})();
