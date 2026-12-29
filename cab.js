/* Driver's desk and laminated glass, built in metres in a separate near pass.
   All graphics and surface maps are generated locally. No physics is updated here. */
function buildCab(T,renderer){
 const interior=new T.Scene(),eye=new T.PerspectiveCamera(68,1.9,.024,5),desk=new T.Group();
 interior.add(desk);
 const sun=new T.DirectionalLight(0xffe2b6,3.1),sky=new T.HemisphereLight(0xeaf7ff,0x778891,1.92);
 const rim=new T.DirectionalLight(0xa3d8ff,1.35);
 sun.position.set(-2.8,3.9,-1.2);rim.position.set(3.1,1.8,2);interior.add(sun,sky,rim);
 const pi=Math.PI,tau=2*pi,clamp=n=>Math.max(0,Math.min(1,n)),fixed=new Map(),geos=new Map(),moving=[];
 const mat=(color,spec=0x223139,shininess=27)=>new T.MeshPhongMaterial({color,specular:spec,shininess});
 const on=color=>new T.MeshBasicMaterial({color});
 const gasket=mat(0x10171a,0x0a1116,14),metal=mat(0x879598,0xadc2c8,84),chrome=mat(0x9eacac,0xd0dfef,95);
 const enamel=mat(0x56716e,0x243637,18),housing=mat(0x2f4145,0x354449,34),edge=mat(0x19282a,0x222a2d,18),pale=mat(0xadafa2,0x495556,17);
 const grip=mat(0x152023,0x334141,22),red=mat(0xaf3520,0x744b3d,38);
 const luminous=on(0xffbf63),jade=on(0x64ffd9),safety=on(0xff844b),panelLights=[];
 function group(x=0,y=0,z=0,parent=desk){const p=new T.Group();parent.add(p);p.position.set(x,y,z);return p}
 function geo(key,build){if(!geos.has(key))geos.set(key,build());return geos.get(key)}
 function part(g,m,x,y,z,parent=desk){
  if(typeof m==='number'){if(!fixed.has(m))fixed.set(m,mat(m));m=fixed.get(m)}
  const a=new T.Mesh(g,m);a.position.set(x,y,z);parent.add(a);return a
 }
 const square=new T.BoxGeometry(),movingGroups=new Set();
 function box(m,x,y,z,w,h,d,parent,angle=0){const a=part(square,m,x,y,z,parent);a.scale.set(w,h,d);a.rotation.z=angle;return a}
 // Rounded castings. Radius and bevel are in physical units, independent of aspect.
 function casting(m,x,y,z,w,h,d,r,parent){
  const geoKey=[w,h,d,r].join('/');
  const g=geo(geoKey,()=>{
   const e=Math.min(.0045,d*.21,r*.33),l=w*.5-e,b=h*.5-e,u=Math.min(r-e,l,b);
   const s=new T.Shape();
   s.moveTo(-l+u,b);s.lineTo(l-u,b);s.quadraticCurveTo(l,b,l,b-u);s.lineTo(l,-b+u);s.quadraticCurveTo(l,-b,l-u,-b);
   s.lineTo(-l+u,-b);s.quadraticCurveTo(-l,-b,-l,-b+u);s.lineTo(-l,b-u);s.quadraticCurveTo(-l,b,-l+u,b);
   return new T.ExtrudeGeometry(s,{depth:d-2*e,bevelEnabled:true,bevelSegments:2,bevelSize:e,bevelThickness:e,curveSegments:4}).translate(0,0,-d*.5+e)
  });
  return part(g,m,x,y,z,parent)
 }
 function disc(m,x,y,z,r,d,parent,n=28){
  let o=part(geo('c'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,x,y,z,parent);o.scale.set(r,d,r);o.rotation.x=pi/2;return o
 }
 function ring(m,x,y,z,r,t,parent){
  return part(geo('t'+r+','+t,()=>new T.TorusGeometry(r,t,7,56)),m,x,y,z,parent)
 }
 function bolt(x,y,z,parent){
  disc(gasket,x,y,z,.0059,.002,parent,12);disc(metal,x,y,z+.0012,.0048,.0017,parent,12);
  box(edge,x,y,z+.0023,.006,.0013,.0009,parent,9*x+16*y)
 }
 function corners(w,h,z,parent){for(let i of [-1,1])for(let j of [-1,1])bolt(i*w,j*h,z,parent)}
 function text(g,s,x,y,n,color='#e5eee4',align='center',weight=600){
  g.font=weight+' '+n+'px Arial,"PingFang SC","Microsoft YaHei",sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y)
 }
 function gradient(g,x,y,X,Y,stops){let f=g.createLinearGradient(x,y,X,Y);for(let s of stops)f.addColorStop(...s);return f}
 function stamp(x,y,z,w,h,pw,ph,fn,parent,dynamic=false){
  let c=document.createElement('canvas');c.width=pw;c.height=ph;const g=c.getContext('2d');
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
  const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false});
  if(dynamic){t.generateMipmaps=false;t.minFilter=T.LinearFilter;moving.push(q=>{fn(g,pw,ph,q);t.needsUpdate=true})}else fn(g,pw,ph);
  return part(new T.PlaneGeometry(w,h),m,x,y,z,parent)
 }
 let seed=718;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function mottling(g,w,h,n){
  for(let j=0;j<n;j++){
   g.fillStyle=j&1?'#ebf7ff19':'#03070729';g.fillRect(random()*w,random()*h,random()*2.3,.8)
  }
 }
 // Face of the instrument binnacle. Narrow seals and a cast lip sit ahead of the glass sill.
 casting(edge,0,-.608,-1.12,4.95,.759,.229,.035);
 casting(enamel,0,-.483,-1.017,4.9,.466,.171,.033);
 casting(pale,0,-.249,-1.13,4.96,.057,.26,.019);
 casting(gasket,0,-.238,-1.116,4.98,.025,.25,.009);
 casting(0x273938,0,-.264,-1.02,4.96,.056,.223,.017);
 casting(housing,0,-.276,-.945,4.97,.029,.153,.011);
 box(metal,0,-.288,-.871,4.93,.003,.006);
 casting(0x2a3c40,0,-.699,-.83,4.95,.245,.47,.052);
 const painted=stamp(0,-.469,-.929,3.52,.402,2048,256,(g,w,h)=>{
  g.fillStyle=gradient(g,0,0,0,h,[[0,'#091111'],[.11,'#2a3939'],[.38,'#5c716d'],[.82,'#3f5250'],[1,'#162a2d']]);g.fillRect(0,0,w,h);
  mottling(g,w,h,54000);
  g.fillStyle=gradient(g,0,0,w,0,[[0,'#030d10bd'],[.32,'#1420220d'],[.69,'#0c2d3310'],[1,'#040b109f']]);g.fillRect(0,0,w,h)
 });
 painted.renderOrder=-3;panelLights.push(painted.material);
 // Windscreen surround, sunblind cassette, left and right door reveals.
 casting(edge,0,.815,-1.176,4.94,.372,.238,.037);
 casting(0x7c8c88,0,.668,-1.056,4.93,.058,.083,.015);
 casting(gasket,0,.634,-1.105,4.91,.047,.089,.013);
 casting(0x435357,-.17,.632,-1.015,1.704,.052,.086,.014);
 box(0x9dadab,-.17,.627,-.963,1.684,.004,.008);
 for(let i of [-1,1])casting(edge,-.17+i*.834,.627,-.98,.048,.067,.051,.009);
 for(let [x,angle] of [[-1.104,-.131],[.803,.087],[1.744,.245],[-1.904,-.25]]){
  let frame=group(x,.193,-1.176);frame.rotation.z=angle;
  casting(pale,0,0,0,.151,1.161,.189,.028,frame);
  for(let d of [-1,1]){
   casting(gasket,d*.083,0,-.035,.032,1.18,.093,.012,frame);
   box(0x465453,d*.063,0,.092,.006,1.141,.012,frame)
  }
  casting(0x73817e,0,0,.096,.115,1.19,.029,.012,frame);
  casting(0x465558,0,0,.117,.089,1.16,.018,.008,frame);
  for(let j=-2;j<=2;j++)bolt(0,.185*j,.127,frame);
  for(let j=-1;j<=1;j++)box(0x657675,j*.009,.291,.128,.004,.07,.002,frame);
  let hand=group(.006,-.227,.145,frame);
  for(let j of [-1,1])casting(gasket,0,j*.091,.009,.027,.036,.071,.008,hand);
  casting(metal,0,0,.043,.016,.202,.021,.007,hand)
 }
 // Laminated glass with faint interior reflections and dust, away from the driver's sightline.
 const veil=stamp(0,.195,-1.268,4.7,1.12,1536,368,(g,w,h)=>{
  g.fillStyle=gradient(g,0,0,0,h,[[0,'#092933d0'],[.22,'#1236403b'],[.53,'#bde5f606'],[.8,'#accdb109'],[1,'#e0edff48']]);g.fillRect(0,0,w,h);
  g.fillStyle='#dceef10f';g.transform(1,0,-.39,1,80,0);for(let x of [86,205,310,1099,1245,1283]){g.fillRect(x,0,29,h);g.fillRect(x+33,0,5,h)}
  g.setTransform(1,0,0,1,0,0);g.strokeStyle='#c6e3e71a';g.lineWidth=2;
  for(let x of [614,922]){g.beginPath();g.arc(x,333,48,3.43,5.91);g.stroke()}
  g.fillStyle='#d6f3ff0a';g.fillRect(693,287,150,49);mottling(g,w,h,920)
 });
 veil.renderOrder=-1;
 // Synchronized rain on the outer pane. Each bead carries a varying refraction,
 // a light rim and a dark base. Analytic sweep age clears only the blade's path.
 const rainMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:{value:0},warm:{value:0}},
  vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:[
   'varying vec2 p; uniform float clock; uniform float warm;',
   'float hash(vec2 v){vec3 h=fract(v.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}',
   'vec2 layer(vec2 pos,float density,float time){',
   ' vec2 a=pos*density;vec2 id=floor(a),st=fract(a);float seed=hash(id);float age=fract(seed+time*(.18+.33*seed));',
   ' vec2 center=vec2(.23+.54*hash(id+18.37),.72-.31*seed-.21*age*age);',
   ' center.y=clamp(center.y+.33*(hash(id+44.)-.5),.18,.84);',
   ' float radius=(.036+.118*hash(id+82.93))*(.72+.28*age);',
   ' vec2 v=(st-center)/radius;v.y*=.79-.21*seed;float r=length(v);',
   ' float inside=(1.-smoothstep(.77,1.13,r))*smoothstep(0.,.09,age)*(1.-smoothstep(.86,1.,age));',
   ' float light=.23+.74*smoothstep(-.15,.7,-v.y)+1.1*(1.-smoothstep(.07,.34,length(v-vec2(-.21,.42))));',
   ' return vec2(light,inside);}',
   'void main(){vec2 delta=p-vec2(-.099,-.285);float r=length(delta);float a=atan(delta.y,delta.x);',
   ' float phase=fract(clock*.62);float sector=acos(clamp((a-1.67)/1.245,-1.,1.))/6.2831853;',
   ' float elapsed=min(fract(phase-sector),fract(phase+sector));',
   ' float swept=smoothstep(.147,.163,r)*(1.-smoothstep(.82,.833,r))*step(.425,a)*step(a,2.915);',
   ' vec2 b=layer(mat2(.962,.272,-.272,.962)*p,18.,clock);vec2 s=layer(p+vec2(.24,.16),39.,clock);',
   ' float drop=max(b.y,s.y*.79);float tone=mix(s.x,b.x,step(s.y*.79,b.y));',
   ' float wet=mix(1.,smoothstep(.02,.96,elapsed)*.82,swept);',
   ' float edge=1.-smoothstep(.002,.006,abs(r-.831));',
   ' gl_FragColor=vec4(mix(vec3(.83,.94,1.),vec3(1.,.83,.64),warm)*tone,wet*(drop*.75+.05)+edge*.115*swept);',
   '#include <colorspace_fragment>',
   '}'
  ].join('\n')
 });
 const drops=part(new T.PlaneGeometry(4.7,2.24),rainMat,0,0,-1.214);
 drops.renderOrder=1;
 const arm=group(-.099,-.285,-1.202);
 // On the glass the bar covers a radial annulus, the same one used by the clearing function.
 box(gasket,.225,0,0,.45,.019,.014,arm);
 box(0x3b454b,.208,.003,.008,.419,.004,.004,arm);
 box(gasket,.23,.021,.003,.46,.008,.008,arm);
 disc(gasket,.449,0,.003,.022,.026,arm);disc(metal,.449,0,.018,.009,.004,arm);
 box(gasket,.49,0,-.008,.67,.014,.008,arm);
 for(let d of [-1,1]){
  box(edge,.456+d*.111,.008,-.003,.23,.008,.009,arm,-d*.068);
  for(let e of [-1,1])box(edge,.456+d*.185+e*.035,.006,-.004,.085,.007,.008,arm,-e*.16)
 }
 // Backlit instruments with separate shadow hands and spun metal bezel.
 function analog(cx,title,max,color,get,n){
  let a=group(cx,-.411,-.867),r=.123;
  casting(gasket,0,0,-.041,.319,.314,.074,.024,a);
  casting(edge,0,0,-.008,.313,.31,.036,.02,a);
  casting(0x44575a,0,0,.008,.303,.3,.016,.014,a);
  corners(.132,.131,.017,a);
  disc(gasket,0,0,.022,r+.013,.021,a,64);
  ring(chrome,0,0,.031,r+.006,.005,a);ring(edge,0,0,.035,r+.001,.004,a);
  const panel=stamp(0,0,.037,.242,.242,512,512,(g,w,h)=>{
   let bg=g.createRadialGradient(246,298,80,256,256,254);
   bg.addColorStop(0,'#263237');bg.addColorStop(.68,'#182124');bg.addColorStop(.93,'#141c1d');bg.addColorStop(1,'#020404');
   g.fillStyle=bg;g.beginPath();g.arc(256,256,256,0,tau);g.fill();
   for(let i=0;i<=n*5;i++){
    let angle=(135+270*i/(n*5))*pi/180,co=Math.cos(angle),si=Math.sin(angle),big=i%5===0;
    g.strokeStyle='#fbf8db';g.lineWidth=big?6:2.5;g.beginPath();g.moveTo(256+co*233,256+si*233);g.lineTo(256+co*(big?202:218),256+si*(big?202:218));g.stroke();
    if(big)text(g,Math.round(i*max/(n*5)),256+co*163,256+si*163,33,'#f0f1da')
   }
   text(g,title,256,170,28,'#b8ceca');text(g,max===120?'km/h':'kPa',256,352,32,'#d7e2d0');
   if(max===120){
    g.strokeStyle='#ed8656';g.lineWidth=7;g.beginPath();g.arc(256,256,242,pi*1.75,pi*2.25);g.stroke()
   }
   g.fillStyle=gradient(g,0,0,120,365,[[0,'#eef9ff38'],[.65,'#efffff09'],[1,'#efffff00']]);
   g.beginPath();g.arc(256,256,250,pi*1.02,pi*1.88);g.lineTo(137,283);g.fill()
  },a);
  panelLights.push(panel.material);
  let hand=group(0,0,.046,a);movingGroups.add(hand);
  box(gasket,.043,-.003,-.004,.13,.009,.004,hand);
  box(color,.043,0,0,.13,.006,.004,hand);box(gasket,-.022,0,.001,.03,.014,.005,hand);
  disc(gasket,0,0,.049,.017,.01,a);ring(metal,0,0,.057,.011,.0022,a);disc(edge,0,0,.057,.01,.006,a);
  moving.push(q=>hand.rotation.z=(-135-270*clamp(get(q)/max))*pi/180)
 }
 analog(-.387,'速度',120,safety,q=>q.v,12);analog(.387,'列尾管压',800,luminous,q=>q.bp[217],8);
 // Driver display. Values come directly from the current frame.
 const main=group(0,-.411,-.869);
 casting(gasket,0,0,-.02,.45,.315,.105,.019,main);
 casting(0x34484b,0,0,.031,.445,.307,.031,.016,main);
 casting(gasket,0,.017,.048,.402,.241,.014,.01,main);
 corners(.207,.139,.048,main);
 stamp(0,.017,.058,.383,.226,680,400,(g,w,h,q)=>{
  g.fillStyle='#05141b';g.fillRect(0,0,w,h);
  g.fillStyle=gradient(g,0,0,w,0,[[0,'#17505a'],[1,'#0c373f']]);g.fillRect(0,0,w,56);
  text(g,'HXD1   牵引与制动',21,28,28,'#d4eff0','left');
  text(g,'主控   01',w-21,28,25,'#7be9c6','right');
  text(g,q.v.toFixed(1),168,158,110,'#eef8f2');
  text(g,'km/h',169,239,30,'#b4c7c9');
  g.fillStyle='#274148';g.fillRect(334,82,2,196);g.fillRect(20,300,640,3);
  for(let [i,t,v,clr] of [[0,'电制动',(q.level||0)+' 级','#ffd095'],[1,'尾管',Math.round(q.bp[217])+' kPa','#86ddff'],[2,'走行',Math.round(q.x)+' m','#efffff']]){
   text(g,t,369,111+i*71,30,'#aec6ca','left');text(g,v,656,111+i*71,34,clr,'right')
  }
  for(let i=0;i<38;i++){g.fillStyle=i<q.v/120*38?'#65d0b1':'#243c44';g.fillRect(20+i*17,322,13,28)}
  for(let i=0;i<=6;i++)text(g,i*20,29+i*103,375,18,'#a6c0bf');
  g.fillStyle=gradient(g,0,0,w,h,[[0,'#fff9d410'],[.48,'#d5ebff00'],[1,'#8dbcd20d']]);g.fillRect(0,0,w,h)
 },main,true);
 for(let i=0;i<9;i++){
  let x=(i-4)*.042;
  casting(gasket,x,-.119,.046,.04,.034,.014,.004,main);
  casting(i===8?0x1a6f69:0x4a5a5f,x,-.118,.054,.034,.028,.011,.004,main)
 }
 stamp(0,-.118,.061,.377,.026,740,52,(g,w,h)=>{
  ['F1','F2','F3','F4','F5','F6','◀','▶','↵'].forEach((k,i)=>text(g,k,40+i*82.5,26,22,'#f6fbf3'))
 },main);
 const handles={},mounts=[];
 for(let side of [-1,1]){
  const pair=group(side*.665,-.415,-.865);
  casting(gasket,0,0,-.034,.214,.309,.078,.026,pair);
  casting(housing,0,0,.005,.207,.305,.029,.019,pair);corners(.084,.132,.021,pair);
  casting(0x495658,0,-.004,.018,.181,.239,.022,.016,pair);
  casting(gasket,0,-.009,.026,.058,.222,.028,.015,pair);
  for(let i of [-1,1])casting(metal,.036*i,-.009,.028,.005,.188,.009,.002,pair);
  stamp(0,.004,.042,.194,.287,304,448,(g,w,h)=>{
   text(g,side>0?'空气制动':'电制动',152,23,27,'#f2eedd');
   let marks=side>0?1:10;
   for(let i=0;i<=marks;i++){
    let y=102+262*i/marks;
    text(g,side>0?['缓解','施闸'][i]:i,152-102*side,y,side>0?25:23,'#e7ece3');
    g.fillStyle='#cad7d4';g.fillRect(152+80*side,y-1.5,i%5?16:26,4)
   }
  },pair);
  const mount=group(0,.036,.031,pair),lever=group(0,0,0,mount);
  mounts.push({mount,side});movingGroups.add(lever);
  disc(gasket,0,0,.004,.025,.02,lever);
  disc(chrome,0,0,.069,.011,.137,lever,16);
  casting(grip,0,0,.132,.055,.035,.042,.012,lever);
  const handle=side>0?red:grip;
  // A cylinder is built along local Y. Rotate about Z so the end collars seat on local X.
  function axle(m,x,r,width){let c=disc(m,x,0,.152,r,width,lever,32);c.rotation.set(0,0,pi/2);return c}
  const leverGrip=axle(handle,0,.027,.119);
  handles[side>0?'air':'electric']=leverGrip;
  for(let i of [-1,1]){
   for(let j of [0,1,2]){
    axle(j===0?metal:handle,i*(.055-.0065*j),.0285,.003)
   }
   axle(gasket,i*.0605,.025,.007)
  }
  let old=-1;
  moving.push(q=>{
   let target=side>0?(q.air?.29:-.35):(-.35+.064*(q.level||0));
   let dt=q.t-old;lever.rotation.x=old<0||dt<=0||dt>.5?target:lever.rotation.x+(target-lever.rotation.x)*(1-Math.exp(-19*dt));old=q.t
  });
  // Auxiliary equipment is indicative only. No control logic is attached to the key caps.
  const bank=group(1.016*side,-.427,-.86);bank.rotation.y=-side*.18;
  casting(gasket,0,0,-.046,.464,.308,.097,.035,bank);
  casting(0x344749,0,0,0,.452,.299,.019,.027,bank);
  corners(.201,.129,.011,bank);
  const xp=side*.085;
  casting(gasket,xp,.029,.014,.223,.185,.031,.012,bank);
  stamp(xp,.029,.031,.208,.169,352,280,(g,w,h,q)=>{
   g.fillStyle='#081719';g.fillRect(0,0,w,h);
   g.fillStyle='#294747';g.fillRect(0,0,w,44);text(g,side>0?'制动缸压力  /  kPa':'机车轮周力  /  kN',16,23,23,'#e6f3ef','left');
   if(side>0){
    let vals=[1,108,110,217];vals.forEach((i,j)=>{
     text(g,(i+1)+' 号车',18,79+55*j,25,'#c4d7da','left');
     let v=q.bc[i];text(g,Math.round(v),327,79+55*j,27,'#79d3fa','right');
     g.fillStyle='#213949';g.fillRect(134,70+j*55,129,18);g.fillStyle='#50c0e3';g.fillRect(134,70+j*55,129*clamp(v/160),18)
    })
   }else{
    for(let j=0;j<2;j++){
     text(g,j?'从控':'首机',22,110+j*95,29,'#b6c9c8','left');
     text(g,Math.round(q.motor[j]),323,103+j*95,48,'#89eca5','right');
     g.fillStyle='#1b332e';g.fillRect(21,143+j*96,307,12);
     g.fillStyle='#53cb97';g.fillRect(21,143+j*96,307*clamp(Math.abs(q.motor[j])/480),12)
    }
   }
  },bank,true);
  for(let i=0;i<4;i++){
   const x=side*(.009+i*.051);
   casting(gasket,x,-.092,.013,.039,.043,.012,.007,bank);
   casting(i===3?red:edge,x,-.093,.025,.034,.033,.019,.005,bank);
   box(i===3?luminous:jade,x,-.082,.036,.017,.004,.003,bank)
  }
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const x=-side*(.077+j*.082),y=.086-i*.086;
   disc(gasket,x,y,.013,.035,.016,bank);ring(metal,x,y,.021,.029,.003,bank);
   disc(edge,x,y,.035,.024,.035,bank,16);box(0xe2decb,x,y+.012,.054,.003,.017,.002,bank)
  }
  casting(edge,1.404*side,-.424,-.817,.222,.261,.041,.026);
  for(let k=0;k<11;k++)casting(gasket,1.404*side,-.52+k*.019,-.795,.182,.011,.016,.004)
 }
 // Merge static repeated material/geometry pairs to minimise draw calls.
 desk.updateMatrixWorld(true);
 const buckets=new Map();
 function collect(p){
  if(p===arm||p.parent===arm)return;
  if(p.isMesh&&!p.material.transparent&&!movingGroups.has(p.parent)){
   const key=p.geometry.uuid+' '+p.material.uuid;
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(p)
  }
  for(let c of p.children)collect(c)
 }
 collect(desk);
 for(let list of buckets.values())if(list.length>1){
  const inst=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
  for(let i=0;i<list.length;i++){inst.setMatrixAt(i,list[i].matrixWorld);list[i].removeFromParent()}
  inst.instanceMatrix.needsUpdate=true;desk.add(inst)
 }
 // Pointer hits use the projected 3D grip centres, including lens, yaw and cab sway.
 // All requests go through the existing desk buttons. The handles indicate executed commands.
 const canvas=renderer.domElement,probe=new T.Vector3();
 let drag=null,tip=null;
 function available(){
  return window.lab?.current&&document.body.classList.contains('incab')&&!window.lab.state.ended&&
    !window.lab.state.failed&&document.getElementById('loadingDrive')?.hidden!==false
 }
 canvas.railCabHandles=()=>{
  const rect=canvas.getBoundingClientRect(),ret={};
  for(const [key,handle] of Object.entries(handles)){
   probe.setFromMatrixPosition(handle.matrixWorld).project(eye);
   const x=rect.left+(probe.x+1)*.5*rect.width,y=rect.top+(1-probe.y)*.5*rect.height;
   ret[key]={x,y,travel:Math.max(46,rect.height*.13),rx:Math.max(21,rect.height*.094),ry:Math.max(16,rect.height*.047)}
  }
  return ret
 };
 function hit(e){
  if(!available())return null;
  for(const [name,g] of Object.entries(canvas.railCabHandles())){
   if(Math.abs(e.clientX-g.x)<=g.rx&&Math.abs(e.clientY-g.y)<=g.ry)return {name,...g}
  }
 }
 function indicate(e,msg){
  if(!tip){
   tip=document.createElement('div');
   tip.style.cssText='position:fixed;pointer-events:none;color:#e7f8fe;background:#081722f2;border:1px solid #86dcca7a;border-radius:7px;box-shadow:0 4px 12px #001c2880;padding:6px 11px;font:600 12px system-ui;z-index:90;white-space:nowrap;transform:translate(-50%,-100%)';
   document.body.appendChild(tip)
  }
  tip.textContent=msg;tip.style.left=Math.max(78,Math.min(innerWidth-78,e.clientX))+'px';tip.style.top=Math.max(38,e.clientY-34)+'px';tip.hidden=false
 }
 function clearDrag(){
  if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
  drag=null;canvas.style.cursor='';if(tip)tip.hidden=true
 }
 function pointer(e){e.preventDefault();e.stopImmediatePropagation()}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  let h=hit(e);if(!h)return;
  pointer(e);canvas.setPointerCapture(e.pointerId);
  const s=window.lab.state,base=h.name==='electric'?s.level:+!!s.air;
  drag={...h,id:e.pointerId,origin:e.clientY,base,last:null};canvas.style.cursor='ns-resize';
  indicate(e,h.name==='electric'?'上下拖动 · 电制动':'向下施闸 · 向上缓解')
 },true);
 canvas.addEventListener('pointermove',e=>{
  if(!drag){
   if(!e.buttons&&e.pointerType==='mouse')canvas.style.cursor=hit(e)?'ns-resize':'';
   return
  }
  if(e.pointerId!==drag.id)return;
  if(!available()){clearDrag();return}
  pointer(e);
  let dy=e.clientY-drag.origin;
  if(drag.last===null&&Math.abs(dy)<4)return;
  const electric=drag.name==='electric';
  const desired=electric?Math.round(clamp(drag.base/10+dy/drag.travel)*10):dy>8?1:dy< -8?0:drag.last;
  if(desired===null||desired===drag.last)return;
  drag.last=desired;
  const button=electric?document.querySelector('[data-l="'+desired+'"]'):document.getElementById(desired?'applyAir':'releaseAir');
  button?.click();
  indicate(e,electric?'电制动目标 · '+desired+' 级':desired?'预选施闸':'预选缓解')
 },true);
 for(let type of ['pointerup','pointercancel','lostpointercapture']){
  canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId){if(e.cancelable)pointer(e);clearDrag()}},true)
 }
 window.addEventListener('blur',clearDrag);
 let lastGauge=-500,oldX=NaN;
 return (q,aspect,dusk,pitch=0,yaw=0,rain=false)=>{
  let h=performance.now(),t=q.viewTime??q.t??0;
  if(h-lastGauge>=43||Math.abs(q.x-oldX)>2||q.t===0){for(let f of moving)f(q);lastGauge=h;oldX=q.x}
  arm.rotation.z=rain?1.67+1.245*Math.cos(t*tau*.62):2.91;
  drops.visible=!!rain;rainMat.uniforms.clock.value=t;rainMat.uniforms.warm.value=dusk?.66:0;
  eye.aspect=aspect;eye.fov=aspect<1.48?72:68;eye.updateProjectionMatrix();
  // On narrow displays pivot both grip stems inboard, leaving the dials and display at full scale.
  for(const {mount,side} of mounts)mount.rotation.y=-side*(.13+.86*clamp((1.665-aspect)/.493));
  eye.rotation.y=yaw;eye.rotation.x=pitch;eye.rotation.z=.00125*Math.sin(q.x*.345)+.00092*Math.cos(q.x*.14);
  veil.material.color.set(dusk?0xffcca5:rain?0xa3b9c5:0xf8ffff);
  eye.position.y=-.027+.0016*Math.sin(q.x*1.26)+.0009*Math.sin(q.x*.24);
  sun.color.set(dusk?0xffa05e:rain?0xacc9e4:0xffedcf);
  sky.color.set(dusk?0xb0b4cc:rain?0xccdfef:0xeaf7ff);
  sun.intensity=dusk?1.77:rain?.95:3.45;sky.intensity=dusk?1.05:rain?1.56:1.94;rim.intensity=dusk?.43:rain?.68:1.18;
  painted.material.color.set(dusk?0x9c8575:rain?0xabbec7:0xe5faf7);
  const a=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(interior,eye);renderer.autoClear=a
 }
}
