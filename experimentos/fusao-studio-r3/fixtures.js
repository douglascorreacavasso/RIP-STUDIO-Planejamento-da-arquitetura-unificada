'use strict';
(function(root){
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let t=Math.imul(x^(x>>>15),x|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
function fixture(family,seed){
 const r=rng(seed),width=160+Math.floor(r()*24),height=112+Math.floor(r()*20),rgba=new Uint8ClampedArray(width*height*4);
 const gradient=family==='gradient-low'||family==='blank-gradient'||family==='invisible'||family==='outline-low';
 const contrast=family==='high-control'?70:family==='invisible'?0:family==='outline-low'?9:7+Math.floor(r()*7);
 const noise=family==='blank-gradient'?2:family==='gradient-low'||family==='outline-low'?1:0;
 const boxes=[];if(family!=='blank-gradient'&&family!=='invisible'){
 for(let i=0;i<4;i++){const x=9+(i%2)*Math.floor(width/2)+Math.floor(r()*8),y=9+Math.floor(i/2)*Math.floor(height/2)+Math.floor(r()*8),w=35+Math.floor(r()*23),h=18+Math.floor(r()*14);boxes.push({x,y,w,h});}
 }
 // Invisible scenes have four latent, exactly zero-contrast shapes, so truth is empty; no pixels encode them.
 const latent=family==='invisible'?4:0;
 const base=[54+Math.floor(r()*35),75+Math.floor(r()*40),95+Math.floor(r()*40)];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const k=(y*width+x)*4,shade=gradient?24*x/(width-1)-16*y/(height-1)+8*x*y/((width-1)*(height-1)):0;
  const b=boxes.findIndex(q=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h),q=boxes[b];
  const inShape=b>=0&&(family!=='outline-low'||x-q.x<2||q.x+q.w-1-x<2||y-q.y<2||q.y+q.h-1-y<2);
  for(let c=0;c<3;c++){let delta=inShape?contrast*(b%2===0?1:-1)*(c===1?.7:1):0;const jitter=noise?Math.floor(r()*(2*noise+1))-noise:0;rgba[k+c]=clamp(base[c]+shade+delta+jitter);}
  rgba[k+3]=255;
 }
 return {family,seed,frame:{width,height,rgba},truth:boxes.map(q=>({x:q.x/width*100,y:q.y/height*100,w:q.w/width*100,h:q.h/height*100})),latent};
}
const api={fixture};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FusionR3Fixtures=api;
})(globalThis);

