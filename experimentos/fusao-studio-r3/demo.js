'use strict';
const $=id=>document.getElementById(id);
function paint(id,frame,regions){const c=$(id);c.width=frame.width;c.height=frame.height;const g=c.getContext('2d');g.putImageData(new ImageData(frame.rgba,frame.width,frame.height),0,0);g.strokeStyle='#02ffe6';g.lineWidth=1;
 for(const b of regions)g.strokeRect(b.x*frame.width/100+.5,b.y*frame.height/100+.5,b.w*frame.width/100-1,b.h*frame.height/100-1);}
function run(){const seed=Number($('seed').value);if(!Number.isInteger(seed)||seed<0||seed>4294967295){$('status').textContent='Semente inválida';return;}
 const f=FusionR3Fixtures.fixture($('family').value,seed),D=FusionContrastR3,a=D.baseline(f.frame),a5=D.baseline(f.frame,5),b=D.detect(f.frame);
 paint('a',f.frame,a);paint('a5',f.frame,a5);paint('b',f.frame,b.regions);
 $('as').textContent=a.length+' hipótese(s) · limiar 45';$('a5s').textContent=a5.length+' hipótese(s) · limiar 5';$('bs').textContent=b.regions.length+' hipótese(s) · '+b.state;
 $('status').textContent='R3: '+b.reason+(b.threshold!==undefined?' · limiar adaptado '+b.threshold.toFixed(2):'')+' · verdade sintética '+f.truth.length+' região(ões).';}
$('run').addEventListener('click',run);run();

