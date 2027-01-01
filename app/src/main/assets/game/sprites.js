/* Original character atlases supplied by Niko. All cells use the approved visual pivot. */
(()=>{'use strict';
const sheets={},cache=new Map();
for(const name of ['Nikotina','Karen','Jenna','vfx']){const img=new Image();img.src='assets/atlas/'+name+'.webp';sheets[name]=img;}
function ready(name){const im=sheets[name];return im&&im.complete&&im.naturalWidth>0}
function frame(name,index){if(!ready(name))return null;const key=name+':'+index;if(cache.has(key))return cache.get(key);const im=sheets[name],c=document.createElement('canvas');c.width=c.height=128;const n=name==='vfx'?4:8;c.getContext('2d').drawImage(im,index%n*128,Math.floor(index/n)*128,128,128,0,0,128,128);const src=c.toDataURL('image/png');cache.set(key,src);return src;}
function pose(dir,moving,phase){return ({down:0,up:8,left:16,right:24}[dir]||0)+(moving?4:0)+(phase%4)}
globalThis.NeonSprites={sheets,ready,frame,pose};
})();
