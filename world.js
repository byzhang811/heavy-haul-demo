/* Three.js, rigid longitudinal bodies in metre coordinates. The landscape is illustrative. */
function makeScene(canvas, D){
 const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), C=c=>new T.Color(c),rad=Math.PI/180;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance",preserveDrawingBuffer:true});
 renderer.outputColorSpace=T.SRGBColorSpace;
 let evening=false,cockpit;const scene=new T.Scene(), cam=new T.PerspectiveCamera(39,2,.11,7500),M=new T.Matrix4(),tmp=new T.Object3D();
 const light=new T.DirectionalLight(0xfff2e4,2.45),amb=new T.HemisphereLight(0xeaf3ff,0xc6b7af,1.93);
 scene.add(light,light.target,amb);
 let tiny=window.innerWidth<760, software=/SwiftShader|llvmpipe/.test((()=>{let gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''})());
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;light.castShadow=true;
 Object.assign(light.shadow.camera,{left:-50,right:50,top:42,bottom:-42,near:1,far:260});
 light.shadow.mapSize.set(software||tiny?1024:2048,software||tiny?1024:2048);light.shadow.bias=-.00032;light.shadow.normalBias=.075;
 scene.fog=new T.FogExp2(0xd3e1e4,.00080);
 let seed=90108;
 const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 const noise=(a,b)=>{let q=Math.imul(a|0,1103515245)^Math.imul(b|0,68046211);q=Math.imul(q^(q>>>13),1597334677);return ((q^(q>>>16))>>>0)/4294967296};
 const mix=(a,b,t)=>a+(b-a)*t,s=t=>t*t*(3-2*t), sat=t=>Math.min(1,Math.max(0,t));
 function n(x,y){const i=Math.floor(x),j=Math.floor(y),u=s(x-i),v=s(y-j);return mix(mix(noise(i,j),noise(i+1,j),u),mix(noise(i,j+1),noise(i+1,j+1),u),v)}
 function grade(x){return D.route.find(r=>x<r[1])?.[2]*.001||0}
 function alt(x){let a=0;for(const [l,h,g] of D.route){a+=g*.001*(Math.min(x,h)-l);if(x<=h)break}return a}
