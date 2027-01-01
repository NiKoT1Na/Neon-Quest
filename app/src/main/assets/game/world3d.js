/* Real 3D geometry with depth-tested, camera-facing sprite planes. No external runtime. */
(()=>{'use strict';
const W=960,H=540,S=50,P=.67,Q=Math.sqrt(1-P*P);
const assets=globalThis.NeonSprites;
function create(canvas,battle=false){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});
 const vs=`attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute vec2 uv;attribute float m;uniform vec2 camera;uniform vec2 span;varying vec3 col;varying vec3 norm;varying vec2 tex;varying vec3 pos;varying float mat;void main(){pos=p;norm=n;col=c;tex=uv;mat=m;vec3 a=p-vec3(camera.x,0.,camera.y);gl_Position=vec4(a.x*2./span.x,(a.y*${Q.toFixed(8)}-a.z*${P})*2./span.y,(-a.z*${Q.toFixed(8)}-a.y*${P})/65.,1.);}`;
 const fs=`precision mediump float;varying vec3 col;varying vec3 norm;varying vec2 tex;varying vec3 pos;varying float mat;uniform sampler2D material;uniform sampler2D sprite;uniform float loaded;uniform float clock;uniform float spriteMode;uniform vec2 camera;float hash(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}void main(){if(spriteMode>.5){vec4 t=texture2D(sprite,tex);if(t.a<.45)discard;gl_FragColor=vec4(t.rgb*col,t.a);return;}vec3 rgb=col;float grain=.80+.20*hash(floor(tex*45.));if(mat>.5&&mat<4.5){vec2 q=vec2(mod(mat-1.,2.),floor((mat-1.)/2.));vec2 st=(q+.012+.976*fract(tex))*.5;vec3 detail=texture2D(material,st).rgb;rgb=mix(rgb*grain,detail*rgb*1.65,loaded*.86);}else if(mat>4.5&&mat<5.5){float ripple=sin(pos.x*5.+pos.z*3.+clock*1.6)*sin(pos.z*7.-clock*1.2);rgb+=vec3(.035,.18,.20)*(.5+.5*ripple);rgb+=vec3(.18,.37,.35)*pow(max(0.,ripple),9.);}else if(mat>5.5){gl_FragColor=vec4(rgb,1.);return;}else{rgb*=.92+.08*hash(floor(pos.xz*12.));}float lam=.48+.52*max(0.,dot(normalize(norm),normalize(vec3(-.48,.88,.40))));vec3 light=rgb*lam+vec3(.025,.035,.055);float fog=smoothstep(7.,29.,camera.y-pos.z);gl_FragColor=vec4(mix(light,vec3(.085,.16,.20),fog*.80),1.);}`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 let prog,loc,buf,dyn;if(gl){prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 loc={};for(const k of ['p','n','c','uv','m'])loc[k]=gl.getAttribLocation(prog,k);for(const k of ['camera','span','material','sprite','loaded','clock','spriteMode'])loc[k]=gl.getUniformLocation(prog,k);
 buf=gl.createBuffer();dyn=gl.createBuffer();}const verts=[];let seed=98173;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const rgb=(hex)=>[parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255];
 const v=(a,n,c,t,m)=>verts.push(...a,...n,...c,...t,m);
 function tri(a,b,c,col,m=0,t0=[0,0],t1=[1,0],t2=[1,1]){const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],s=Math.hypot(...n)||1;const nn=n.map(x=>x/s);v(a,nn,col,t0,m);v(b,nn,col,t1,m);v(c,nn,col,t2,m)}
 function quad(a,b,c,d,col,m=0,scale=1){tri(a,b,c,col,m,[0,0],[scale,0],[scale,scale]);tri(a,c,d,col,m,[0,0],[scale,scale],[0,scale])}
 function box(x,y,z,w,h,d,col,m=0,rot=0){const cs=Math.cos(rot),sn=Math.sin(rot),pt=(a,b,c)=>[x+a*cs+c*sn,y+b,z-a*sn+c*cs],a=pt(-w/2,0,-d/2),b=pt(w/2,0,-d/2),c=pt(w/2,0,d/2),e=pt(-w/2,0,d/2),A=pt(-w/2,h,-d/2),B=pt(w/2,h,-d/2),C=pt(w/2,h,d/2),E=pt(-w/2,h,d/2);quad(A,E,C,B,col,m);quad(e,a,A,E,col,m);quad(b,c,C,B,col,m);quad(a,b,B,A,col,m);quad(c,e,E,C,col,m)}
 function cone(x,y,z,r0,r1,h,col,m=0,k=10){for(let i=0;i<k;i++){const t=i*2*Math.PI/k,u=(i+1)*2*Math.PI/k;const a=[x+r0*Math.cos(t),y,z+r0*Math.sin(t)],b=[x+r0*Math.cos(u),y,z+r0*Math.sin(u)],c=[x+r1*Math.cos(u),y+h,z+r1*Math.sin(u)],d=[x+r1*Math.cos(t),y+h,z+r1*Math.sin(t)];quad(b,a,d,c,col,m);tri(c,d,[x,y+h,z],col,m)}}
 function sphere(x,y,z,rx,ry,rz,col,m=0,lat=6,lon=10){if(!gl){lat=Math.min(lat,4);lon=Math.min(lon,6)}const pt=(a,b)=>[x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)];for(let j=0;j<lat;j++){const a=Math.PI*j/lat,b=Math.PI*(j+1)/lat;for(let i=0;i<lon;i++){const c=2*Math.PI*i/lon,d=2*Math.PI*(i+1)/lon;const shade=.86+rand()*.24,cc=col.map(q=>q*shade);quad(pt(a,c),pt(a,d),pt(b,d),pt(b,c),cc,m)}}}
 const GR=rgb('45664a'),STONE=rgb('697f77'),BARK=rgb('675044'),NEON=rgb('43dbd9'),MAG=rgb('c56af2');
 quad([-40,-.11,-70],[-40,-.11,60],[60,-.11,60],[60,-.11,-70],GR,1,38);
 // Winding stone walkway; individually modeled cobbles.
 for(let i=0;i<55;i++){const x=2+i*.44,z=10.8-4.9*Math.sin(i/54*Math.PI*.72);for(let j=-2;j<=2;j++){box(x+(rand()-.5)*.08,-.065,z+j*.43+(rand()-.5)*.08,.43,.09+rand()*.024,.40,rgb(j%2?'8a8f87':'77897d'),2,(rand()-.5)*.13)}}
 // Water surface and bank, physically located at the existing collision zone.
 sphere(22.7,-.28,11.65,2.7,.18,2.1,rgb('244e48'),0,4,25);
 for(let i=0;i<40;i++){const a=i*Math.PI/20,b=(i+1)*Math.PI/20;tri([22.7,.10,11.65],[22.7+2.4*Math.cos(b),.10,11.65+1.82*Math.sin(b)],[22.7+2.4*Math.cos(a),.10,11.65+1.82*Math.sin(a)],rgb('157d88'),5)}
 for(let i=0;i<28;i++){const a=i*Math.PI/14;const x=22.7+2.55*Math.cos(a),z=11.7+1.97*Math.sin(a);sphere(x,.06,z,.37,.24,.30,STONE,4,4,6)}
 function tree(x,z,scale=1){cone(x,0,z,.39*scale,.15*scale,3.8*scale,BARK,3,9);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;cone(x+Math.cos(a)*.23*scale,0,z+Math.sin(a)*.23*scale,.16*scale,.04*scale,.65*scale,BARK,3,6)}const cols=['194f43','2c7252','387d5d','245d50','569766'];for(let i=0;i<7;i++){const a=i*2.4,r=i?(.55+rand()*.4)*scale:0;const yy=(3.2+rand()*1.25)*scale;sphere(x+Math.cos(a)*r,yy,z+Math.sin(a)*r,1.25*scale,1.06*scale,1.04*scale,rgb(cols[i%cols.length]),0,5,8)}}
 for(let i=0;i<28;i++)tree(-1+rand()*29,-1+rand()*4.5,.8+rand()*.75);
 for(let i=0;i<9;i++){tree(-1+rand()*1.6,3+rand()*12,.8+rand()*.45);tree(25+rand()*2,3+rand()*12,.85+rand()*.5);}
 for(let i=0;i<8;i++)tree(-2+rand()*29,-10+rand()*4,1.3+rand()*.8);
 // Ruined gate, columns, lintels and glowing inset panels: all solid meshes.
 for(const x of [19.8,24.0]){for(let k=0;k<5;k++)box(x,k*.58,3.6,1.03,.56,1.1,STONE,4,(k%2-.5)*.03);box(x,0,3.6,1.45,.32,1.45,STONE,4);box(x,2.88,3.6,1.29,.30,1.28,STONE,4);box(x,1.18,4.18,.19,1.37,.035,MAG,6);}
 for(let i=0;i<13;i++){const a=Math.PI*i/12,x=21.9+2.1*Math.cos(a),y=3.05+1.76*Math.sin(a);box(x,y-.27,3.6,.66,.64,1.05,STONE,4,0)}
 for(let i=0;i<9;i++){const x=3+i*1.6;for(let j=0;j<2+(i%3===0?1:0);j++)box(x,j*.45,3.05,1.51,.43,.72,STONE,4);if(i%2===0)box(x,1.0,3.48,.12,.43,.03,NEON,6)}
 // Crystals, grass clumps and ferns only outside the main walking corridor.
 for(let i=0;i<115;i++){const x=1+rand()*24,z=3.5+rand()*11;if(z>4.25&&z<12.6&&x>2&&x<23)continue;const col=rgb(i%4===0?'a76ce4':'4b9162');for(let j=0;j<3;j++)cone(x+(rand()-.5)*.22,.01,z+(rand()-.5)*.22,.045,.009,.18+rand()*.38,col,0,4)}
 for(const [x,z] of [[2,5],[5.2,3.8],[13.8,3.8],[18.1,4.1],[24,7.8],[20.3,13.1],[1.7,12.9]]){for(let j=0;j<4;j++){const xx=x+(rand()-.5)*.55,zz=z+(rand()-.5)*.55,h=.37+rand()*.65;cone(xx,0,zz,.17,.07,h,MAG,0,5);cone(xx,h,zz,.07,0,.25,NEON,6,5)}}
 if(!gl)return software(canvas,battle,verts);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);const count=verts.length/12;
 function texture(src,nearest=false){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,nearest?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,nearest?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
 const terrain=texture(),spriteTextures=new WeakMap();let loaded=0;const art=new Image();art.onload=()=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,terrain);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);loaded=1};art.src='assets/terrain-materials.webp';
 function spriteTexture(im){if(!im||!im.complete||!im.naturalWidth)return null;if(spriteTextures.has(im))return spriteTextures.get(im);gl.activeTexture(gl.TEXTURE1);const t=texture(null,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);spriteTextures.set(im,t);return t}
 function attrs(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const [k,size,off] of [['p',3,0],['n',3,3],['c',3,6],['uv',2,9],['m',1,11]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],size,gl.FLOAT,false,48,off*4)}}
 let cx=12,cz=7,spanX=23.4,spanY=13.1625;
 function project(x,y,height=0){return{x:W/2+(x/S-cx)*W/spanX,y:H/2+((y/S-cz)*P-height*Q)*H/spanY}}
 function inverse(px,py){return{x:(cx+(px-W/2)*spanX/W)*S,y:(cz+(py-H/2)*spanY/H/P)*S}}
 function drawBillboard(a){const image=a.sheet?assets?.sheets[a.sheet]:a.img,t=spriteTexture(image);if(!t)return;const frame=a.frame||0,cell=a.sheet?128:0,cols=a.sheet?8:1,ww=image.naturalWidth,hh=image.naturalHeight,scale=a.sheet?2.65:1.86,aw=a.sheet?scale:scale*ww/hh,top=a.sheet?scale*110/128:scale,bottom=a.sheet?-scale*18/128:0,x=a.x/S,z=a.y/S;
 const pt=(u,h)=>[x+u,h*Q,z-h*P],x0=a.sheet?(frame%cols)*cell/ww:0,x1=a.sheet?x0+cell/ww:1,y0=a.sheet?Math.floor(frame/cols)*cell/hh:0,y1=a.sheet?y0+cell/hh:1;
 const p0=pt(-aw/2,bottom),p1=pt(aw/2,bottom),p2=pt(aw/2,top),p3=pt(-aw/2,top),c=a.dim?[.5,.5,.5]:[1,1,1],data=[];
 const push=(p,u,v)=>data.push(...p,0,1,0,...c,u,v,0);push(p0,x0,y1);push(p1,x1,y1);push(p2,x1,y0);push(p0,x0,y1);push(p2,x1,y0);push(p3,x0,y0);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1f(loc.spriteMode,1);attrs(dyn);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);}
 function render({x,y,actors=[],time=0}={}){cx=battle?16:Math.max(10.1,Math.min(16.4,(x||300)/S));cz=battle?7:Math.max(5,Math.min(11,(y||450)/S-1.25));spanX=battle?18:23.4;spanY=spanX*H/W;
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.075,.15,.20,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(prog);gl.uniform2f(loc.camera,cx,cz);gl.uniform2f(loc.span,spanX,spanY);gl.uniform1f(loc.loaded,loaded);gl.uniform1f(loc.clock,time/1000);gl.uniform1f(loc.spriteMode,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,terrain);gl.uniform1i(loc.material,0);gl.uniform1i(loc.sprite,1);attrs(buf);gl.drawArrays(gl.TRIANGLES,0,count);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);actors.slice().sort((a,b)=>a.y-b.y).forEach(drawBillboard);gl.disable(gl.BLEND);
 }
 return{render,project,inverse,canvas,triangleCount:count/3};
}
/* CPU projection of the same 3D mesh for browsers without a GPU context. */
function software(canvas,battle,verts){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 const back=document.createElement('canvas');back.width=1920;back.height=1080;const BW=back.width,BH=back.height,bg=back.getContext('2d');
 let cx=12,cz=7,spanX=23.4,spanY=13.1625,cacheX=Infinity,cacheZ=Infinity,dirty=true;
 const material=new Image(),ground=document.createElement('canvas');ground.width=ground.height=512;let groundPattern=null;const patterns={};
 material.onload=()=>{const g=ground.getContext('2d');g.drawImage(material,0,0,material.naturalWidth/2,material.naturalHeight/2,0,0,512,512);groundPattern=bg.createPattern(ground,'repeat');for(let m=1;m<=4;m++){const tile=document.createElement('canvas');tile.width=tile.height=256;tile.getContext('2d').drawImage(material,(m-1)%2*material.naturalWidth/2,Math.floor((m-1)/2)*material.naturalHeight/2,material.naturalWidth/2,material.naturalHeight/2,0,0,256,256);const pat=bg.createPattern(tile,'repeat');if(pat?.setTransform)pat.setTransform(new DOMMatrix().scale(m===3?.3:.21));patterns[m]=pat;}dirty=true};
 material.src='assets/terrain-materials.webp';
 function project(x,y,height=0){return{x:W/2+(x/S-cx)*W/spanX,y:H/2+((y/S-cz)*P-height*Q)*H/spanY}}
 function inverse(px,py){return{x:(cx+(px-W/2)*spanX/W)*S,y:(cz+(py-H/2)*spanY/H/P)*S}}
 const faces=[];
 for(let i=0;i<verts.length;i+=36){const mat=verts[i+11];if(mat===1)continue;const n=verts.slice(i+3,i+6),v=[verts.slice(i,i+3),verts.slice(i+12,i+15),verts.slice(i+24,i+27)];
 // Back faces do not contribute to the visible opaque mesh.
 if(n[1]*P+n[2]*Q<-.01)continue;
 const fog=Math.max(0,Math.min(.65,(8-(v[0][2]+v[1][2]+v[2][2])/3)*.035)),lam=mat>5.5?1:.58+.42*Math.max(0,n[0]*-.43+n[1]*.83+n[2]*.36);
 const col=verts.slice(i+6,i+9).map((x,j)=>Math.round(Math.min(255,255*((x*lam+.025)*(1-fog)+[.08,.16,.20][j]*fog))));
 const c='rgb('+col.join(',')+')';const depth=v.reduce((sum,p)=>sum+p[2]*Q+p[1]*P,0)/3;
 faces.push({v,c,depth,mat})
 }
 faces.sort((a,b)=>a.depth-b.depth);
 function redraw(){const k=W/spanX,ky=H/spanY;cacheX=13;cacheZ=8;bg.fillStyle='#244b3d';bg.fillRect(0,0,BW,BH);
 if(groundPattern){bg.save();bg.translate(BW/2-cacheX*k,BH/2-cacheZ*P*ky);bg.scale(k/180,P*ky/180);bg.fillStyle=groundPattern;bg.fillRect((cacheX-BW/(2*k))*180,(cacheZ-BH/(2*P*ky))*180,BW/k*180,BH/(P*ky)*180);bg.restore();bg.fillStyle='#214d2730';bg.fillRect(0,0,BW,BH)}
 for(const f of faces){const p=f.v.map(([x,y,z])=>({x:BW/2+(x-cacheX)*k,y:BH/2+((z-cacheZ)*P-y*Q)*ky}));if(p.every(a=>a.x<-2)||p.every(a=>a.x>BW+2)||p.every(a=>a.y<-2)||p.every(a=>a.y>BH+2))continue;
 bg.beginPath();bg.moveTo(p[0].x,p[0].y);bg.lineTo(p[1].x,p[1].y);bg.lineTo(p[2].x,p[2].y);bg.closePath();bg.fillStyle=f.c;bg.fill();const detail=patterns[f.mat]||(f.mat===0&&f.v[0][1]>1.5?patterns[1]:null);if(detail){bg.globalAlpha=f.mat===0?.34:.72;bg.fillStyle=detail;bg.fill();bg.globalAlpha=1;}
 // A subpixel edge closes the tiny raster seams between adjacent triangles.
 bg.strokeStyle=f.c;bg.lineWidth=.25;bg.stroke();
 }
 dirty=false;
 }
 function render({x,y,actors=[],time=0}={}){cx=battle?16:Math.max(10.1,Math.min(16.4,(x||300)/S));cz=battle?7:Math.max(5,Math.min(11,(y||450)/S-1.25));spanX=battle?18:23.4;spanY=spanX*H/W;
 if(dirty)redraw();
 const k=W/spanX,ky=H/spanY;ctx.drawImage(back,BW/2-W/2+(cx-cacheX)*k,BH/2-H/2+(cz-cacheZ)*P*ky,W,H,0,0,W,H);
 // Both paths use the same projected world coordinates and sprite pivot.
 for(const a of actors.slice().sort((a,b)=>a.y-b.y)){const im=a.sheet?assets?.sheets[a.sheet]:a.img;if(!im||!im.complete||!im.naturalWidth)continue;const p=project(a.x,a.y),size=(a.sheet?2.65:1.86)*W/spanX;
 ctx.fillStyle='#03170a80';ctx.beginPath();ctx.ellipse(p.x,p.y,15,5,0,0,Math.PI*2);ctx.fill();
 ctx.imageSmoothingEnabled=false;ctx.globalAlpha=a.dim?.55:1;
 if(a.sheet)ctx.drawImage(im,(a.frame%8)*128,Math.floor(a.frame/8)*128,128,128,p.x-size/2,p.y-size*110/128,size,size);
 else{const ww=size*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,p.x-ww/2,p.y-size,ww,size)}ctx.globalAlpha=1;
 }
 }
 return{render,project,inverse,canvas,triangleCount:faces.length,software:true}
}
globalThis.Neon3D={create(canvas,battle){try{return create(canvas,battle)}catch(e){console.warn('3D no disponible:',e);return null}}};
})();
