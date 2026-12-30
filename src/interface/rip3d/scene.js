(()=>{
'use strict'
const T=RIPThree,{fields,garden,rocks,targets,xy}=RipCourse
const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos,V=T.Vector3
function create(canvas,m,k,report){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.08,175)
 const fog=[0xddeedf,0xf1ab79,0x27395f,0xfff1bd][m],sky=[0x6bb9e4,0xba6854,0x09132c,0x70cbbf][m]
 scene.fog=new T.FogExp2(fog,[.023,.029,.024,.046][m])
 const sun=new T.DirectionalLight([0xffecc9,0xffdab1,0xb3d8ff,0xffedbc][m],m===2?1.55:2.1)
 sun.position.set(-13,22,9);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.2,far:60})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.025;sun.shadow.bias=-.00025
 scene.add(sun,new T.HemisphereLight(m===2?0xabbaff:0xfffaff,m===1?0xff976e:0xb3a398,m===2?1.45:1.9))
 const dome=new T.Mesh(new T.SphereGeometry(115,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(sky)},bottom:{value:new T.Color(fog)}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;uniform vec3 top,bottom;void main(){vec3 q=normalize(v);float light=pow(max(0.,dot(q,normalize(vec3(-.6,.33,-1.)))),32.);gl_FragColor=vec4(mix(bottom,top,smoothstep(-.04,.62,q.y))+light*vec3(.56,.4,.22),1.);\n#include <colorspace_fragment>\n}'}))
 scene.add(dome)
 const root=new T.Group();root.scale.z=-1;scene.add(root)
 const map=RipArt.maps[m][k],landmarks=map.route
 let seed=parseInt(map.id,16)
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)]
 const geo={bud:new T.SphereGeometry(1,6,4),box:new T.BoxGeometry(),orb:new T.SphereGeometry(1,16,10),rock:new T.DodecahedronGeometry(1),tube:new T.CylinderGeometry(1,1,1,16),cone:new T.CylinderGeometry(.04,1,1,12),ring:new T.TorusGeometry(1,.042,8,40)}
 const mats=new Map(),batch=new Map(),stat=new T.Group();root.add(stat)
 function mat(c){
  if(c.isMaterial)return c
  if(!mats.has(c))mats.set(c,typeof c==='string'&&c[0]==='!'?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.74}))
  return mats.get(c)
 }
 function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
 function obj(p,type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const material=mat(c),o=p===stat?new T.Object3D():new T.Mesh(geo[type],material)
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz)
  if(p===stat){const key=type+material.uuid;if(!batch.has(key))batch.set(key,{type,material,items:[]});batch.get(key).items.push(o)}
  else{o.castShadow=!material.transparent&&!material.isMeshBasicMaterial;o.receiveShadow=true;p.add(o)}
  return o
 }
 const B=(...a)=>obj(a[0],'box',...a.slice(1)),E=(...a)=>obj(a[0],'orb',...a.slice(1)),R=(...a)=>obj(a[0],'rock',...a.slice(1))
 const cyl=(p,c,x,y,z,r,h,rx=0,rz=0)=>obj(p,'tube',c,x,y,z,r,h,r,rx,0,rz)
 const ring=(p,c,x,y,z,r,rx=pi/2)=>obj(p,'ring',c,x,y,z,r,r,r,rx)
 function rod(p,c,a,b,r){const A=new V(...a),D=new V(...b).sub(A),C=A.addScaledVector(D,.5),o=cyl(p,c,C.x,C.y,C.z,r,D.length());o.quaternion.setFromUnitVectors(new V(0,1,0),D.normalize());return o}
 const labels=[]
 function label(p,text,x,y,z,w=1.45,color='#defbff'){
  const cv=document.createElement('canvas');cv.width=256;cv.height=96
  const g=cv.getContext('2d');g.fillStyle='#102335ea';g.beginPath();g.roundRect(5,6,246,84,22);g.fill();g.strokeStyle=color;g.lineWidth=3;g.stroke();g.font='bold 45px Segoe UI';g.fillStyle=color;g.textAlign='center';g.fillText(text,128,64,225)
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false,depthWrite:false}));sprite.renderOrder=5;sprite.position.set(x,y,z);sprite.scale.set(w,w*.375,1);p.add(sprite);labels.push({sprite,w});return sprite
 }
 const white='#f4f1dc',ink='#1d2936',silver='#92abb9',gold='#ffad33',ice='!#87fafa',lime='!#c7f887',red='!#ff7348'
 const glass=new T.MeshStandardMaterial({color:0x96efff,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide})
 function tree(x,z,h){
  cyl(stat,'#674130',x,h*.32,z,h*.063,h*.64)
  for(let a=0;a<5;a++)R(stat,pick(['#35663c','#568338','#739e39','#96b347']),x+sin(a*1.6)*h*.21,h*(a===4?.92:.69),z+cos(a*1.6)*h*.21,h*.31,h*.39,h*.31)
 }
 function bloom(p,x,z,h,c,r){
  cyl(p,'#417736',x,h/2,z,.033*h,h)
  for(let i of [-1,1])E(p,'#78ad3c',x+i*h*.18,h*.45,z,h*.24,h*.043,h*.09,0,.25,i*.55)
  for(let i=0;i<9;i++){let a=i*tau/9;E(p,c,x+sin(a)*r*.59,h,z+cos(a)*r*.59,r*.24,r*.13,r*.54,-.21,a)}
  E(p,'#fb9b20',x,h+.1*r,z,r*.45,r*.29,r*.45)
 }
 const signs=[],waterDrops=[],tanks=[],art=[]
 const ant=group(root),bird=group(root),brood=[],birdWings=[],antLegs=[],gardenFX={}
 const actor=group(root),props=[],motors=[],wheels=[],wings=[],legs=[],buildings={},flower={},beacons=[],trails=[]
 const cars=[],stone=group(root),beam=group(root),enemy=group(root),shot=group(root),scanner=group(root)
 let head,cargo,arm,tracker
 const big=new T.MeshBasicMaterial({color:0x86fbee,opacity:.22,transparent:true,depthWrite:false,side:T.DoubleSide})
 obj(beam,'cone',big,0,0,0,1,1,1)
 const radarMaterial=new T.MeshBasicMaterial({color:0x85ffea,transparent:true,opacity:.56,depthWrite:false})
 for(let i=0;i<2;i++)ring(scanner,radarMaterial,0,0,0,.85+i*.29)
 if(m===0){
  for(const {x,z,y} of landmarks.map(p=>({x:p.x*1.7-15,z:p.y+16,y:.12}))){
   B(stat,'#5d8fa7',x,y,z,1.85,.24,1.18);B(stat,'#7ad1e3',x,.26,z,1.8,.04,.92)
  }
  if(k>=4){
   for(let i=0;i<4;i++){
    const g=group(root,-2.4,.17,i*.98-1.5)
    cyl(g,'#46bcdb',0,.63,0,.39,1.26);ring(g,silver,0,1.23,0,.4);tanks.push(g)
   }
   for(let i=0;i<36;i++)waterDrops.push(E(root,ice,0,0,0,.045,.16,.045))
  }
  for(let i=0;i<1200;i++){
   const x=range(-15,15),z=range(-7,17)
   if(Math.abs(x)<9&&z>-.2||Math.abs(z+1)<1)continue
   R(stat,pick(['#a8b948','#648d36','#b9c856']),x,.095,z,.045,range(.1,.26),.043,0,0,range(-.42,.42))
  }
  for(let j of [-1,1])for(let a=0;a<12;a++)B(stat,'#c49c62',j*.48,.045,a*1.22,.12,.01,1.18)
  B(stat,'#93ad56',0,-.25,4,120,.5,120)
  for(let i=0;i<66;i++){
   const a=i*2.4,d=range(22,48);R(stat,pick(['#7a9e58','#85a66c','#648756']),sin(a)*d,-1,cos(a)*d,10,range(3,9),10)
  }
  for(let i=0;i<110;i++){const a=i*2.4,d=range(18,32);tree(sin(a)*d,cos(a)*d,range(2.5,6))}
  for(let z of [-1,7.5,15])B(stat,'#d1b279',0,.015,z,34,.04,1.65)
  for(let x of [-8,0,8])B(stat,'#d1b279',x,.018,7,1.8,.04,18)
  for(let x of [-8.9,8.9]){
   for(let i=0;i<18;i++)B(stat,'#985f30',x,.44,i,.13,.88,.13)
   for(let y of [.28,.63])B(stat,'#d8ab69',x,y,8.5,.1,.11,17)
  }
  for(let [i,[x,z,ripe]] of fields.entries()){
   B(stat,'#774b2c',x,.065,z,5.8,.16,5.4)
   const rows=group(root,x,.14,z);props.push(rows)
   for(let j=0;j<10;j++){
    const u=j*.55-2.48
    B(stat,'#533823',x+u,.15,z,.36,.11,5.2)
    for(let q=0;q<15;q++){
     const v=q*.34-2.4,h=range(.68,1.07)*(ripe>80?1:.71)
     const c=ripe>80?pick(['#efbc47','#ffdc67','#dc9e2e']):pick(['#55972f','#8bc047','#417029'])
     const stalk=group(rows,u,0,v)
     B(stalk,c,0,h/2,0,.055,h,.05)
     for(let side of [-1,1])E(stalk,c,side*.095,h*.57,0,.044,.29,.064,.2,0,-side*.55)
     E(stalk,ripe>80?'#ffdc68':'#b2d153',0,h,0,.072,.21,.067,0,0,.14)
    }
   }
   const options=[ripe,0,5,50,95,-1].map(r=>label(root,(i+1)+'  '+(r<0?'✓':r+'%'),x,2.1,z,2.4,r>=80?'#ffe996':'#c9ffa6'))
   signs.push(options)
  }
  for(let x of [-11,-13.8]){
   cyl(stat,'#abbfc2',x,2.35,5,1.23,4.7);obj(stat,'cone',silver,x,5.2,5,1.35,1,1.35)
   for(let j=0;j<6;j++)ring(stat,'#63767c',x,.4+j*.8,5,1.23)
  }
  for(let z of [0,11]){
   B(stat,'#af442b',11.7,1.48,z,4.3,3,5.4)
   for(let s of [-1,1])B(stat,'#364857',11.7+s*1.16,3.57,z,2.85,.26,5.9,0,0,-s*.5)
   for(let i=0;i<8;i++)B(stat,white,9.51,1.42,z-2.55+i*.73,.11,2.84,.07)
   B(stat,ink,11.7,1.12,z-2.72,2.4,2.24,.1)
   for(let s of [-1,1])B(stat,white,11.7,1.1,z-2.79,.12,3.18,.1,0,0,s*.82)
  }
  for(let x of [0,2]){
   cyl(stat,ink,x,.1,0,.94,.18);ring(stat,ice,x,.2,0,.76)
   const drone=group(root,x,.85,0);drone.scale.setScalar(.84);motors.push(drone)
   B(drone,white,0,0,0,.78,.35,1.04);B(drone,ink,0,.12,0,.66,.23,.75);B(drone,'#fd8033',0,.26,0,.46,.07,.68)
   E(drone,ink,0,-.23,.35,.25,.22,.21);cyl(drone,ice,0,-.23,.54,.105,.08,pi/2)
   for(let i of [-1,1]){
    B(drone,ink,i*.44,-.53,0,.083,.09,1.15)
    for(let j of [-1,1]){
     rod(drone,silver,[i*.27,-.1,j*.2],[i*.44,-.52,j*.34],.04)
     rod(drone,ink,[0,0,0],[i*.84,0,j*.74],.1)
     cyl(drone,white,i*.84,.1,j*.74,.14,.28);cyl(drone,j>0?lime:red,i*.84,-.055,j*.74,.1,.045)
     const rotor=group(drone,i*.84,.29,j*.74)
     E(rotor,ink,0,0,0,.63,.025,.062);E(rotor,ink,0,0,0,.062,.025,.63);wheels.push(rotor)
     cyl(drone,glass,i*.84,.28,j*.74,.61,.012)
    }
   }
  }
  cargo=B(root,gold,0,0,0,.56,.33,.48)
 }

 if(m===1){
  tracker=E(root,new T.MeshBasicMaterial({color:0x351e1b,transparent:true,opacity:.29,depthWrite:false}),0,.022,0,1.11,.01,1.37)
  const split=k===2
  for(let j=0;j<62;j++)for(let a of [-1,1]){
   const z=j*.24-1
   if(split&&z>3.4&&z<6.6)continue
   B(stat,'#a85939',a*.76,.012,z,.31,.012,.084,0,a*.18)
  }
  for(let x=-24;x<=24;x++)for(let z=-19;z<34;z++){
   if(split&&Math.abs(x)<10&&z>=4&&z<=6)continue
   let h=Math.abs(x)<10&&z>=-3&&z<=15?0:Math.floor(range(0,3))*.25
   B(stat,pick(['#c76c46','#cc734b','#d98157','#cc7040','#db8253']),x,h-1.6,z,1.005,3.2,1.005)
  }
  B(stat,'#542f32',0,-3,6,70,.5,70)
  for(let i=0;i<81;i++){
   let a=range(0,tau),d=range(18,44),x=sin(a)*d,z=cos(a)*d+5,h=range(2,8),w=range(3,9)
   for(let j=0;j<5;j++)B(stat,['#833c34','#a74730','#ba5a38','#a94e34','#de8654'][j],x,h*j*.2,z,w-j*.56,h*.215,w-j*.56)
  }
  for(let i=0;i<440;i++){
   const x=range(-10,10),z=range(-3,16),w=range(.03,.21)
   if(!split||z<3.6||z>6.5)B(stat,pick(['#97482f','#9f5237','#f6a369']),x,.04,z,w,w*.78,w,.1,x)
  }
  for(let [x,z] of (split?rocks.slice(1):rocks)){
   B(stat,'#693b36',x,.48,z,1.7,.94,1.7);B(stat,'#874634',x+.14,1.1,z,1.17,.72,1.32)
   B(stat,'#aa623f',x+.02,1.5,z,.88,.18,1.26)
   B(stat,'#ad5e42',x-.82,.42,z-.62,.55,.85,.64)
  }
  for(const p of landmarks)B(stat,'#a55239',p.x*1.45-11,.63,16+p.y*.5,1.32,1+p.y*.28,1.3)
  if(k===4){
   for(let i of [-1,1]){
    cyl(stat,silver,-7+i*1.64,1.2,1,.08,2.4)
    B(stat,ink,-7+i*1.64,2.4,1,1.5,.14,2.7,.22)
    for(let j=0;j<6;j++)B(stat,'#4164ac',-7+i*1.64,2.73-j*.09,j*.42,1.43,.1,.38,.22)
    art.push(B(root,'#b86a46',-7+i*1.64,2.64,1,1.46,.1,2.64,.22))
   }
  }
  if(k===5){
   for(let j=0;j<9;j++)B(stat,'#86dfea',4+sin(j*.7)*1.36,.33,9+cos(j*.7)*1.36,.33,.68,.41,.4,j)
   art.push(cyl(root,ice,4,0,9,.34,2))
  }
  if(k===6)for(let j=0;j<3;j++){
   const g=group(root,-6,0,1+j*5);art.push(g)
   cyl(g,silver,0,1.55,0,.1,3.1);cyl(g,ink,0,.33,0,.47,.66)
   for(let y of [2.1,2.6,3.1])ring(g,ice,0,y,0,.65)
  }
  const points=k===4?[[-7,1],[-7,11]]:k===5?[[4,9]]:k===6?[[-7,1],[-7,6],[-7,11]]:k===3?[[4,3],[4,9]]:[targets[k]]
  for(const [i,[x,z]] of points.entries()){
   const g=group(root,x,0,z);beacons.push(g)
   ring(g,ice,0,.06,0,.82);cyl(g,ink,.7,1,0,.04,2);B(g,ice,.94,1.8,0,.49,.33,.05)
   if(k===3)for(let b=-1;b<=1;b++)B(g,'#47b7b9',b*.18,.3,0,.18,.64,.22,0,0,-b*.3)
   label(g,x+' · '+z,.72,2.44,0,1.8)
  }
  for(let a of [-1,1]){
   B(actor,'#333940',a*.53,.65,0,.16,.18,1.8)
   for(let j of [-1,0,1]){
    const wheel=group(actor,a*.76,.34,j*.8);wheels.push(wheel)
    cyl(wheel,ink,0,0,0,.34,.34,0,pi/2)
    cyl(wheel,silver,a*.175,0,0,.23,.04,0,pi/2);cyl(wheel,gold,a*.21,0,0,.11,.07,0,pi/2)
    for(let t=0;t<12;t++)B(wheel,'#46474b',0,.34*cos(t*pi/6),.34*sin(t*pi/6),.36,.04,.084,t*pi/6)
    rod(actor,silver,[a*.6,.8,j*.59],[a*.71,.34,j*.8],.065)
   }
   B(actor,'#273e61',a*.91,1,-.24,.66,.08,1.4,0,0,a*.17)
   for(let t=0;t<7;t++)B(actor,silver,a*.91,1.05,t*.2-.85,.67,.018,.015,0,0,a*.17)
   B(actor,ice,a*.4,.83,.96,.21,.11,.06)
  }
  B(actor,white,0,.81,0,1.22,.55,1.85);B(actor,'#ce6122',0,.96,0,1.24,.12,1.88)
  B(actor,ink,0,1.14,-.1,.9,.17,1.15)
  for(let i=-3;i<=3;i++)B(actor,silver,i*.11,1.236,-.1,.065,.035,.86)
  B(actor,'#bf733a',0,.78,-.94,.73,.32,.1)
  for(let i of [-1,1])B(actor,red,i*.45,.83,-.95,.13,.1,.04)
  cyl(actor,silver,0,1.52,.43,.083,.98);cyl(actor,gold,0,1.76,.43,.15,.22)
  head=group(actor,0,2,.43);B(head,white,0,0,0,.81,.38,.39);B(head,ink,0,0,.2,.74,.29,.05)
  for(let a of [-1,1]){cyl(head,silver,a*.21,0,.27,.15,.15,pi/2);cyl(head,'#244c69',a*.21,0,.36,.12,.05,pi/2);cyl(head,ice,a*.21,0,.39,.06,.015,pi/2)}
  cyl(actor,ink,.43,1.52,-.62,.021,1.04);E(actor,red,.43,2.04,-.62,.05,.05,.05)
  arm=group(actor,0,.79,1);rod(arm,gold,[0,0,0],[0,.3,.43],.08);rod(arm,silver,[0,.3,.43],[0,0,.8],.06);cyl(arm,ink,0,0,.8,.1,.21)
  for(let i=0;i<=14;i++)B(stat,'#f2b46d',-1.75,.018,i,.12,.03,.55)
 }
 if(m===2){
  B(stat,'#17283d',0,-.44,0,120,.72,120)
  function tower(p,x,z,h,w,col){
   B(p,col,x,h/2,z,w,h,w);B(p,'#2a4863',x,h+.12,z,w*.82,.23,w*.82)
   B(p,'#657e98',x,h+.34,z,w*.48,.44,w*.48)
   for(let i=0;i<4;i++){
    const a=i*pi/2
    for(let j=.4;j<h-.3;j+=.68)B(p,pick(['!#6fbcce','#305474','#325576','!#ffbd75']),x+sin(a)*w*.505,j,z+cos(a)*w*.505,w*.82,.17,.035,0,a)
    B(p,silver,x+sin(a+.785)*w*.7,h*.5,z+cos(a+.785)*w*.7,.14,h,.14)
   }
   if(h>7){cyl(p,silver,x,h+.88,z,.05,1.3);E(p,red,x,h+1.6,z,.09,.09,.09)}
  }
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const x=i*5,z=j*5
   if(Math.abs(i)<2&&Math.abs(j)<2)continue
   const h=z<0&&Math.abs(x)<16?range(.6,1.9):range(2,Math.min(18,Math.hypot(x,z)*.65))
   B(stat,'#435369',x,.09,z,4.25,.26,4.25)
   tower(stat,x,z,h,range(2,3.7),pick(['#274365','#334961','#233250','#466384']))
  }
  for(let x of [-7.5,-2.5,2.5,7.5])for(let j=-15;j<=15;j++){
   B(stat,'#91a0af',x,.01,j,.07,.02,.47);B(stat,'#91a0af',j,.01,x,.47,.02,.07)
  }
  for(let i=0;i<16;i++){
   const g=group(root);cars.push(g)
   B(g,pick([white,'#ae4652','#22889b',gold]),0,.13,0,.31,.22,.68);B(g,ink,0,.28,0,.29,.14,.36)
   for(let j of [-1,1])B(g,ice,j*.108,.17,.347,.063,.045,.024)
  }
  for(let i=1;i<=9;i++){
   const [x,z]=xy(i)
   B(stat,'#52667a',x,.08,z,4.4,.25,4.4);B(stat,'#293e55',x,.21,z,4.12,.06,4.12)
   for(let d of [-1,1])for(let a of [-1,1])B(stat,ice,x+d*1.9,.27,z+a*1.9,.22,.04,.22)
   const g=group(root,x,.24,z);buildings[i]={g,tag:label(root,String(i),x,.65,z,1.5)}
  }
  B(enemy,'#e56049',0,0,0,1,.48,1.4);B(enemy,red,0,.1,0,3,.12,.6)
  E(enemy,ink,0,.27,.1,.32,.32,.54)
  for(let q of [-1,1]){cyl(enemy,red,q,.2,-.55,.23,.16,pi/2);B(enemy,ink,q,.48,-.28,.14,.59,.57,-.25)}
  for(let i of [-1,1])cyl(enemy,ink,i,.2,0,.28,1,pi/2)
  cyl(shot,ice,0,0,0,.065,1)
  for(const p of landmarks)B(stat,'!#66aabc',p.x-8,.1,-12+p.y*.2,.25,.04,.25)
  for(let i=0;i<6;i++){
   const o=group(root);art.push(o);E(o,ink,0,0,0,.38,.24,.48);B(o,red,0,.12,0,1.12,.095,.28)
  }
  const truck=group(root);art.push(truck)
  B(truck,'#a03833',0,.65,0,1.9,.86,2.68);B(truck,ink,0,1.28,0,1.48,.56,1.54);cyl(truck,silver,0,1.42,1,.14,2.4,pi/2)
  for(let a of [-1,1])for(let z of [-1,0,1])cyl(truck,ink,a,.42,z,.45,.3,0,pi/2)
  const bolt=group(root);art.push(bolt)
  for(let i=0;i<8;i++)rod(bolt,'!#fef1aa',[(i%2)*.64,i*1.5,0],[(1-i%2)*.64,(i+1)*1.5,0],.115)
  function build(i,kind){
   const b=buildings[i],g=b.g;g.clear();b.kind=kind
   if(kind==='hospital'){
    for(let a of [0,pi/2]){B(g,white,0,1.5,0,3.93,3,1.76,0,a);B(g,'#329d99',0,2.4,0,3.97,.34,1.79,0,a);B(g,red,0,3.06,0,2.25,.13,.57,0,a)}
   }
   if(kind==='estufa'){cyl(g,'#40875f',0,.47,0,1.94,.94);E(g,glass,0,.9,0,1.94,1.69,1.94);for(let i=0;i<10;i++)E(g,'#8ad55a',cos(i*.63)*1.15,1.32,sin(i*.63)*1.15,.34,.53,.34)}
   if(kind==='arquivo'){cyl(g,'#384d7d',0,4.4,0,1.75,8.8);for(let i=0;i<12;i++)ring(g,i%3?ice:gold,0,.52+i*.71,0,1.77);cyl(g,silver,0,9,0,1.33,.5)}
   if(kind==='laser'){cyl(g,ink,0,1.2,0,.83,2.4);E(g,ice,0,2.7,0,.92,.92,.92);ring(g,white,0,2.65,0,1.27)}
   if(kind==='terra'){cyl(g,ink,0,.6,0,1.23,1.2);cyl(g,gold,0,3,0,.12,5.8);for(let j=0;j<4;j++)ring(g,ice,0,2+j*.75,0,.75-j*.14)}
   if(kind==='barreira'){for(let j=-2;j<=2;j++){B(g,'#b77b39',j*.75,1.05,0,.73,2.1,.88);B(g,white,j*.75,1.46,-.46,.72,.34,.05,0,0,.25)}}
   if(kind==='torre')tower(g,0,0,7,3.1,'#245680')
   if(kind==='casa'){
    for(let a of [-1,1]){
     B(g,'#d6bc97',a*.92,.92,0,1.56,1.84,2.95)
     B(g,'#c25732',a*.92,1.97,0,1.75,.28,3.12)
     for(let z of [-1.49,1.49])for(let y of [.57,1.4])B(g,'!#ffdfa4',a*.92,y,z,1.14,.42,.06)
    }
   }
   if(kind==='estrada'){
    for(let d of [0,pi/2]){
     B(g,ink,0,.05,0,1.84,.09,5,0,d)
     for(let j of [-2,-1,0,1,2])B(g,gold,sin(d)*j,.11,cos(d)*j,.1,.02,.53,0,d)
    }
   }
   if(kind==='usina'){
    B(g,'#50677d',0,.55,0,3.6,1.1,3.6)
    for(let j of [-1,1]){cyl(g,'#6890a8',j,1.78,0,.76,2.2);for(let y of [1.3,1.8,2.3,2.84])ring(g,ice,j,y,0,.76);cyl(g,ink,j,3,0,.68,.2)}
   }
   if(kind==='defesa'){
    cyl(g,'#596d84',0,.59,0,1.55,1.17);ring(g,ice,0,1.15,0,1.45)
    for(let j=0;j<10;j++)B(g,'#3c5065',sin(j*tau/10)*1.5,.64,cos(j*tau/10)*1.5,.17,.79,.18,0,j*tau/10)
    B(g,'#db8748',0,1.62,0,1.8,.96,1.48)
    for(let a of [-1,1])cyl(g,ink,a*.56,2.25,.8,.21,2.6,.91)
   }
  }
  actor.userData.build=build
 }

 if(m===3){
  B(stat,'#7ca73e',0,-.22,4,90,.4,90)
  const domeGrid=RipArt.dome
  for(let j=0;j<9;j++)for(let i=0;i<24;i++){
   if(j<8)rod(stat,'#7fa597',domeGrid[j][i],domeGrid[j+1][i],.092)
   if(j<8)rod(stat,'#aabfb7',domeGrid[j][i],domeGrid[j][i+1],.078)
   if(j<7&&i%2===0)rod(stat,'#a8b6b2',domeGrid[j][i],domeGrid[j+1][i+1],.046)
  }
  E(stat,glass,0,0,5,18,18,18)
  for(const q of landmarks)R(stat,'#a59978',q.x-8,.18,10+q.y*.38,.36,.27,.33)
  for(let i=0;i<44;i++){
   const a=i*2.4,d=range(17,36),x=sin(a)*d,z=cos(a)*d+5
   tree(x,z,range(6,16));R(stat,'#538333',x,0,z,4,range(1,4),4)
  }
  for(let i=0;i<1100;i++){
   const x=range(-13,13),z=range(-8,20)
   if(Math.abs(x)<1.05&&z<8||Math.hypot(x,z)<2)continue
   R(stat,pick(['#94bd4c','#73a33d','#bfd953','#5b942e']),x,.18,z,.045,range(.16,.54),.058,0,0,range(-.6,.6))
   if(i%19===0)bloom(stat,x,z,range(.5,1.1),pick(['#ffead0','#f29ebb','#fcc73d']),.32)
  }
  for(const [key,[x,z]] of Object.entries(garden)){
   if(key==='canteiro'||key==='arvore'){
    if(k<7)continue
    if(key==='arvore'){
     tree(x,z,4.6)
     for(let j=0;j<9;j++)E(stat,'#ef7838',x+cos(j)*1.5,3.2+sin(j*4)*.5,z+sin(j)*1.5,.22,.26,.22)
    }else{
     B(stat,'#80452f',x,.05,z,2.55,.38,2.55)
     for(let j of [-1,1]){B(stat,'#ba8c50',x+j*1.3,.2,z,.14,.46,2.7);B(stat,'#ba8c50',x,.2,z+j*1.3,2.7,.46,.14)}
    }
   }else if(key==='ninho'){
    for(let i=0;i<5;i++)cyl(stat,i%2?'#b95420':'#ed9e29',0,.12+i*.25,0,1.21-i*.07,.25)
    ring(stat,'#ffdb7b',0,1.26,0,.82)
    E(stat,ink,0,.58,-1,.27,.25,.13)
   }else if(key==='folha'){E(stat,'#49a83c',x,.83,z,1.24,.18,1.78,0,.45);cyl(stat,'#426e2c',x,.4,z,.12,.8)}
   else if(key==='pedra'){B(stone,'#87868d',0,0,0,.62,.57,.62);B(stone,silver,0,.29,0,.43,.03,.43)}
   else{
    bloom(stat,x,z,1.64,({amarela:'#ffcb27',rosa:'#f0569a',azul:'#72a8fa'})[key],1.5)
    flower[key]=ring(root,lime,x,1.91,z,1.22)
   }
   if(k<5||key==='ninho'||key==='arvore'||key==='canteiro'||key==='folha'||key==='amarela'||key==='rosa')label(root,key,x,key==='arvore'?5:2.55,z,1.65)
  }
  if(k>=5){
   const honey=group(root,1.76,.3,.15);gardenFX.honey=honey
   cyl(honey,gold,0,.42,0,.49,1);cyl(honey,white,0,.96,0,.53,.14)
   const comb=group(root,-1.7,.43,.48)
   for(let i=0;i<5;i++){
    const c=group(comb,(i%3)*.67-.67+(i>2?.33:0),i>2?.95:.39,0);brood.push(c)
    for(let a=0;a<6;a++){const t=a*pi/3;B(c,'#ffbd39',sin(t)*.32,cos(t)*.32,0,.42,.082,.25,0,0,-t)}
    cyl(c,'#ca6615',0,0,0,.305,.16,pi/2)
   }
   gardenFX.food=group(root,-4,.28,6)
   for(let j=0;j<20;j++)R(gardenFX.food,'#56341c',range(-1,1),.025,range(-1,1),.31,.25,.31)
   const treelet=group(root,-4,.26,6);gardenFX.tree=treelet
   cyl(treelet,'#73492d',0,1.4,0,.18,2.8)
   for(let j=0;j<9;j++)R(treelet,j%2?'#6dab39':'#a7d444',cos(j)*.63,2.56+.45*sin(j*3.7),sin(j)*.63,.84,.82,.84)
   gardenFX.nectar=E(actor,gold,0,-.44,.12,.27,.32,.27)
  }
  E(actor,'#ee9a14',0,0,-.29,.43,.42,.72)
  for(let z of [-.76,-.43,-.08]){const r=.437*Math.sqrt(1-((z+.29)/.72)**2);E(actor,ink,0,0,z,r*1.015,r*1.015,.16)}
  obj(actor,'cone',ink,0,0,-1.07,.105,.34,.105,-pi/2)
  E(actor,'#f4b429',0,.045,.25,.44,.44,.44)
  E(actor,'#ffc634',0,.12,.65,.51,.45,.4)
  for(let side of [-1,1]){
   E(actor,ink,side*.313,.19,.887,.178,.226,.154)
   E(actor,ice,side*.32,.22,1.01,.081,.124,.039)
   E(actor,white,side*.34,.27,1.046,.029,.04,.015)
   rod(actor,ink,[side*.15,.44,.7],[side*.32,.79,.78],.023)
   E(actor,ink,side*.32,.79,.78,.075,.075,.075)
   for(let j=0;j<2;j++){
    const g=group(actor,side*.15,.32,.1-j*.18);g.userData.side=side;wings.push(g)
    g.rotation.y=side*(j?.79:.19)
    const w=j?.85:1.32
    E(g,glass,side*w*.56,0,0,w*.56,.044,w*.22)
    for(let q=0;q<16;q++){
     const edge=a=>[side*w*.56*(1+cos(a)),0,w*.22*sin(a)]
     rod(g,'#caece8',edge(q*pi/8),edge((q+1)*pi/8),.015)
    }
    for(let a of [-1,0,1])rod(g,'#b2e0dc',[0,0,0],[side*w,0,a*w*.124],.012)
   }
   for(let j=-1;j<=1;j++){
    const g=group(actor,side*.24,-.21,j*.27);legs.push(g)
    const joint=[side*.32,-.18,j*.14]
    rod(g,ink,[0,0,0],joint,.046);E(g,gold,...joint,.07,.07,.07)
    rod(g,ink,joint,[side*.29,-.48,j*.22],.039);E(g,ink,side*.29,-.48,j*.22,.086,.048,.1)
   }
  }
  for(let j=-1;j<=1;j++)E(ant,j===0?ink:'#b85727',0,0,j*.52,j===0?.27:.37,.33,.41)
  E(bird,'#1678a9',0,0,0,.44,.52,.79);E(bird,'#f6cf77',0,-.14,.22,.399,.44,.61)
  E(bird,'#225a95',0,.36,.56,.47,.45,.47);obj(bird,'cone',gold,0,.31,1.13,.21,.66,.21,pi/2)
  for(let a of [-1,1]){
   E(ant,ice,a*.19,.08,.84,.09,.105,.08);rod(ant,ink,[a*.13,.22,.65],[a*.44,.65,.95],.035)
   E(bird,white,a*.28,.43,.87,.115,.15,.12);E(bird,ink,a*.29,.43,.956,.072,.094,.08)
   const w=group(bird,a*.31,.13,0);birdWings.push(w)
   for(let j=0;j<6;j++)E(w,j%2?'#41b7ce':'#207aa4',a*(.64-.045*j),0,.3-j*.18,.82-j*.04,.08,.14,0,a*.24)
   for(let j=-1;j<=1;j++){
    const g=group(ant,a*.19,0,j*.26);antLegs.push(g)
    rod(g,ink,[0,0,0],[a*.42,.17,j*.22],.05);rod(g,'#de8231',[a*.42,.17,j*.22],[a*.56,-.48,j*.34],.044)
    E(g,ink,a*.56,-.48,j*.34,.08,.072,.094)
   }
  }
  E(bird,'#254680',0,.1,-.92,.29,.09,.62,.27)
  gardenFX.leaf=E(ant,'#9ed645',0,.6,0,.51,.066,.81,.35,.47)
  gardenFX.seed=E(bird,gold,0,.16,1.27,.19,.24,.17)
  for(let i=0;i<60;i++)trails.push(E(root,'!#fff4a8',range(-6,6),range(1,5),range(-2,14),.028,.028,.028))
 }
 // Agrupa vegetação e arquitetura em lotes de desenho por geometria e material.
 function instance(dest,type,material,items){
  const mesh=new T.InstancedMesh(type==="orb"&&items.length>30?geo.bud:geo[type],material,items.length)
  items.forEach((o,i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
  mesh.castShadow=!material.isMeshBasicMaterial;mesh.receiveShadow=true;dest.add(mesh)
 }
 for(const {type,material,items} of batch.values())instance(stat,type,material,items)
 batch.clear()
 for(const rows of props){
  const buckets=new Map()
  for(const stalk of rows.children)for(const part of stalk.children){
   const type=part.geometry===geo.box?'box':'orb',material=part.material,key=type+material.uuid
   if(!buckets.has(key))buckets.set(key,{type,material,items:[]})
   part.position.add(stalk.position);buckets.get(key).items.push(part)
  }
  rows.clear();for(const b of buckets.values())instance(rows,b.type,b.material,b.items)
 }
 const origin=new V(),focus=new V(),goal=new V(),offset=new V()
 let yaw=[.30,2.38,.49,2.35][m],pitch=[.67,.27,.64,.2][m],dist=[14.8,6.2,26,6.4][m],view='auto',drag,first=true,time=0
 const reset=mode=>{view=mode;first=true;yaw=[.30,2.38,.49,2.35][m];pitch=[.67,.27,.64,.2][m];dist=[14.8,6.2,26,6.4][m];if(mode==='top'){pitch=1.51;yaw=0;dist=m===2?24:26}if(mode==='follow'){yaw=2.8;dist=[7,5.2,18,4.4][m];pitch=m===2?.55:.33}}
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(!drag)return;view='free';yaw-=(e.clientX-drag[0])*.009;pitch=Math.min(1.54,Math.max(.06,pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY]}
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null
 canvas.onwheel=e=>{e.preventDefault();dist=Math.min(48,Math.max(2.4,dist*Math.exp(e.deltaY*.001)))}
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
 const mix=(a,b,t)=>a+(b-a)*t
 function draw(prev,f,t,dt){
  time+=dt
  const s=f?.s||prev,fn=f?.fn||'',v=f?.v,u=t*t*(3-2*t)
  let x=mix(prev.x,s.x,u),z=mix(prev.z,s.z,u),y=mix(prev.y,s.y,u),angle=m===3?prev.a+Math.atan2(sin(s.a-prev.a),cos(s.a-prev.a))*Math.min(1,u*3):mix(prev.a,s.a,u)
  beam.visible=enemy.visible=shot.visible=scanner.visible=stone.visible=false
  if(!m){
   motors[1-s.drone].position.set((1-s.drone)*2,.85,0)
   const drone=motors[s.drone]
   drone.position.set(x,.85+y+.05*sin(time*3),z)
   drone.rotation.z=(prev.x-s.x)*.016*sin(t*pi);drone.rotation.x=(s.z-prev.z)*.016*sin(t*pi)
   if(fn==='trocar')drone.position.set(s.x,.85,0)
   for(const q of wheels)q.rotation.y=time*(y?33:8)
   props.forEach((g,i)=>{
    const scale=a=>a.cut.includes(i+1)?.04:a.growth[i]===0?.001:a.growth[i]===5?.22:a.growth[i]===50?.7:a.growth[i]===95?1.38:1
    g.scale.y=mix(scale(prev),scale(s),u)
    const value=s.cut.includes(i+1)?-1:s.growth[i]
    signs[i].forEach((p,j)=>p.visible=j===[fields[i][2],0,5,50,95,-1].indexOf(value))
   })
   tanks.forEach((g,i)=>g.visible=i<s.water)
   waterDrops.forEach((g,i)=>{g.visible=fn==='regar';const b=(i/36+time*1.45)%1;g.position.set(x+cos(i*13)*b*2.6,(y+.45)*(1-b)+.2,z+sin(i*13)*b*2.6)})
   cargo.visible=s.loads[s.drone]>0;cargo.position.copy(drone.position);cargo.position.y-=.42
   if(['escanear','colher'].includes(fn)){
    beam.visible=true;beam.position.set(x,1.1+y/2,z);beam.scale.set(1.15,y-.15,1.15)
    scanner.visible=true;scanner.position.set(x,1.29,z);scanner.scale.setScalar(.7+u)
   }
   origin.set(x,1+y,-z)
  }else if(m===1){
   if(f?.impulse){const sec=f.duration*t;y=Math.max(0,f.impulse*sec-1.855*sec*sec);x=mix(prev.x,s.x,t);z=mix(prev.z,s.z,t)}
   tracker.position.set(x,.022,z);tracker.visible=k!==2||z<3.5||z>6.5;actor.position.set(x,y,z);actor.rotation.y=angle;actor.rotation.x=f?.impulse?-.17*sin(t*tau):0
   wheels.forEach(q=>q.rotation.x=(x+z)*3)
   head.rotation.y=fn==='medir'?sin(t*tau)*.81:sin(time)*.14
   arm.rotation.x=fn==='coletar'?sin(t*pi)*1.11:0
   beacons.forEach((q,i)=>q.visible=!s.samples.includes(i))
   if(k===4)art.forEach(a=>a.visible=!s.clean)
   if(k===5){art[0].visible=s.ice;art[0].position.y=fn==='perfurar'?u:1}
   if(k===6)art.forEach((a,i)=>{a.visible=i<s.relays.length;a.scale.y=fn==='baliza'&&i===s.relays.length-1?.01+u:1})
   if(fn==='transmitir'||fn==='carregar'||fn==='analisar'){scanner.visible=true;scanner.position.set(x,.4+u*2.5,z);scanner.scale.setScalar(1+u)}
   if(fn==='medir'){scanner.visible=true;scanner.position.set(x+sin(angle)*u*3,.23,z+cos(angle)*u*3);scanner.scale.setScalar(.66)}
   origin.set(x,1+y,-z)
  }else if(m===2){
  cars.forEach((car,i)=>{
    const v=((time*2.2+i*7)%56)-28
    car.position.set(i%2?v:i%4===0?7.47:-7.47,.05,i%2?i%4===1?-7.47:7.47:v)
    car.rotation.y=i%2?pi/2:0
   })
   for(let i=1;i<=9;i++){
    const b=buildings[i],kind=t<.74&&fn==='ataque'?prev.lots[i]:s.lots[i]
    if(kind&&b.kind!==kind)actor.userData.build(i,kind)
    b.g.visible=!!kind;b.tag.visible=!kind
    b.g.scale.y=fn!=='ataque'&&i===v?Math.max(.001,u):1
   }
   art.forEach(o=>o.visible=false)
   if(fn==='ataque'){
    const [a,b]=xy(v)
    enemy.visible=t<.78;enemy.position.set(a+10*(1-t/.78),8-3*t,b-10*(1-t/.78))
    if(f.kind){
     enemy.visible=false
     if(f.kind==='enxame')for(let j=0;j<6;j++){art[j].visible=t<.8;art[j].position.copy(enemy.position);art[j].position.x+=sin(j*1.05)*1.35;art[j].position.z+=cos(j*1.05)*1.35}
     if(f.kind==='blindado'){art[6].visible=t<.82;enemy.position.set(a,.3,b-10+12*t);art[6].position.copy(enemy.position)}
     if(f.kind==='raio'){const point=f.def&&t>.52?xy(f.def):[a,b];art[7].visible=t<.93;art[7].position.set(point[0],1,point[1]);enemy.position.set(a,10,b)}
    }
    if(f.def&&t>.42&&t<.78){
     const [dx,dz]=xy(f.def),start=new V(dx,2,dz),delta=enemy.position.clone().sub(start)
     shot.visible=true;shot.position.copy(start).addScaledVector(delta,.5);shot.scale.y=delta.length();shot.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize())
    }
    if(t>.74){scanner.visible=true;scanner.position.set(a,5,b);scanner.scale.setScalar((t-.74)*10)}
   }
   if(f?.path&&t<1){const [dx,dz]=xy(f.path[Math.floor(t*f.path.length)]);scanner.visible=true;scanner.position.set(dx,.52,dz)}
   origin.set(0,1,0)
  }else{
   if(fn==='buscar'){const fly=Math.max(0,(t-.18)/.82);x=mix(prev.x,s.x,fly*fly*(3-2*fly));z=mix(prev.z,s.z,fly*fly*(3-2*fly))}
   const level={folha:1.77,ninho:1.99,pedra:1,amarela:2.35,rosa:2.35,azul:2.35}
   y=mix(prev.y?prev.y+1:level[prev.place]||.8,s.y?s.y+1:level[s.place]||.8,u)
   if(fn==='pegar'||fn==='polinizar')y-=sin(pi*t)*(fn==='pegar'?1.86:.56)
   if(fn==='soltar')y-=sin(pi*t)*.78
   actor.position.set(x,y+.05*sin(time*4),z);actor.rotation.y=angle;actor.rotation.x=.13*sin(pi*t)
   wings.forEach(g=>g.rotation.z=g.userData.side*(.27+sin(time*tau*(s.wings||.6))*(s.wings ? .63 : .09)))
   legs.forEach((g,i)=>{g.rotation.z=g.position.x*(i<s.legs?sin(time*6+i)*.46:2.5);g.scale.y=i<s.legs?1:.48;g.visible=i<s.legs||k===0})
   stone.visible=true
   if(fn==='soltar')stone.position.set(u*1.38,mix(y-.91,.32,u),z)
   else if(s.cargo&&!(fn==='pegar'&&t<.5))stone.position.set(x,y-.91,z)
   else stone.position.set(...(s.dropped?[1.38,.32,0]:[3,.32,4]))
   if(fn==='visao'){scanner.visible=true;scanner.position.set(x,.4,z);scanner.scale.setScalar(.4+s.sight*u*.68)}
   for(const key in flower)flower[key].visible=s.bloom.includes(key)
   trails.forEach((q,i)=>q.position.y+=sin(time+i)*dt*.25)
   actor.visible=s.species==='abelha';ant.visible=s.species==='formiga';bird.visible=s.species==='ave'
   if(fn==='agente'){x=0;z=0}
   if(k>=5){
    gardenFX.honey.visible=!!s.honey;gardenFX.nectar.visible=!!s.nectar.length
    gardenFX.tree.visible=s.tree;gardenFX.tree.scale.setScalar(fn==='plantar'?.01+u:1)
    gardenFX.food.visible=s.soilFood
    brood.forEach((q,i)=>{q.visible=i===0||i===2||s.cells.includes(i+1);q.scale.setScalar((fn==='reparar'||fn==='construir')&&v===i+1?.03+u:1)})
   }
   if(ant.visible){y=.61;ant.position.set(x,y,z);ant.rotation.y=angle;antLegs.forEach((g,i)=>{g.visible=i<s.legs;g.rotation.x=sin(i*pi+time*9)*.55});gardenFX.leaf.visible=s.leaf}
   if(bird.visible){bird.position.set(x,y,z);bird.rotation.y=angle;birdWings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.42+sin(time*s.wings*2)*.7));gardenFX.seed.visible=s.seed}
   origin.set(x,y-.21,-z)
  }
  let a=yaw
  if(view==='top')goal.set(0,.7,m===2?0:-5)
  else if(view==='auto'&&m===0)goal.set(x*.55,1.2+y*.56,-z*.61-3.75)
  else if(m===2&&view==='follow'&&v){const [px,pz]=xy(v);goal.set(px*.55,2,-pz*.55)}
  else goal.copy(origin)
  if(view==='follow'&&m!==2)a=angle
  if(view==='auto'&&(m===1||m===3)&&f)a=angle+(m===3?1.18:.64)
  if((m===1||m===3)&&view!=='top'&&view!=='free'){
   const dest=cam.userData.orbit??a
   a=dest+Math.atan2(sin(a-dest),cos(a-dest))*(1-Math.exp(-dt*6))
   cam.userData.orbit=a
  }
  const radius=dist*(cam.aspect<.93?1.15:1)
  offset.set(-sin(a)*cos(pitch),sin(pitch),cos(a)*cos(pitch)).multiplyScalar(radius)
  const rate=first?1:1-Math.exp(-dt*10)
  focus.lerp(goal,rate);cam.position.lerp(offset.add(goal),rate);cam.lookAt(focus);dome.position.copy(cam.position);first=false
  cam.updateMatrixWorld()
  const projected=new V()
  for(const {sprite,w} of labels){
   sprite.getWorldPosition(projected)
   const distance=projected.distanceTo(cam.position)
   projected.project(cam)
   const onScreen=projected.z>0&&projected.z<1&&Math.abs(projected.x)<.89&&Math.abs(projected.y)<.79
   const block=m!==2&&view!=='top'&&Math.abs(projected.x)<.36&&Math.abs(projected.y)<.45
   sprite.material.opacity=onScreen&&!block&&distance>2.1?1:0
   const size=Math.min(w*1.85,distance*(m===2?.095:.128))
   sprite.scale.set(size,size*.375,1)
  }
  renderer.render(scene,cam)
  report(renderer.info.render.triangles)
 }
 function dispose(){
  observer.disconnect()
  canvas.onwheel=canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null
  const materials=new Set(mats.values())
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.material)materials.add(o.material)})
  for(const a of materials){a.map?.dispose();a.dispose()}
  for(const g of Object.values(geo))g.dispose()
  dome.geometry.dispose();sun.shadow.dispose();renderer.resetState();const gl=renderer.getContext();gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);renderer.dispose()
 }
 return {draw,reset,dispose}
}
window.RipScene=create
})()