// Visual alignment only. The dynamics retain the archived longitudinal coordinate.
 let rain=false;
 function transversal(x){return 24*Math.sin(x*.0053+1.12)+8*Math.sin(x*.00276-.34)}
 const slopeZ=x=>.1272*Math.cos(x*.0053+1.12)+.02208*Math.cos(x*.00276-.34);
 const xs=new Float64Array(16385);
 for(let i=1;i<=8192;i++)for(let sign of [-1,1]){
  const last=xs[8192+(i-1)*sign];
  xs[8192+i*sign]=last+sign/Math.hypot(1,slopeZ(last+.5*sign))
 }
 function railX(u){let i=Math.floor(u);return i< -8192||i>=8192?u:mix(xs[8192+i],xs[8193+i],u-i)}
 function railZ(x){return transversal(x)}
 function dirAt(u){return Math.atan(slopeZ(railX(u)))}
 function pointAt(u,y=0,side=0){
  let x=railX(u),a=Math.atan(slopeZ(x));return V(x-side*Math.sin(a),alt(u)+y,transversal(x)+side*Math.cos(a))
 }
 // Dual-frequency cloud bands, haze, silver lining and sky scattered light.
 const skyU={dusk:{value:0},cloud:{value:0},clock:{value:0}};
 const sky=new T.Mesh(new T.SphereGeometry(6200,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:"varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:`
   uniform float dusk,cloud,clock;
   varying vec3 d;
   float hash2(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
   float nz(vec2 p){vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash2(q),hash2(q+vec2(1.,0.)),u.x),mix(hash2(q+vec2(0.,1.)),hash2(q+vec2(1.,1.)),u.x),u.y);}
   float clouds(vec2 uv){
    mat2 m=mat2(1.64,1.26,-1.26,1.64);float v=0.,amp=.506;
    for(int i=0;i<6;i++){v+=nz(uv)*amp;uv=m*uv+vec2(2.4,4.6);amp*=.501;}
    return v;
   }
   void main(){
    vec3 a=normalize(d);
    float w=max(0.,a.y);
    vec3 axis=normalize(mix(vec3(.71,.62,.46),vec3(.97,.14,-.125),dusk));
    float l=max(0.,dot(a,axis)),height=smoothstep(0.,.09,w);
    vec3 horizon=mix(vec3(.655,.80,.94),vec3(1.,.544,.24),dusk);
    vec3 zenith=mix(vec3(.046,.22,.524),vec3(.029,.081,.207),dusk);
    vec3 wash=mix(horizon,zenith,pow(w,.474));
    vec3 radiance=mix(vec3(1.,.934,.781),vec3(1.,.427,.145),dusk);
    vec2 uv=a.xz/(w+.088)*1.39+vec2(clock*.0017,clock*.004);
    float deck=clouds(uv);
    float density=smoothstep(.437,.718,deck+cloud*.2)*height;
    float lit=clamp((deck-clouds(uv+axis.xz*.053))*.7+(1.-smoothstep(.37,.72,deck))*.66+.11,.0,1.);
    vec3 base=mix(vec3(.35,.431,.58),vec3(.12,.085,.129),dusk);
    vec3 colour=mix(base,mix(vec3(1.1,1.069,1.),vec3(.989,.409,.216),dusk),lit);
    float rim=clamp(density*(1.-density)*3.8,0.,1.);
    wash+=radiance*(.18*pow(l,6.)+.475*pow(l,45.)+.82*pow(l,492.));
    wash=mix(wash,colour,density*.82)+rim*radiance*pow(l,9.)*.57;
    wash+=radiance*(pow(l,3500.)*1.5+smoothstep(.99989,.99997,l)*5.)*(1.-.8*density);
    vec3 raincol=mix(vec3(.48,.568,.642),vec3(.041,.063,.092),clamp(w*1.4+deck*.48,0.,1.));
    raincol=mix(raincol,raincol*vec3(.72,.69,.78)+vec3(.31,.109,.021)*pow(l,10.),dusk);
    gl_FragColor=vec4(mix(wash,raincol,cloud),1.);
    #include <colorspace_fragment>
   }`
 }));
 sky.renderOrder=-5;scene.add(sky);
 // Camera-relative volume of falling droplets in world space. The cab renders afterwards.
 const dropCount=tiny||software?2000:4400,dropGeo=new T.BufferGeometry(),dropPos=new Float32Array(dropCount*6);
 for(let i=0;i<dropCount;i++){
  let j=i*6;dropPos[j]=dropPos[j+3]=noise(i,33)*40;dropPos[j+1]=dropPos[j+4]=noise(i,54)*22;
  dropPos[j+2]=noise(i,101)*40;dropPos[j+5]=dropPos[j+2]+48
 }
 dropGeo.setAttribute('position',new T.BufferAttribute(dropPos,3));
 const drops=new T.LineSegments(dropGeo,new T.ShaderMaterial({
  uniforms:skyU,transparent:true,depthWrite:false,
  vertexShader:`uniform float clock; varying float alpha;
   void main(){
    float e=step(46.,position.z);vec3 initial=position-vec3(0.,0.,e*48.);
    vec3 wind=vec3(-2.5,-15.-initial.x*.08,1.9);
    vec3 span=vec3(40.,22.,40.);
    vec3 anchor=mod(initial+wind*clock-cameraPosition,span)-.5*span;
    float r=length(anchor);
    alpha=(1.-smoothstep(8.,20.,r))*smoothstep(.8,2.,r)*(.19-.15*e);
    vec3 pos=anchor+wind*e*.033;
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+pos,1.);
   }`,
  fragmentShader:`varying float alpha; void main(){gl_FragColor=vec4(.84,.912,1.,alpha);}`
 }));
 drops.frustumCulled=false;drops.renderOrder=18;drops.visible=false;scene.add(drops);
 const flat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:34,specular:0x2b333c}), unlit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 flat.shadowSide=T.BackSide;
 flat.onBeforeCompile=prog=>{
 prog.vertexShader='varying vec3 details;\n'+prog.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndetails=position;');
 prog.fragmentShader='varying vec3 details;\n'+prog.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat freckle=fract(52.982*fract(dot(floor(details*81.),vec3(.06711056,.00583715,.123))));diffuseColor.rgb*=.966+freckle*.065;')
 };
 const box=new T.BoxGeometry(),wheel=new T.CylinderGeometry(1,1,1,18),pipe=new T.CylinderGeometry(1,1,1,7);
 const unitY=V(0,1,0),colorCache={};
 function tint(c,f=1){return typeof c==='object'?c:(colorCache[c]||(colorCache[c]=C(c))).clone().multiplyScalar(f)}
 // Bake each rigid object once, instance repeated parts instead of creating thousands of draw calls.
 class Batch{
 constructor(){this.p=[];this.c=[];this.id=[];this.n=[]}
 add(g,c,x,y,z,w,h,d,rot){
 let q=rot&&rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0])));
 M.compose(V(x,y,z),q,V(w,h,d));
 let base=this.p.length/3,t=tint(c),a=g.attributes.position,b=g.attributes.normal,v=V();
 for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(M);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(b,i).applyQuaternion(q);this.n.push(v.x,v.y,v.z);this.c.push(t.r,t.g,t.b)}
 if(g.index){for(let i of g.index.array)this.id.push(base+i)}
 else for(let i=0;i<a.count;i++)this.id.push(base+i)
 }
 b(c,x,y,z,w,h,d,rot){this.add(box,c,x,y,z,w,h,d,rot)}
 rod(c,r,a,b){let u=V(...a),v=V(...b),p=u.clone().lerp(v,.5),q=new T.Quaternion().setFromUnitVectors(unitY,v.clone().sub(u).normalize());this.add(pipe,c,p.x,p.y,p.z,r,u.distanceTo(v),r,q)}
 cyl(c,x,y,z,r,h,axis=0){this.add(wheel,c,x,y,z,r,h,r,axis===1?[Math.PI/2,0,0]:axis===2?[0,0,Math.PI/2]:null)}
 tri(c,a,b,d){let i=this.p.length/3;let k=tint(c),v=V(...b).sub(V(...a)).cross(V(...d).sub(V(...a))).normalize();this.id.push(i,i+1,i+2);for(let p of [a,b,d]){this.p.push(...p);this.c.push(k.r,k.g,k.b);this.n.push(v.x,v.y,v.z)}}
 quad(c,a,b,d,e){this.tri(c,a,b,d);this.tri(c,a,d,e)}
 geo(){let g=new T.BufferGeometry();for(let [name,a] of [['position',this.p],['normal',this.n],['color',this.c]])g.setAttribute(name,new T.Float32BufferAttribute(a,3));g.setIndex(this.id);return g}
 mesh(parent=scene,shadow=true,mat=flat){let o=new T.Mesh(this.geo(),mat);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
 inst(num,shadow=true){let o=new T.InstancedMesh(this.geo(),flat,num);o.frustumCulled=false;o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o}
 }
 function stamp(o,i,x,y,z,rz=0,sc=1,ry=0){if(o.userData.railLine){let u=railX(x),a=Math.atan(slopeZ(u));tmp.position.set(u-z*Math.sin(a),y,transversal(u)+z*Math.cos(a));ry-=a}else tmp.position.set(x,y,z);tmp.rotation.set(0,ry,rz);tmp.scale.setScalar(sc);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix)}
 function flush(o,n){o.count=n;o.instanceMatrix.needsUpdate=true}
 const steel=0x353d43,black=0x151d25,rim=0x778185,cream=0xeae9dc,blue=0x114978,cyan=0x127ca6,gold=0xf5aa30,red=0xb83321;
 function bogie(b,x,loco){
 let r=loco?.575:.423,span=loco?1.41:.91;
 b.b(black,x,.68,0,2*span+.53,.34,1.62);
 for(let z of [-1,1]){
  b.b(steel,x,.63,z*1.037,span*2+.65,.29,.19);
  b.b(black,x,.89,z*.96,span*2+.18,.14,.21);
  for(let a of [-1,1]){
   let xx=x+a*span;
   b.cyl(0x252728,xx,r,z*.756,r,.17,1);b.cyl(0x737575,xx,r,z*.855,r*.87,.04,1);
   b.cyl(0x383c3f,xx,r,z*.886,r*.685,.04,1);
   b.b(steel,xx,r+.06,z*1.04,.38,.37,.23);
   b.cyl(0x818585,xx,r,z*1.183,.119,.1,1);
   b.cyl(0x383c3f,xx,r,z*1.25,.084,.05,1);
   for(let k=0;k<3;k++)b.cyl(k===1?steel:rim,xx-a*.44,.69+k*.07,z*1.085,.13,.05)
  }
  if(loco){
   for(let side of [-1,1]){
    let t=x+side*1.41;
    b.rod(0xb7bfba,.046,[t-.58*side,.924,z*1.25],[t,.568,z*1.246]);
    b.rod(0x36434b,.066,[t-.27*side,.732,z*1.25],[t,.568,z*1.246]);
    for(let i=0;i<4;i++)b.cyl(0xa39a88,t+Math.sin(i*1.57)*.059,.575+Math.cos(i*1.57)*.059,z*1.287,.014,.021,1)
   }
   b.rod(0x758087,.029,[x-.93,.31,z*1.091],[x+.91,.31,z*1.093]);
   for(let i of [-1,1]){
    b.rod(0x5d666b,.042,[x+i*.924,.312,z*1.09],[x+i*.842,.655,z*1.115]);
    b.cyl(0x2e363d,x+.51*i,.99,z*1.115,.209,.214);
    b.cyl(0x8c7a65,x+.51*i,.892,z*1.115,.204,.027)
   }
  }
  b.b(0x606669,x,.74,z*1.16,.58,.33,.11);
  b.b(0x343638,x,.78,z*1.24,.4,.21,.05)
 }
 }
 function joint(b,x,d){
 b.b(0x312f2d,x,.87,0,.82,.24,.23);
 b.b(0x916446,x+d*.286,.87,0,.227,.29,.30);
 b.b(0x65513d,x+d*.244,.875,d*.173,.097,.229,.067);
 b.cyl(0x534738,x+d*.276,.88,d*.088,.046,.378);
 b.b(0x504438,x+d*.408,1,d*.119,.19,.086,.13);
 b.b(0xb18e64,x+d*.415,.873,-d*.106,.156,.226,.128);
 b.b(0x473e36,x+d*.209,.92,0,.045,.267,.329);
 b.b(0x302b25,x+d*.056,1.009,.051,.053,.086,.229);
 b.cyl(0x8b7b67,x+d*.253,1.093,d*.09,.059,.037);
 b.rod(0x93806b,.018,[x+d*.268,1.083,d*.086],[x+d*.07,1.112,d*.353]);
 for(let z of [-1,1]){
  b.b(0x393937,x-d*.29,.892,.317*z,.156,.448,.186);
  b.cyl(0x776756,x-d*.186,.804,.403*z,.063,.091,2);
  b.rod(0x37373a,.033,[x-d*.16,.89,.44*z],[x+d*.12,.38,.32*z]);
  b.rod(0x34363a,.031,[x+d*.12,.38,.32*z],[x+d*.42,.43,.25*z]);
  b.cyl(0xa58b63,x+d*.37,.42,.25*z,.07,.11,2);b.b(red,x-d*.12,.82,z*.43,.17,.08,.09)
 }
 }
 function panelTexture(fn,w=1024,h=256){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
 return new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 }
 function decal(group,mat,x,y,z,w,h,a=0){let p=new T.Mesh(new T.PlaneGeometry(w,h),mat);p.position.set(x,y,z);p.rotation.y=a;group.add(p)}
 const marks=panelTexture((c,w,h)=>{
  c.fillStyle='#eff4f6';c.textAlign='center';c.font='italic 800 134px sans-serif';c.fillText('HXD1',560,147);
  c.font='600 39px sans-serif';c.fillText('重   载   电   力   机   车',560,217)
 });
 const plate=panelTexture((c,w,h)=>{
  c.fillStyle='#194057';c.fillRect(0,0,w,h);c.strokeStyle='#f8f1d9';c.lineWidth=6;c.strokeRect(6,6,w-12,h-12);
  c.font='bold italic 143px sans-serif';c.fillStyle='#fffffc';c.textAlign='center';c.fillText('HXD1',w/2,168)
 },518,213);
 const safety=panelTexture((c,w,h)=>{
  c.fillStyle='#ffe573';c.beginPath();c.moveTo(w/2,7);c.lineTo(w-12,h-10);c.lineTo(12,h-10);c.fill();
  c.strokeStyle='#080f15';c.lineWidth=6;c.stroke();
  c.fillStyle='#18222c';c.beginPath();c.moveTo(84,33);c.lineTo(52,76);c.lineTo(75,72);c.lineTo(64,100);c.lineTo(99,57);c.lineTo(74,61);c.fill()
 },154,128);
 // The bogie frame stays fixed, axle paint and wheel markings rotate with each car.
 const rings=new Batch();
 for(let u=0;u<8;u++){
  let a=u*Math.PI/4;
  rings.b(0x23292b,.566*Math.sin(a),.566*Math.cos(a),0,.09,.055,.017,[0,0,-a])
 }
 rings.b(0xc5c4ac,0,.771,0,.054,.15,.017);
 const rolling=rings.inst(160,false);
 let nRoll=0;
 function wheelsAt(x,y,a,loco){
  let rad=loco?.575:.423,phi=-x/rad;
  for(let axle of loco?[-13.69,-3.99,3.99,13.69]:[-3.95,3.95]){
   for(let d of [-1,1])for(let z of [-.916,.916]){
    let dx=axle+d*(loco?1.41:.91);
    stamp(rolling,nRoll++,x+dx-rad*a,y+rad+dx*a,z,phi+a,rad)
   }
  }
 }
 const skyGlass=panelTexture((g,w,h)=>{
  const lit=g.createLinearGradient(0,0,0,h);
  lit.addColorStop(0,'#0a1924');lit.addColorStop(.25,'#183446');lit.addColorStop(.55,'#478195');lit.addColorStop(.6,'#2c4b52');lit.addColorStop(1,'#091c22');
  g.fillStyle=lit;g.fillRect(0,0,w,h);
  g.fillStyle='#0b192690';g.beginPath();g.moveTo(0,90);g.lineTo(54,115);g.lineTo(168,173);g.lineTo(256,110);g.lineTo(395,70);g.lineTo(480,90);g.lineTo(512,82);g.lineTo(512,h);g.lineTo(0,h);g.fill();
  g.fillStyle='#b8e0f22b';g.transform(1,0,-.48,1,72,0);g.fillRect(95,0,40,h);g.fillRect(142,0,6,h);g.fillRect(235,0,130,h)
 },512,280);
 const halo=panelTexture((g,w,h)=>{
  let v=g.createRadialGradient(64,64,0,64,64,64);
  for(let [k,c] of [[0,'#fffff5ff'],[.09,'#fffcdcef'],[.2,'#ffe2ab68'],[.42,'#ffc06323'],[1,'#ffab5000']])v.addColorStop(k,c);
  g.fillStyle=v;g.fillRect(0,0,w,h)
 },128,128);
 const fire=new T.SpriteMaterial({map:halo.map,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 function glow(group,x,y,z,size){let lamp=new T.Sprite(fire);lamp.position.set(x,y,z);lamp.scale.setScalar(size);group.add(lamp)}

 // A long strip of reflected mountains. Sampled in the reflection direction,
 // so both the sun and the landscape move in the glass when orbiting.
 const movingGlass=panelTexture((g,w,h)=>{
   let ramp=g.createLinearGradient(0,0,0,h);
   for(let [v,c] of [[0,'#2b5170'],[.54,'#8ca9bd'],[.68,'#bfd8da'],[.74,'#263e46'],[1,'#0e1a24']])ramp.addColorStop(v,c);
   g.fillStyle=ramp;g.fillRect(0,0,w,h);
   for(let i=0;i<w;i++){
    let ridge=.69+.085*Math.sin(12.56637*i/w)+.031*Math.sin(106.81415*i/w)+.013*Math.sin(213.6283*i/w)+.009*noise(i,236);
    g.fillStyle='#324b56';g.fillRect(i,h*ridge,1,h);
    g.fillStyle='#1d353f';g.fillRect(i,h*(ridge+.14+.03*Math.sin(i*.07363)),1,h)
   }
 },1024,128).map;
 movingGlass.wrapS=T.RepeatWrapping;
 const drift={value:0},stockDamp={value:0};
 skyGlass.onBeforeCompile=sh=>{
  sh.uniforms.stockHills={value:movingGlass};sh.uniforms.stockPan=drift;
  sh.vertexShader='varying vec3 stockReflection;\n'+sh.vertexShader.replace('#include <project_vertex>',[
   '#include <project_vertex>',
   'vec3 ns=normalize(mat3(modelMatrix)*normal);vec3 e=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);stockReflection=reflect(e,ns);'
  ].join('\n'));
  sh.fragmentShader='varying vec3 stockReflection;uniform sampler2D stockHills;uniform float stockPan;\n'+sh.fragmentShader.replace('#include <map_fragment>',[
   '#include <map_fragment>',
   'vec3 r=normalize(stockReflection);vec2 uvW=vec2(stockPan+atan(r.z,r.x)*.159155,.648+.597*r.y);',
   'vec3 reflected=texture2D(stockHills,uvW).rgb;diffuseColor.rgb=diffuseColor.rgb*.62+diffuse*reflected*.30;'
  ].join('\n'))
 };
 const coachPaint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:47,specular:0x4a5762});
 coachPaint.shadowSide=T.BackSide;
 coachPaint.onBeforeCompile=sh=>{
  sh.uniforms.rainWet=stockDamp;
  sh.vertexShader='varying vec3 paintLocal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaintLocal=position;');
  sh.fragmentShader='varying vec3 paintLocal;uniform float rainWet;\n'+sh.fragmentShader.replace('#include <color_fragment>',[
   '#include <color_fragment>',
   'vec3 v=paintLocal;float j=abs(v.x)+.77*v.z;float dust=fract(52.982*fract(dot(floor(v*133.),vec3(.067111,.005837,.123))));',
   'float oil=fract(41.33*fract(floor(j*61.)*.175+floor(j*5.)*.51));',
   'float grime=1.-smoothstep(.74,2.06+.4*oil,v.y);float sill=(1.-smoothstep(0.,.31,abs(v.y-3.45)));',
   'float scale=.977+.045*dust-(.105+.094*oil)*grime-.035*oil*sill-.058*rainWet;',
   'diffuseColor.rgb*=scale;diffuseColor.rgb+=grime*vec3(.004,.0021,.0007);'
  ].join('\n'))
 };
 const stockSpins=[];
 const spinner=new Batch();
 for(let a=0;a<6;a++){
  const theta=a*Math.PI/3;
  spinner.b(0x61707a,.335*Math.sin(theta),0,.335*Math.cos(theta),.132,.031,.442,[.17,theta,0])
 }
 spinner.cyl(0x374149,0,.025,0,.112,.084);
 const fanGeo=spinner.geo();
 function updateStock(t,cam,evening,rain){
  drift.value=((locos[0].position.x*.00076)%1+1)%1;
  stockDamp.value=+!!rain;
  coachPaint.specular.set(rain?0x64747c:0x434e59);
  skyGlass.color.set(evening?0xffae78:rain?0xaabacb:0xe2f8ff);
  for(let fan of stockSpins)fan.rotation.y=t*(fan.position.x>0?6.7:6.42)
 }
 function loco(detail){
 let group=new T.Group(),b=new Batch();
 const pearl=0xe2e7e5, ocean=0x0a5297, marine=0x003e72, dark=0x0c2134, cool=0x62849c, wind=0x101c27;
 for(let dir of [-1,1]){
  let X=8.84*dir;
  // Swept welded shell in horizontal sections. Rounded cheeks, inset windows
  // and set-back crown keep a clear silhouette in the three-quarter view.
  function section(y,front,z,cut){
   let points=[];
   for(let s of [-1,1]){
    let side=[[.56*dir,y,s*z],[(front-cut)*dir,y,s*z],[(front-cut*.52)*dir,y,s*(z-cut*.12)],[(front-cut*.18)*dir,y,s*(z-cut*.43)],[front*dir,y,s*(z-cut)]];
    points.push(...(s>0?side.reverse():side))
   }
   return points
  }
  let prev;
  function skin(col,y,front,z=1.542,cut=.205){
   let next=section(y,front,z,cut);
   if(prev)for(let i=0;i<10;i++)b.quad(col,prev[i],prev[(i+1)%10],next[(i+1)%10],next[i]);
   prev=next
  }
  skin(steel,1.02,16.92,1.395,.23);
  skin(dark,1.276,17.12,1.524);
  skin(marine,1.52,17.16);
  skin(ocean,1.75,17.185);
  skin(0x90c6c8,1.8,17.192);
  skin(pearl,2.295,17.24);
  skin(0xd0dadd,2.468,17.237);
  skin(ocean,2.77,17.196);
  skin(marine,2.826,17.155);
  skin(ocean,3.496,16.922);
  skin(ocean,3.968,16.757);
  skin(marine,4.038,16.733,1.538);
  skin(ocean,4.115,16.693,1.503);
  skin(ocean,4.18,16.58,1.416);
  skin(cool,4.232,16.436,1.239);
  skin(0x71818a,4.274,16.266,1.064);
  for(let i=1;i<9;i++)b.tri(0x54636e,prev[0],prev[i],prev[i+1]);
  b.b(black,X,1.074,0,16.061,.28,2.65);
  b.b(0x2d3d49,X-dir*1.377,4.27,0,11.445,.16,2.172);
  b.b(0x637888,X-dir*1.377,4.357,0,11.451,.04,2.072);
  b.b(0x526475,dir*14.49,4.286,0,1.925,.091,1.616);
  for(let i=0;i<5;i++)b.b(0x394958,dir*14.49,4.346,i*.249-.49,1.612,.021,.025);
  for(let side of [-1,1]){
   let z=side*1.555;
   b.b(0x28394a,dir*8.39,1.155,side*1.484,15.45,.151,.099);
   b.b(0x6b8490,dir*8.39,1.276,side*1.536,15.45,.021,.048);
   b.b(0x0a3157,dir*8.40,3.991,side*1.539,15.6,.046,.044);
   b.b(0x566c7d,dir*7.36,4.22,side*1.26,13.0,.066,.083);
   // The curved waist bands are part of the mesh, with no external decals.
   for(let i=0;i<16;i++){
    let band=(j,h)=>{let k=j/16;return [dir*(.61+15.67*k),1.753+h+.075*k+.851*Math.pow(k,4.44),z]};
    for(let [a,u,c] of [[0,.087,0x139e94],[.088,.123,0x07518f],[.123,.416,pearl]]){
     b.quad(c,band(i,a),band(i,u),band(i+1,u),band(i+1,a))
    }
   }
   // Shoulder butt welds, service doors, footplates and friction grilles.
   for(let k=0;k<2;k++){
    let xx=dir*(k?1.22:14.09);
    b.b(black,xx,2.623,side*1.571,.886,2.49,.026);
    b.b(ocean,xx,2.628,side*1.591,.838,2.441,.028);
    b.b(pearl,xx,2.12,side*1.612,.837,.594,.02);
    b.b(wind,xx,3.242,side*1.611,.522,.767,.04);
    decal(group,skyGlass,xx,3.248,side*1.642,.437,.668,side>0?0:Math.PI);
    b.b(0x061f37,xx+.219,2.619,side*1.631,.24,.084,.047);
    b.b(pearl,xx+.235,2.612,side*1.659,.202,.035,.034);
    for(let e of [-1,1])b.rod(0xcad4d4,.022,[xx+e*.482,1.042,side*1.64],[xx+e*.482,2.657,side*1.64]);
    for(let j=0;j<3;j++)b.b(rim,xx,.635+.266*j,side*1.493,.735,.055,.246);
    decal(group,safety,xx-.25,2.604,side*1.619,.156,.129,side>0?0:Math.PI)
   }
   for(let k=0;k<7;k++){
    let xx=dir*(12.554-1.615*k);
    b.b(0x092338,xx,3.634,side*1.554,1.548,.562,.058);
    for(let j=0;j<8;j++)b.b(j===7?0x8298a4:0x425769,xx,3.394+j*.067,side*1.593,1.497,.031,.038,[side*.31,0,0]);
    b.b(0x9aa7ad,xx,3.932,side*1.583,1.553,.029,.043);
    b.b(0x113756,xx,1.576,side*1.564,1.5,.189,.054);
    for(let j=0;j<4;j++)b.b(0x718694,xx+(.25*j-.45),1.583,side*1.603,.16,.026,.012);
    b.b(0x0d427b,xx+.796,2.864,side*1.546,.019,.789,.007)
   }
   for(let j=0;j<3;j++)b.b(0x84b6bb,dir*4.34,2.569+j*.067,side*1.555,.748-.106*j,.034,.011);
   decal(group,marks,dir*7.963,2.912,side*1.594,3.361,.766,side===1?0:Math.PI);
   const prism=(xx,y,q)=>[dir*xx,y,q*side];
   for(let [inset,c,v] of [[0,wind,1.57],[.043,0x8ba8b7,1.591],[.077,0x173445,1.598]]){
    b.quad(c,prism(14.825+inset,2.91+inset,v),prism(16.784-inset,2.91+inset,v),prism(16.46-inset,3.858-inset,v),prism(14.825+inset,3.858-inset,v))
   }
   b.b(0x112e45,dir*15.401,3.39,side*1.609,.059,.807,.032);
   b.b(0x6d8c9b,dir*15.44,3.39,side*1.61,.014,.808,.012);
   decal(group,skyGlass,dir*15.137,3.387,side*1.616,.428,.738,side>0?0:Math.PI);
   decal(group,skyGlass,dir*15.933,3.388,side*1.616,.908,.751,side>0?0:Math.PI);
   b.rod(0x213646,.022,prism(16.36,3.84,1.59),prism(16.472,3.755,1.757));
   b.b(wind,dir*16.44,3.523,side*1.76,.163,.412,.088,[0,side*dir*.39,0]);
   b.b(0x788996,dir*16.422,3.532,side*1.808,.109,.335,.013,[0,side*dir*.39,0])
  }

  // Sloping windscreen, inset pillars, housings and compound wipers.
  const windowX=y=>17.175-(y-2.826)*.349;
  const pt=(y,z,extra=0)=>[(windowX(y)+extra)*dir,y,z];
  b.quad(wind,pt(2.83,-1.329),pt(2.83,1.329),pt(3.975,1.311),pt(3.975,-1.311));
  b.b(0x223749,16.791*dir,3.982,0,.185,.092,2.696,[0,0,dir*.07]);
  b.b(0x5a7f99,16.823*dir,4.036,0,.157,.019,2.664);
  b.b(cool,17.195*dir,2.817,0,.075,.047,2.661);
  for(let e of [-1,1]){
   for(let [l,v,c] of [[0,.012,0x608092],[.034,.023,0x0a181f]]){
    b.quad(c,pt(2.91+l,e*(.048+l),v),pt(2.91+l,e*(1.278-l),v),pt(3.873-l,e*(1.278-l),v),pt(3.873-l,e*(.048+l),v));
   }
   let glass=new T.Mesh(new T.PlaneGeometry(1.128,.895),skyGlass);
   glass.rotation.order='ZXY';glass.rotation.z=dir*Math.atan(.349);glass.rotation.y=dir*Math.PI/2;glass.position.set(...pt(3.391,.663*e,.033));group.add(glass);
   b.rod(black,.021,pt(2.88,e*1.113,.087),pt(3.332,e*.481,.085));
   b.rod(black,.012,pt(2.886,e*1.055,.093),pt(3.302,e*.447,.087));
   b.rod(0x111b21,.022,pt(3.09,e*.807,.103),pt(3.603,e*.117,.103));
   b.cyl(steel,17.204*dir,2.872,e*1.113,.044,.075,2);
   b.b(0xd6e0df,dir*17.225,2.667,e*.722,.052,.06,1.019);
   b.b(0xabbac3,dir*17.263,2.103,e*1.001,.057,.349,.625);
   b.b(black,dir*17.294,2.103,e*1.001,.05,.307,.587);
   for(let k of [-1,1]){
    let z=e*(1.003+.126*k);
    b.cyl(0x63717a,dir*17.332,2.105,z,.117,.036,2);
    b.cyl(0x211e1d,dir*17.354,2.105,z,.104,.022,2);
    b.cyl(k<0?dir>0?0xfff8cf:0x8f9895:0xb73424,dir*17.374,2.105,z,.086,.023,2);
    if(k<0&&dir>0)glow(group,17.414,2.105,z,.959);
   }
   b.b(0x1c3341,dir*17.207,1.642,.942*e,.081,.137,.565);
   for(let y of [1.598,1.642,1.686])b.b(0x747f8a,dir*17.254,y,.942*e,.012,.016,.494);
   b.rod(0xd3c6a2,.019,[dir*17.269,1.411,e*.352],[dir*17.269,1.411,e*1.27]);
   // Dark pilot plough with rolled top edge and hose brackets.
   b.b(0x24292a,dir*17.042,.648,e*.842,.235,.873,1.043,[0,0,-dir*.093]);
   b.b(0x495359,dir*17.201,.522,e*.918,.124,.617,1.035,[0,dir*e*.144,-dir*.18]);
   b.b(0x182027,dir*17.25,.211,e*.921,.168,.126,1.128,[0,dir*e*.144,0]);
   for(let k=-1;k<=1;k++){
    let p=k*.187;
    b.cyl(0x9a998f,dir*(17.326-p*.144),.473,e*(.906+p),.035,.036,2)
   }
   b.rod(0x171c21,.037,[dir*17.241,1.054,e*.676],[dir*17.442,.835,e*.72]);
   b.rod(0x202329,.037,[dir*17.442,.835,e*.72],[dir*17.392,.564,e*.835]);
   b.rod(0x665947,.031,[dir*17.392,.564,e*.835],[dir*17.278,.591,e*.861]);
   b.b(0xe8c271,dir*17.328,1.23,e*1.154,.022,.048,.234)
  }
  b.b(0xae2a20,dir*17.162,1.188,0,.306,.272,2.938);
  b.b(0x752724,dir*17.243,1.055,0,.177,.044,2.859);
  b.b(0x2e3a40,dir*17.271,2.143,0,.081,.446,1.163);
  decal(group,plate,dir*17.329,2.14,0,1.095,.424,dir*Math.PI/2);
  b.b(0x133653,dir*16.756,4.104,0,.31,.251,.924);
  b.b(0x17252d,dir*16.932,4.108,0,.067,.225,.826);
  for(let side of [-1,1]){
   b.cyl(0xa9b0ac,dir*16.973,4.121,side*.186,.108,.066,2);
   b.cyl(dir>0?0xf9edba:0x7f8c91,dir*17.032,4.121,side*.186,.09,.082,2);
   if(dir>0)glow(group,17.108,4.121,side*.186,1.22)
  }
  joint(b,dir*17.26,dir);
  bogie(b,X+4.85,true);bogie(b,X-4.85,true);
  b.b(0x20272b,X,.688,0,4.691,.696,2.46);
  for(let z of [-1,1]){
   b.b(black,X,.659,1.245*z,4.496,.59,.116);
   for(let j=-3;j<=3;j++){
    let p=X+j*.605;
    b.b(0x43484a,p,.663,1.32*z,.561,.517,.106);
    b.b(0x292f32,p,.672,1.381*z,.455,.339,.045);
    b.b(0xb1a78c,p,.885,1.392*z,.113,.036,.012);
   }
   b.rod(0x70716b,.032,[X-2.265,.443,1.418*z],[X+2.25,.443,1.418*z]);
   for(let j=0;j<2;j++)b.cyl(0x343c41,dir*1.387,.667,z*(.465+j*.48),.219,1.313,2)
  }
  for(let j=0;j<3;j++){
   let x=X+dir*(.2+j*1.465);
   b.cyl(0x24303a,x,4.401,0,.655,.127);b.cyl(0x0c1820,x,4.467,0,.573,.032);
   let fan=new T.Mesh(fanGeo,flat);fan.position.set(x,4.507,0);group.add(fan);stockSpins.push(fan);
   for(let l=-4;l<=4;l++)b.b(0x8d999f,x+l*.118,4.587,0,.017,.013,2*Math.sqrt(.357-l*l*.013924))
  }
  for(let z of [-.817,.817]){
   for(let p of [-4.26,-2.85,4.002]){
    b.cyl(0x533a2b,X+p*dir,4.577,z,.079,.48);
    for(let j=0;j<6;j++)b.cyl(j%2?0x8a483b:0xb37358,X+p*dir,4.419+j*.067,z,.139,.029)
   }
   b.rod(0xb9814a,.027,[X-dir*4.26,4.84,z],[X+dir*4.002,4.84,z])
  }
  // Twin spring strips and end horns. One pantograph raised per power unit.
  let k=X-dir*5.84,yy=dir<0?5.816:4.927;
  b.b(steel,k,4.475,0,1.899,.117,1.762);
  for(let z of [-.484,.484]){
   const base=[k,4.578,z],elbow=[k+dir*1.15,(yy+4.534)*.5,z],tip=[k-.276*dir,yy-.086,z*.74];
   b.rod(0xb3392e,.046,base,elbow);
   b.rod(0xa74a38,.021,[base[0]+dir*.083,base[1]+.091,z],[elbow[0],elbow[1]+.091,z]);
   b.rod(steel,.042,elbow,tip);
   b.rod(rim,.013,[elbow[0]-.358*dir,elbow[1]+.12,z],tip);
   b.cyl(0xb5aca2,elbow[0],elbow[1],z,.057,.099,1);
   b.rod(0x7f8b91,.032,tip,[tip[0],yy,z*.74])
  }
  for(let l of [-1,1]){
   let xx=k-.276*dir+l*.151;
   b.b(steel,xx,yy,0,.078,.062,1.801);
   b.b(0x212120,xx,yy+.039,0,.077,.02,1.782);
   for(let side of [-1,1])b.rod(steel,.029,[xx,yy,side*.872],[xx,yy-.139,side*1.058])
  }
  b.b(steel,k-.276*dir,yy-.083,0,.387,.057,.812)
 }
 b.b(black,0,2.44,0,1.294,2.5,1.943);
 for(let x=-.485;x<=.51;x+=.109)b.b(0x37414b,x,2.46,0,.043,2.537,2.06);
 b.mesh(group,true,coachPaint);scene.add(group);return group
 }
function wagon(detail){
 let b=new Batch(),end=0x6a706d, c=0x89938f;
 b.b(0x333736,0,1.072,0,11.53,.36,2.66);
 b.b(c,0,2.506,0,11.116,2.67,3.118);
 if(detail>=1){
 for(let dir of [-1,1]){
 b.b(0x596363,0,1.26,dir*1.568,11.32,.197,.118);
 b.b(0xb8c1bc,0,3.795,dir*1.57,11.29,.149,.131);
 b.b(end,dir*5.593,2.455,0,.095,2.789,3.11);
 for(let x=-5;x<=5;x++){
 let xx=x*1.084;
 if(detail===2){
    b.b(0x525b57,xx-.094,2.528,dir*1.566,.173,2.366,.014);
    b.b(0x777f7b,xx+.377,3.645,dir*1.568,.76,.073,.02);
    b.b(0x626968,xx+.424,1.452,dir*1.565,.875,.137,.02);
   }
   b.b(0x737c7c,xx,2.475,dir*1.604,.149,2.535,.102);
 if(detail===2)b.b(0xb2b9b3,xx,2.506,dir*1.659,.082,2.48,.044)
 }
 if(detail===2){
 for(let i of [-1,0,1]){
    b.b(0x454c50,dir*5.668,2.66,.572*i,.137,2.068,.089);
    b.b(0x8f978b,dir*5.745,2.73,.572*i,.023,1.877,.09)
   }
   b.b(0x535654,dir*5.738,1.268,0,.084,.226,2.93);
   for(let i=-3;i<=3;i++)b.b(0x9b8772,dir*5.809,1.264,i*.443,.05,.056,.054);
   for(let i=-2;i<=2;i++){
    let xx=i*2.174;
    b.b(0xcbc79b,xx,1.273,dir*1.639,.291,.076,.031);
    b.b(0x904432,xx+.147,1.273,dir*1.639,.157,.076,.032)
   }
   for(let i of [-1,1])b.b(steel,dir*5.746,2.233,dir*(1.037+i*.302),.063,2.389,.053);
   b.b(0x51585b,0,.838,dir*.815,11.023,.126,.179);
   b.b(0x333c3f,0,.912,dir*.116,11.437,.331,.518);
   b.cyl(0x484b46,.35,.664,dir*.832,.202,1.264,2);
   for(let u=-1;u<=1;u++) b.b(0x525957,dir*5.67,2.455,u*1.02,.06,2.64,.095);
 for(let y of [1.616,2.507,3.605]) b.b(0x727979,0,y,dir*1.565,11.063,.029,.037);
 for(let i=0;i<7;i++)b.b(0x3c4141,dir*5.738,1.32+.341*i,dir*1.04,.065,.049,.76);
 b.b(0xd3cc83,dir*4.875,2.642,dir*1.584,.81,.227,.047);
 b.b(0x383e3e,dir*3.759,2.3,dir*1.582,.874,.402,.057);
 for(let j=0;j<3;j++)b.b(0xdfdfcd,dir*3.76,2.219+.1*j,dir*1.617,.713,.027,.021);
 joint(b,dir*5.634,dir);bogie(b,dir*3.95,false)
 }else b.b(0x1a2021,dir*3.92,.54,0,2.82,.92,2.037)
 }
 }else{b.b(0x282f2d,0,.632,0,10.2,.844,1.91)}
 let nx=detail===2?35:7,nz=detail===2?11:3,rows=[];
 for(let a=0;a<=nx;a++){
 let row=[];for(let j=0;j<=nz;j++){
 let edge=!a||!j||a===nx||j===nz;
 row.push([10.9*(a/nx-.5),edge?3.855:3.865+.292*Math.sin(j*Math.PI/nz)+.135*noise(a,j)+.085*Math.cos(a*.68),2.91*(j/nz-.5)])
 }rows.push(row);
 if(a)for(let j=1;j<=nz;j++){
   b.tri(tint(0x232629,.57+noise(a+2,j+1)),rows[a-1][j-1],rows[a-1][j],row[j]);
   b.tri(tint(0x272a2e,.39+noise(j,a)),rows[a-1][j-1],row[j],row[j-1])
  }
 }
 return b.inst(detail===2?17:detail===1?67:216,detail===2)
 }
 let locos=[loco(true),loco(true)],cars=[wagon(0),wagon(1),wagon(2)];
// Concrete bridge, coarse ballast and an unbroken running rail around the visual curves.
 let rail=new Batch(),tie=new Batch(),pylon=new Batch(),span=new Batch(),pier=new Batch(),deck=new Batch();
 const lining=new Batch();
 rail.b(0x62594f,0,-.556,0,6.038,.593,4.58);
 for(let d of [-1,1]) {
  rail.b(0x75452c,0,-.107,d*.754,6.016,.135,.071);
  rail.b(0x563827,0,-.161,d*.754,6.018,.03,.151);
  rail.b(0x82563d,0,-.044,d*.754,6.019,.055,.077);
  lining.b(0xadaca1,0,-.011,d*.754,6.021,.027,.067);
  rail.b(0x918877,0,-.398,d*2.519,6.043,.283,.582);
  rail.b(0x595752,0,-.308,d*2.236,6.048,.122,.065);
  rail.b(0xbcb5a4,0,-.263,d*2.53,6.048,.04,.49);
  rail.b(0x88989c,0,.406,d*2.771,6.035,.043,.039);
  rail.b(0xb5b8ad,0,.81,d*2.771,6.032,.046,.047);
  for(let j=-2;j<=2;j+=2){
   rail.b(0x777b79,j,-.003,d*2.77,.055,1.68,.048);
   rail.b(0x54585b,j,-.228,d*2.744,.155,.08,.106)
  }
  tie.b(0x4b403b,0,-.192,d*.754,.214,.048,.356);
  for(let z of [-.125,.125]){
   tie.b(0x544136,0,-.14,d*.754+z,.16,.063,.062);
   tie.b(0x9f9281,0,-.102,d*.754+z,.051,.026,.048);
   for(let a of [-1,1])tie.b(0x6e5138,a*.065,-.117,d*.754+z*.76,.021,.024,.101,[.28*Math.sign(z),0,0])
  }
  tie.b(0xa89f8c,0,-.23,d*.875,.236,.057,.76);
  tie.b(0x403c36,0,-.246,d*1.217,.216,.066,.015)
 }
 tie.b(0x857e73,0,-.265,0,.267,.073,2.55);
 tie.b(0x514a41,0,-.281,0,.373,.048,2.65);
 const rockTex=document.createElement('canvas');rockTex.width=rockTex.height=512;
 const gravel=rockTex.getContext('2d');
 gravel.fillStyle='#392d29';gravel.fillRect(0,0,512,512);
 for(let i=1;i<11300;i++){
  let x=noise(i,26)*512,y=noise(i,822)*512,r0=1.5+noise(i,789)*4.9;
  let v=58+Math.round(noise(i,917)*67);
  gravel.fillStyle='rgb('+(v+9)+','+v+','+(v-9)+')';
  gravel.beginPath();
  for(let j=0;j<5;j++){let a=j*1.256+i,r=r0*(.6+noise(i,j+73)*.7);gravel.lineTo(x+r*Math.sin(a),y+r*Math.cos(a))}
  gravel.closePath();gravel.fill();gravel.strokeStyle='#211c184d';gravel.stroke();
  gravel.fillStyle='#ffefcd35';gravel.fillRect(x-r0*.4,y-r0*.68,r0*.87,.91)
 }
 const rockMap=new T.CanvasTexture(rockTex);rockMap.colorSpace=T.SRGBColorSpace;rockMap.wrapT=rockMap.wrapS=T.RepeatWrapping;rockMap.anisotropy=6;
 const rockMat=new T.MeshPhongMaterial({map:rockMap,color:0xfaf5ed,specular:0x111816,shininess:9});
 const rockGeo=new T.PlaneGeometry(6.045,4.482);rockGeo.rotateX(-Math.PI/2);rockGeo.translate(0,-.258,0);
 const rockBed=new T.InstancedMesh(rockGeo,rockMat,226);rockBed.frustumCulled=false;rockBed.receiveShadow=true;scene.add(rockBed);
 const shine=new T.MeshPhongMaterial({vertexColors:true,shininess:52,specular:0xb0bbc5});
 const strip=lining.inst(226,false);strip.material=shine;
 // Independent catenary masts with brackets, insulator stacks and messenger droppers.
 pylon.b(0x8d8982,0,.227,-2.504,.89,1.25,.739);
 pylon.b(0x606b6d,0,4.615,-2.501,.194,8.41,.28);
 for(let d of [-1,1])pylon.b(0xadb1ad,0,4.615,-2.501+d*.152,.367,8.47,.065);
 pylon.b(0x252826,0,2.07,-2.504,.37,.81,.41);
 for(let y of [1.9,2.23])pylon.b(0xe2ad47,0,y,-2.504,.385,.163,.421);
 for(let h of [.84,1.04,5.55,7.79])pylon.b(steel,0,h,-2.5,.48,.139,.494);
 for(let z of [-2.65,-2.39])for(let x of [-.195,.195])pylon.b(0xadaba0,x,.965,z,.083,.36,.083);
 pylon.rod(rim,.049,[0,5.612,-2.36],[0,7.48,.47]);pylon.rod(steel,.044,[0,7.974,-2.501],[0,7.219,.22]);
 pylon.rod(steel,.038,[0,6.608,-1.17],[0,5.858,0]);
 for(let j=0;j<7;j++){
  pylon.add(pipe,0x574235,0,7.879-.038*j,-2.12+.16*j,.174,.112,.174,[1.32,0,0]);
  pylon.add(pipe,0x543d36,0,5.778+.077*j,-2.115+.127*j,.129,.071,.129,[1.02,0,0])
 }
 pylon.rod(steel,.036,[0,8.612,-2.58],[0,8.754,-3.449]);
 span.b(0x493a32,0,5.873,0,60.04,.027,.027);span.b(0x514739,0,8.756,-3.428,60.03,.033,.033);
 for(let i=-30;i<30;i+=5){
  const c=x=>6.447+.826*x*x/900;
  span.rod(0x443d38,.017,[i,c(i),0],[i+5,c(i+5),0]);span.b(0x514738,i,(c(i)+5.874)*.5,0,.022,c(i)-5.874,.022)
 }
 deck.b(0xaca899,0,-.756,0,10.061,.439,5.662);deck.b(0x747873,0,-1.386,0,10.041,1.262,3.025);deck.b(0xafa99f,0,-2.018,0,10.042,.416,3.749);
 deck.b(0x645e5c,0,-.436,0,10.078,.226,3.845);
 for(let side of [-1,1]){
  deck.b(0x69665e,0,-.901,side*2.767,10.048,.069,.179);
  deck.b(0x555759,0,-1.002,side*2.472,10.05,.081,.083);
  deck.b(0x828481,0,-.697,side*2.804,.129,.47,.137);
  deck.b(0x787971,.02,-1.384,side*1.727,.21,1.047,.397)
 }
 pier.b(0x595e63,0,-2.339,0,2.808,.325,3.297);
 pier.b(0xbcbcb3,0,-2.968,0,3.37,.914,4.511);
 pier.b(0xaaa99a,0,-4.222,0,2.757,1.61,4.009);
 pier.b(0xadafa5,0,-24.82,0,2.315,40,3.575);
 for(let h=0;h<11;h++)pier.b(0x98998f,0,-5.37-h*3.54,0,2.349,.08,3.61);
 // Approach signs and service walkouts. All route markers are illustrative.
 const walkout=new Batch();
 walkout.b(0x83827c,0,-.48,-3.21,3.6,.38,1.45);
 for(let side of [-1,1]){
  walkout.b(0x697579,side*.92,-1.23,-2.78,.18,2.5,.15,[.958,0,0]);
  walkout.b(0x535c61,side*1.72,.25,-3.84,.056,1.16,.056)
 }
 walkout.b(0x969e9c,0,.8,-3.84,3.47,.05,.055);
 walkout.b(0x696c6b,-.66,.313,-3.259,.841,1.279,.51);
 walkout.b(0xdad6c4,-.66,.33,-3.249,.791,1.128,.58);
 walkout.b(0x74604a,-.66,.379,-2.946,.132,.176,.031);
 const signal=new Batch();
 signal.b(0x7c807e,0,-.354,3.235,2.18,.56,1.525);
 signal.b(0x555757,0,.21,3.165,.62,.82,.65);
 signal.cyl(0xaaa895,0,2.71,3.165,.132,4.8);
 signal.b(0x131a1c,0,4.18,3.165,.272,1.644,.58);
 for(let h of [3.681,4.18,4.679]){
  signal.cyl(0x060c0e,-.17,h,3.165,.191,.099,2);
  signal.b(0x15191b,-.3,h+.201,3.165,.48,.034,.498,[0,0,.11]);
 }
 signal.cyl(0x36ffbb,-.229,4.679,3.165,.142,.035,2);
 for(let j=0;j<11;j++)signal.b(steel,.332,.74+j*.329,3.165,.064,.045,.412);
 for(let z of [-.196,.196])signal.b(steel,.332,2.34,3.165+z,.048,3.86,.048);
 let kmBoards=[];
 for(let i=0;i<=32;i++){
  const dist=i*200,mat=panelTexture((g,w,h)=>{
   g.fillStyle='#fff6e5';g.fillRect(0,0,w,h);g.fillStyle='#182526';g.fillRect(5,5,w-10,h-10);g.fillStyle='#f7f5e2';g.fillRect(11,11,w-22,h-22);
   g.fillStyle='#272f2d';g.textAlign='center';g.font='bold 93px sans-serif';g.fillText((dist/1000).toFixed(1),w/2,102);
  },192,133);
  const panel=new T.Mesh(new T.PlaneGeometry(.64,.466),mat);panel.position.copy(pointAt(dist,1.09,2.23));panel.rotation.y=-Math.PI/2-dirAt(dist);scene.add(panel);kmBoards.push(panel)
 }
 const postB=new Batch();postB.b(0x8a8885,0,.4,2.23,.072,1.36,.071);postB.b(0x4a5352,.055,1.09,2.23,.091,.504,.68);
 const post=postB.inst(33,false);post.userData.railLine=true;
 for(let i=0;i<=32;i++)stamp(post,i,i*200,alt(i*200),0,0);
 const sigGlow=new T.SpriteMaterial({map:halo.map,color:0x37ffbe,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
 let lights=[];
 for(let j=0;j<10;j++){
  let p=new T.Sprite(sigGlow);p.scale.setScalar(2.75);p.position.copy(pointAt(216+j*713,4.68,3.165));p.position.x-=.287;lights.push(p);scene.add(p)
 }
 let track=[rail.inst(226),tie.inst(440),pylon.inst(46),span.inst(46),deck.inst(1170,false),pier.inst(390,false),strip,rockBed,walkout.inst(17),signal.inst(10)];
 for(let g of track)g.userData.railLine=true;
 for(let i=0;i<1170;i++){let p=i*10-3595;stamp(track[4],i,p,alt(p),0,grade(p))}
 for(let i=0;i<390;i++){let p=i*30-3600;stamp(track[5],i,p,alt(p),0)}
 for(let i=0;i<10;i++){let u=216+i*713;stamp(track[9],i,u,alt(u),0)}
 // Frustum-cull the stationary bridge by span groups instead of sending all 11 km.
 for(let id of [4,5]){
  let mesh=track[id],jump=id===4?45:15;
  scene.remove(mesh);
  for(let start=0;start<mesh.count;start+=jump){
   let part=new T.InstancedMesh(mesh.geometry,mesh.material,Math.min(jump,mesh.count-start));
   for(let j=0;j<part.count;j++){mesh.getMatrixAt(start+j,M);part.setMatrixAt(j,M)}
   part.computeBoundingSphere();part.receiveShadow=true;scene.add(part)
  }
 }
 let lastTrack=Infinity;
 function rails(x){
  if(Math.abs(x-lastTrack)<9)return;
  lastTrack=x;
  for(let i=0;i<kmBoards.length;i++)kmBoards[i].visible=Math.abs(i*200-x)<325;
  [6,.6,60,60,0,0,6,6,180].forEach((len,k)=>{
   if(!len)return;
   let g=track[k],count=g.instanceMatrix.count;
   for(let i=0;i<count;i++){
    let u=(Math.floor(x/len)+i-Math.floor(count/2))*len+(k===3?30:k===8?32:0);
    if(k===3){
     let a=pointAt(u-30),b=pointAt(u+30),c=V().lerpVectors(a,b,.5);
     tmp.position.copy(c);tmp.rotation.set(0,-Math.atan2(b.z-a.z,b.x-a.x),Math.atan2(b.y-a.y,60));tmp.scale.setScalar(1);tmp.updateMatrix();g.setMatrixAt(i,tmp.matrix)
    }else stamp(g,i,u,alt(u),0,k===2||k===8?0:grade(u))
   }
   flush(g,count)
  })
 }
 // Eroded mountain ridges, distant blue silhouettes and a meandering river.
 const valley=makeValley({T,scene,V,C,rand,noise,n,mix,s,sat,alt,Batch,tint,stamp,flush,flat,tiny,software,railZ});
 // Soft contact under rolling stock, independent of the terrain scale.
 let shadow=new Batch();shadow.b(0x222429,0,.004,0,11.36,.01,2.585);let shadows=shadow.inst(216,false);
 for(let item of [shadows,rolling,...cars])item.userData.railLine=true;
 const modes=[
 [0,5.6,29,54,8.4,2.12,34],[109,2.5,35,49,10,2.05,35],
 [109,-17.67,4.95,.15,2.7,.77,31],[109,-9,112,64,32,1,40],
 [0,-1319,2420,6,39,0,41],[217,0,29,-58,13,2,37],null,[0,17,5,0,1,2,58],[0,-5,47,-48,13,1.9,41]
 ];
 let ratio=1,lastPaint=-1,pressureFrames=0,quality=1;
 let fixedMarker=null,state=modes[0].slice(1),mode=0,lock=null,from=null,start=0,extra=0,tilt=0,zoom=1,W=0,H=0,hold=null;
 function choose(m,idx=null,now=false){
 const prevMode=mode;mode=m;if(m===8)fixedMarker=null;extra=tilt=0;zoom=1;lock=idx;
 let v=modes[m], target=[...v]; if(idx!==null)target=[idx,0,22,38,16,2.05,38];
 from=now||m===7||prevMode===7||m===4||prevMode===4||Math.abs(state[1]-target[2])>45?null:[...state];state=target.slice(1);start=performance.now();return mode
 }
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);hold=[e.clientX,e.clientY,extra,tilt]});
 canvas.addEventListener('pointerup',()=>hold=null);canvas.addEventListener('pointercancel',()=>hold=null);
 canvas.addEventListener('pointermove',e=>{if(hold){extra=hold[2]+(e.clientX-hold[0])*.32;tilt=Math.min(50,Math.max(-7,hold[3]+(e.clientY-hold[1])*.146));}});
 canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.deltaY===0)return; e.preventDefault();zoom=Math.max(mode===2?.61:.47,Math.min(2.44,zoom*Math.exp(e.deltaY*.001)))},{passive:false});
 function draw(data,offset,shot=null){
 if(!canvas.clientWidth)return;
 let w=canvas.clientWidth,h=canvas.clientHeight;
 const ms=performance.now();
 if(!software&&!shot&&lastPaint>0&&ms-lastPaint<160){
  pressureFrames=Math.max(0,pressureFrames+(ms-lastPaint>44?1:-2));
  if(pressureFrames>35&&quality>.76){quality*=.845;pressureFrames=0}
 }
 lastPaint=ms;
 let desired=software?1:Math.min(1.8,devicePixelRatio||1,Math.sqrt((tiny?1460000:2730000)/(w*h)))*quality;
 if(w!==W||h!==H||Math.abs(desired-ratio)>.025){W=w;H=h;renderer.setPixelRatio(ratio=desired);renderer.setSize(w,h,false);cam.aspect=w/h}
 const cab=mode===7&&!shot;
 let idx=lock===null?modes[mode][0]:lock;
 let axis=data.x-offset[idx],v=state;
 if(from){let t=s(sat((performance.now()-start)/820));v=state.map((a,i)=>mix(from[i],a,t));if(t>=1)from=null}
 let [dx,r,angle,elev,cy,fov]=shot||v;
 let focus=axis+dx,dy=alt(focus)+cy;
 let heading=mode===4?0:dirAt(focus),center=pointAt(focus),yaw=(angle+extra)*rad-heading,pitch=(elev+tilt)*rad;
 r*=zoom*Math.max(1,(mode===4?1.83:1.64)/cam.aspect);
 let z=r*Math.cos(pitch);
 cam.fov=fov;cam.near=mode===2&&Math.abs(extra)<20&&!from?Math.max(.19,r-2.29):Math.max(.19,r/115);cam.far=7400;cam.updateProjectionMatrix();
 cam.position.set(center.x+z*Math.sin(yaw),dy+r*Math.sin(pitch),center.z+z*Math.cos(yaw));cam.lookAt(center.x,dy,center.z);
 const vt=data.viewTime??data.t??0;
 if(mode===8&&!shot){
  if(fixedMarker==null||axis-fixedMarker>350||axis-fixedMarker< -164)fixedMarker=axis+79;
  let dist=axis-fixedMarker,aim=fixedMarker+Math.min(13,dist+12),eye=pointAt(fixedMarker,3.14+tilt*.11,10.7);
  cam.position.copy(eye);cam.lookAt(pointAt(aim,2.31));cam.rotateY(extra*rad);
  cam.fov=(cam.aspect<1.45?62:48)*Math.min(1.5,Math.max(.52,zoom));cam.near=.24;cam.updateProjectionMatrix();
  focus=fixedMarker;r=21
 }
 let look=0,pitchcab=0;
 if(cab){
  look=Math.min(.32,Math.max(-.32,extra*.0037));pitchcab=Math.min(.13,Math.max(-.12,-tilt*.005));
  let eye=axis+16.54,bob=.003*Math.cos(axis*.52)+.002*Math.sin(axis*.774);
  let kick=.007*Math.sin(axis*.591)+.006*Math.sin(axis*.29),bearing=dirAt(eye)+Math.atan(-look)+kick*.09;
  cam.position.copy(pointAt(eye,3.59+bob,.295+kick));
  cam.lookAt(cam.position.x+30*Math.cos(bearing),cam.position.y+30*(grade(eye)-.132+pitchcab+bob*.24),cam.position.z+30*Math.sin(bearing));
  cam.rotateZ(.0016*Math.sin(axis*.345)+.00093*Math.cos(axis*.14));
  cam.fov=(cam.aspect<1.48?72:68)*Math.min(1.11,Math.max(.64,zoom));cam.near=.27;cam.updateProjectionMatrix();
 }
 sky.position.copy(cam.position);skyU.clock.value=vt;drops.visible=rain;
 scene.fog.density=mix(rain?.00279:evening?.00142:.00113,rain?.00031:.000153,sat(r/1780));
 valley?.(railX(focus),r,cam,vt,evening,rain);
 light.target.position.copy(pointAt(Math.round(focus)+(cab?24:0)));light.position.copy(light.target.position).add(evening?V(105,24,-15):V(85,88,55));
 rails(focus);
 let ns=[0,0,0],nc=0;nRoll=0;
 fire.opacity=evening?.97:.64;skyGlass.color.set(evening?0xffb280:0xe7faff);
 for(let j=0;j<218;j++){
 let x=data.x-offset[j],y=alt(x),a=grade(x),dist=Math.abs(x-focus);
 if(!cab&&dist<62&&r<120)wheelsAt(x,y,a,j===0||j===109);
 if(j===0||j===109){
 let train=locos[+(j===109)];train.visible=!cab&&(dist<1530||r>400);train.position.copy(pointAt(x));train.rotation.set(0,-dirAt(x),a);continue
 }
 if(cab||(dist>1600&&r<350))continue;let k=dist<Math.min(79,r*1.05+22)&&r<160?2:dist<280&&r<600?1:0;stamp(cars[k],ns[k]++,x,y,0,a);
 stamp(shadows,nc++,x,y,0,a)
 }
 for(let i=0;i<3;i++)flush(cars[i],ns[i]);flush(shadows,nc);flush(rolling,nRoll);updateStock(vt,cam,evening,rain);
 renderer.render(scene,cam);
 if(cab){if(!cockpit)cockpit=buildCab(T,renderer);cockpit(data,cam.aspect,evening,pitchcab,look,rain)}
 }
 function project(x,h){
 let v=pointAt(x,h).project(cam);return [(v.x+1)*W/2,(1-v.y)*H/2,v.z]
 }
 function illumination(){
  skyU.dusk.value=+evening;skyU.cloud.value=+rain;
  scene.fog.color.set(rain?(evening?0x8c8b8a:0xa3b4c0):evening?0xe7ad85:0xd2e2ef);
  light.color.set(evening?0xffac6c:0xfff0d8);light.intensity=(rain?.48:1)*(evening?3.05:2.64);
  amb.color.set(rain?0xc4d9ef:evening?0xa7c2e9:0xe7f2ff);amb.intensity=evening?1.36:rain?1.62:1.88;
  amb.groundColor.set(rain?0x8494a2:evening?0x856965:0xb6ada7);
  rockMat.color.set(rain?0x9cacc0:0xfaf5ed);rockMat.specular.set(rain?0x596879:0x111816);
  shine.emissive.set(rain?0x283746:0x101315);
  sigGlow.opacity=rain||evening?.95:.67
 }
 function dusk(on){evening=!!on;illumination()}
 function weather(on){rain=!!on;illumination()}
 illumination();return{choose,draw,renderer,project,software,dusk,weather,inMotion:()=>!!(from||hold),reset:()=>{extra=tilt=0;zoom=1}}
}
