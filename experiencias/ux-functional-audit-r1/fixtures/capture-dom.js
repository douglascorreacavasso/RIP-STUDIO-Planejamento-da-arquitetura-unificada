
() => {
function rgb(v){let m=String(v).match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/);return m?[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]:null}
function rect(el){let r=el.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}
function color(el){let bg=null;for(let n=el;n;n=n.parentElement){let s=getComputedStyle(n);if(s.backgroundImage!=='none'||Number(s.opacity)!==1)return null;let c=rgb(s.backgroundColor);if(c&&c[3]===1){bg=c;break}if(c&&c[3]>0&&c[3]<1)return null}return bg;}
function name(el){let explicit=el.getAttribute('aria-label');if(explicit!==null)return explicit.trim();let refs=el.getAttribute('aria-labelledby');if(refs)return refs.split(/\s+/).map(x=>document.getElementById(x)?.textContent??'').join(' ').trim();return [...(el.labels||[])].map(x=>x.textContent).join(' ').trim()||el.textContent.trim()||''}
let els=[...document.querySelectorAll('[data-audit]')];return els.map(el=>{const r=rect(el),s=getComputedStyle(el),visible=s.display!=='none'&&s.visibility!=='hidden'&&r.w>0&&r.h>0,inside=r.x>=0&&r.y>=0&&r.x+r.w<=innerWidth&&r.y+r.h<=innerHeight;
let hit=inside?document.elementFromPoint(r.x+r.w/2,r.y+r.h/2):null;let bg=color(el);let spacing=true;if(el.dataset.target==='true'){const cx=r.x+r.w/2,cy=r.y+r.h/2;spacing=!els.some(other=>{if(other===el)return false;const q=rect(other);if(q.w<=0||q.h<=0)return false;const qx=q.x+q.w/2,qy=q.y+q.h/2;return Math.hypot(cx-qx,cy-qy)<24})}
return{id:el.id,kind:'control',source:'browser-dom',role:el.getAttribute('role')||el.tagName.toLowerCase(),name:name(el),accessibleName:name(el),labelRequired:el.dataset.labelRequired==='true',labelAssociated:!!el.labels?.length,focusExpected:el.dataset.focus==='true',visible,interactive:true,disabled:!!el.disabled,rect:r,inViewport:inside,centerHit:inside&&(hit===el||el.contains(hit)),hitId:hit?.id||null,targetRuleRequired:el.dataset.target==='true',spacingException:spacing,colorSource:bg?'computed-solid':'unknown',foreground:rgb(s.color),background:bg,fontPx:parseFloat(s.fontSize),fontWeight:parseInt(s.fontWeight),hasText:!!el.textContent.trim(),box:r};});
}

