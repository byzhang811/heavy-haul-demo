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
 let sky=new T.Mesh(new T.SphereGeometry(6200,36,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0}},vertexShader:"varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
 fragmentShader:[
 "uniform float dusk;varying vec3 d;float h(vec2 a){a=fract(a*vec2(.1031,.11369));a+=dot(a,a.yx+19.19);return fract(a.x*a.y*17.7);}",
 "float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1)),u.x),u.y);}",
 "void main(){vec3 a=normalize(d);float w=clamp(a.y,0.,1.);vec3 col=mix(vec3(.69,.81,.94),vec3(.036,.205,.50),pow(w,.48));",
 "vec2 p=a.xz/(w+.045)*2.9; float f=.50*n(p)+.26*n(p*2.15)+.14*n(p*4.51)+.07*n(p*9.)+.03*n(p*16.);",
 "col=mix(col,vec3(1,.992,.97),smoothstep(.471,.73,f)*.85*smoothstep(.032,.18,w));",
 "float l=max(0.,dot(a,normalize(mix(vec3(.56,.51,.58),vec3(.98,.105,-.19),dusk))));vec3 gold=mix(vec3(1.0,.50,.265),vec3(.05,.12,.29),smoothstep(-.08,.43,w));gold+=.22*smoothstep(.44,.72,f)*vec3(1.,.67,.42);col=mix(col,gold,dusk)+mix(vec3(1.),vec3(1.,.56,.15),dusk)*(.24*pow(l,8.)+.5*pow(l,195.)+.95*pow(l,1750.));gl_FragColor=vec4(col,1.);",
 "#include <colorspace_fragment>","}"].join('\n')
 }));scene.add(sky);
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
 function stamp(o,i,x,y,z,rz=0,sc=1,ry=0){tmp.position.set(x,y,z);tmp.rotation.set(0,ry,rz);tmp.scale.setScalar(sc);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix)}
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
 for(let z of [-1,1]){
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
 const marks=panelTexture((c,w,h)=>{c.fillStyle='#edf7f7';c.font='italic 800 130px sans-serif';c.fillText('HXD1',48,154);c.fillStyle='#ffb632';c.fillRect(503,38,11,132);c.fillStyle='#f3f5ec';c.font='700 81px sans-serif';c.fillText('重载牵引',562,140);c.font='500 29px sans-serif';c.fillText('H E A V Y   H A U L     /     E L E C T R I C',53,216)});
 const plate=panelTexture((c,w,h)=>{c.fillStyle='#153551';c.fillRect(0,0,w,h);c.strokeStyle='#e7e6d4';c.lineWidth=9;c.strokeRect(8,8,w-16,h-16);c.font='700 126px sans-serif';c.fillStyle='#fff6dc';c.textAlign='center';c.fillText('HXD1',w/2,174)},640,226);
 // The bogie frame stays fixed, axle paint and wheel markings rotate with each car.
 const rings=new Batch();
 for(let u=0;u<8;u++){
  let a=u*Math.PI/4;
  rings.b(0x23292b,.566*Math.sin(a),.566*Math.cos(a),0,.09,.055,.017,[0,0,-a])
 }
 rings.b(0xc5c4ac,0,.771,0,.054,.15,.017);
 const rolling=rings.inst(130,false);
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
 function loco(detail){
 let group=new T.Group(),b=new Batch();
 for(let dir of [-1,1]){
 const X=8.84*dir;
 b.b(black,X,1.14,0,16.57,.39,2.83);
 b.b(blue,X,2.72,0,16.35,2.84,3.05);
 b.b(cyan,X,3.79,0,16.39,.54,3.08);
 b.b(0x6b7778,X,4.112,0,16.18,.17,2.79);
 b.b(0x3d4a54,X-dir*1.3,4.265,0,10,.16,2.35);
 for(let side of [-1,1]){
 b.b(cream,X,2.23,side*1.537,16.34,.335,.047);
 b.b(gold,X,1.95,side*1.543,16.34,.116,.048);
 b.b(0x0e2840,X,1.441,side*1.534,16.3,.25,.06);
 b.b(0x373f48,X,4.096,side*1.455,16.21,.10,.16);
 b.b(cream,X+dir*5.98,3.08,side*1.55,4.35,.355,.045,[0,0,dir*.407]);
 b.b(black,X+dir*6.88,3.315,side*1.578,1.6,.94,.04);
 b.b(0x416271,X+dir*6.88,3.33,side*1.602,1.47,.79,.02);
 decal(group,skyGlass,X+dir*6.88,3.33,side*1.615,1.435,.758,side>0?0:Math.PI);
 b.b(0x1b323c,X+dir*6.48,3.33,side*1.619,.044,.8,.028);
 if(detail){
 for(let k=0;k<2;k++){
 let xx=X+dir*(5.39-12.56*k);
 b.b(0x082941,xx,2.61,side*1.55,1.03,2.41,.034);
 b.b(k?blue:cyan,xx,2.62,side*1.58,.962,2.35,.032);
 b.b(0x10212d,xx,3.21,side*1.604,.64,.76,.033);
 b.b(0xdce2da,xx+.31,2.61,side*1.64,.24,.045,.047);
 for(let e of [-1,1])b.rod(cream,.025,[xx+e*.58,1.18,side*1.65],[xx+e*.58,2.64,side*1.65]);
 for(let j=0;j<3;j++)b.b(rim,xx,.656+.261*j,side*1.5,.78,.067,.28)
 }
 for(let k=0;k<6;k++){
 let xx=X+dir*(3.66-1.8*k);
 b.b(0x87989f,xx,3.61,side*1.563,1.54,.59,.045);
 for(let j=0;j<7;j++)b.b(0x1b303c,xx,3.36+j*.08,side*1.594,1.47,.048,.036);
 b.b(0x426078,xx,1.69,side*1.552,1.48,.182,.036)
 }
 decal(group,marks,X-.64*dir,2.806,side*1.606,3.04,.76,side===1?0:Math.PI)
 }
 }
 let nose=X+dir*8.18;
 b.b(cyan,nose,2.98,0,.144,2.18,3.035);
 b.b(cream,nose+dir*.084,2.32,0,.14,.42,3.015);
 b.b(gold,nose+dir*.103,2.04,0,.13,.151,2.99);
 b.b(0x162f40,nose+dir*.12,3.42,0,.17,1.055,2.852,[0,0,dir*.13]);
 b.b(red,nose+dir*.012,1.18,0,.29,.45,2.82);
 b.b(steel,nose+dir*.17,.736,0,.155,.53,2.63);
 if(detail){
 decal(group,plate,nose+dir*.243,2.36,0,1.03,.35,dir*Math.PI/2);
 b.b(0x252b33,nose+dir*.208,3.961,0,.165,.14,2.96);
 for(let e of [-1,1]){
 b.b(0x446374,nose+dir*.197,3.44,.68*e,.047,.833,1.198,[0,0,dir*.13]);
 let glass=new T.Mesh(new T.PlaneGeometry(1.167,.81),skyGlass);
 glass.rotation.order='ZXY';glass.rotation.z=dir*.13;glass.rotation.y=dir*Math.PI/2;glass.position.set(nose+dir*.223,3.44,e*.68);group.add(glass);
 for(let y of [1.021,1.136,1.252])b.b(0x862a1c,nose+dir*.161,y,.965*e,.034,.044,.634);
 b.b(black,nose+dir*.154,1.664,.902*e,.033,.17,.69);
 for(let k=0;k<4;k++)b.b(0x869397,nose+dir*.175,1.608+k*.042,.902*e,.024,.011,.657);
 b.rod(cream,.016,[nose+dir*.188,1.412,e*.52],[nose+dir*.188,1.412,e*1.28]);
 b.rod(0x0b171c,.017,[nose+dir*.286,3.01,e*1.08],[nose+dir*.213,3.53,e*.47]);
 b.b(steel,nose+dir*.156,2.315,e*1.105,.129,.296,.58);
 for(let s of [-1,1])b.cyl(s>0?0xfff8cf:0xd85536,nose+dir*.234,2.315,e*1.1+s*.125,.102,.064,2);
 b.b(cream,nose+dir*.221,2.782,e*.75,.058,.065,1.325)
 }
 b.cyl(0x14202d,nose+dir*.204,4.077,0,.162,.076,2);
 b.cyl(0x96a7a9,nose+dir*.245,4.077,0,.131,.042,2);
 b.cyl(0xf9edb8,nose+dir*.277,4.075,0,.108,.035,2);
 if(dir===1){
  glow(group,nose+.316,4.075,0,1.78);
  for(let y of [-1.1,1.1])glow(group,nose+.34,2.315,y+.125,1.035)
 }
 joint(b,dir*17.26,dir);
 bogie(b,X+4.85,true);bogie(b,X-4.85,true);
 b.b(0x4b4d4a,X,.694,0,4.55,.636,2.385);
 for(let a=-2;a<=2;a++)b.b(steel,X+a*.717,.7,1.246,.55,.488,.22);
 for(let j=0;j<3;j++)b.cyl(0x192128,X+dir*(.4+j*1.49),4.4,0,.655,.135);
 for(let z of [-.7,.7]){
 for(let p of [-4.26,-2.85,4.813]){
 b.cyl(0x8c4138,X+p*dir,4.569,z,.094,.485);
 for(let j=0;j<4;j++)b.cyl(0x965e4d,X+p*dir,4.419+j*.11,z,.157,.05)
 }
 b.rod(0xc09164,.027,[X-dir*4.26,4.81,z],[X+dir*4.813,4.81,z])
 }
 let k=X-dir*5.84,yy=dir<0?5.82:4.82;
 b.b(steel,k,4.497,0,1.816,.14,1.894);
 for(let z of [-.48,.48]){
 b.rod(red,.046,[k,4.55,z],[k+dir*1.19,(yy+4.55)*.5,z]);
 b.rod(steel,.04,[k+dir*1.19,(yy+4.55)*.5,z],[k-.276*dir,yy,z*.74]);
 }
 b.b(steel,k-.276*dir,yy,0,.339,.069,1.96);
 }else b.b(black,X,.7,0,13,.49,2.3)
 }
 b.b(0x2a2f34,0,2.34,0,1.68,2.31,2.04);b.mesh(group);scene.add(group);return group
 }
function wagon(detail){
 let b=new Batch(),end=0x727878, c=0x96a19e;
 b.b(0x333736,0,1.072,0,11.53,.36,2.66);
 b.b(c,0,2.506,0,11.116,2.67,3.118);
 if(detail>=1){
 for(let dir of [-1,1]){
 b.b(0x596363,0,1.26,dir*1.568,11.32,.197,.118);
 b.b(0xb8c1bc,0,3.795,dir*1.57,11.29,.149,.131);
 b.b(end,dir*5.593,2.455,0,.095,2.789,3.11);
 for(let x=-5;x<=5;x++){
 let xx=x*1.084;
 b.b(0x737c7c,xx,2.475,dir*1.604,.149,2.535,.102);
 if(detail===2)b.b(0xb2b9b3,xx,2.506,dir*1.659,.082,2.48,.044)
 }
 if(detail===2){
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
 let nx=detail===2?23:7,nz=detail===2?7:3,rows=[];
 for(let a=0;a<=nx;a++){
 let row=[];for(let j=0;j<=nz;j++){
 let edge=!a||!j||a===nx||j===nz;
 row.push([10.9*(a/nx-.5),edge?3.855:3.93+.29*Math.sin(j*Math.PI/nz)+.25*rand(),2.91*(j/nz-.5)])
 }rows.push(row);
 if(a)for(let j=1;j<=nz;j++)b.quad(tint(0x262829,rand()*.65+.58),rows[a-1][j-1],rows[a-1][j],row[j],row[j-1])
 }
 return b.inst(detail===2?17:detail===1?67:216,detail===2)
 }
 let locos=[loco(true),loco(true)],cars=[wagon(0),wagon(1),wagon(2)];
 let rail=new Batch(),tie=new Batch(),pylon=new Batch(),span=new Batch(),pier=new Batch(),deck=new Batch();
 // Datum is the rail head. A moving window draws detailed rail fasteners close to the camera.
 rail.b(0x877c6f,0,-.535,0,30.025,.604,4.622);
 for(let d of [-1,1]) {
 rail.b(0x675340,0,-.112,d*.754,30.01,.149,.125);rail.b(0xb1b3ad,0,-.022,d*.754,30.02,.05,.085);
 rail.b(0xb8b9ad,0,-.398,d*2.545,30.03,.283,.582);
 rail.b(0x9ea19d,0,.406,d*2.771,30.03,.056,.049);
 rail.b(0xc1c2b6,0,.81,d*2.771,30.03,.048,.052);
 for(let j=-14;j<16;j+=2)rail.b(0x767979,j,-.003,d*2.77,.055,1.68,.058);
 tie.b(0x373636,0,-.195,d*.754,.195,.064,.39);
 for(let z of [-.142,.142])tie.b(0x756958,0,-.138,d*.754+z,.156,.083,.065)
 }
 tie.b(0xafa896,0,-.278,0,.242,.135,2.523);
 // Masts on the far side keep the moving consist visible from the initial camera.
 pylon.b(0xa8a696,0,.227,-2.504,.89,1.25,.739);
 pylon.b(0x7a8280,0,4.615,-2.501,.255,8.41,.28);
 for(let d of [-1,1])pylon.b(0xc8c4b3,0,4.615,-2.501+d*.152,.367,8.47,.065);
 pylon.b(0x252826,0,2.07,-2.504,.34,.756,.41);
 pylon.b(0xe2ad47,0,2.13,-2.504,.366,.276,.421);
 pylon.rod(rim,.049,[0,5.612,-2.36],[0,7.48,.47]);pylon.rod(steel,.044,[0,7.974,-2.501],[0,7.219,.22]);
 pylon.rod(steel,.038,[0,6.608,-1.17],[0,5.858,0]);
 for(let j=0;j<7;j++)pylon.add(pipe,0x574235,0,7.879-.038*j,-2.12+.16*j,.174,.112,.174,[1.32,0,0]);
 pylon.rod(steel,.036,[0,8.612,-2.58],[0,8.754,-3.449]);
 span.b(0x594e3d,0,5.873,0,60.04,.031,.031);span.b(0x514739,0,8.756,-3.428,60.03,.034,.034);
 for(let i=-30;i<30;i+=5){
 const c=x=>6.447+.826*x*x/900;
 span.rod(0x514738,.018,[i,c(i),0],[i+5,c(i+5),0]);span.b(0x514738,i,(c(i)+5.874)*.5,0,.022,c(i)-5.874,.022)
 }
 deck.b(0xb6b4a7,0,-.756,0,30,.439,5.662);deck.b(0x808785,0,-1.386,0,29.896,1.262,3.025);deck.b(0xafaea4,0,-2.018,0,29.86,.416,3.749);
 deck.b(0x626462,0,-.436,0,30,.226,3.845);
 pier.b(0x626661,0,-2.339,0,2.808,.325,3.297);
 pier.b(0xbcbcb3,0,-2.968,0,3.37,.914,4.511);
 pier.b(0xaaa99a,0,-4.222,0,2.757,1.61,4.009);
 pier.b(0xadafa5,0,-24.82,0,2.315,40,3.575);
 let track=[rail.inst(45),tie.inst(360),pylon.inst(47),span.inst(47),deck.inst(390,false),pier.inst(390,false)];
 for(let i=0;i<390;i++){let x=i*30-3600;stamp(track[4],i,x+15,alt(x+15),0,grade(x+15));stamp(track[5],i,x,alt(x),0)}
 let lastTrack=Infinity;
 function rails(x){
 if(Math.abs(x-lastTrack)<18)return;
 lastTrack=x;
 [30,.6,60,60].forEach((len,k)=>{
 let g=track[k],count=g.instanceMatrix.count;
 for(let i=0;i<count;i++){let t=(Math.floor(x/len)+i-Math.floor(count/2))*len+(k===3?30:0);stamp(g,i,t,alt(t),0,grade(t))}
 flush(g,count)
 })
 }
 // Eroded mountain ridges, distant blue silhouettes and a meandering river.
 let valley;
 if(typeof makeValley==='function')valley=makeValley({T,scene,V,C,rand,noise,n,mix,s,sat,alt,Batch,tint,stamp,flush,flat,tiny,software});else{
 function ground(x,z){
 let dist=Math.abs(z),d=dist+45*Math.sin(x*.007)+26*Math.sin(x*.021+1),near=s(sat((dist-13)/132));
 let valley=-23+6*Math.sin(x*.00562)+5*Math.cos(x*.017);
 let ridge=105+n(x*.0042,z*.005)*287+180*n(x*.0013+.2,z*.0015);
 let amp=.21+.51*n(x*.005,z*.007)+.20*n(x*.018,z*.015)+.08*n(x*.042,z*.046);
 let trench=s(sat((d-74)/535)),ft=near*(6+24*n(x*.012,z*.011));
 let h=valley+ft+trench*ridge*amp+155*s(sat((dist-660)/760))*(.35+n(x*.002,z*.003));
 let river=Math.abs(z-(-85+35*Math.sin(x*.0032)+13*Math.sin(x*.013)+64*Math.cos(x*.0017)));
 let bank=s(sat((river-14)/33));
 return mix(-42,h+4.5*n(x*.091,z*.067),bank)
 }
 function land(x,z){return alt(x)+ground(x,z)}
 let earth=new Batch();
 let zs=[0];for(let z=6;z<3800;z+=z<110?7:z<310?16:z<890?39:80)zs.push(z);
 for(let sign of [-1,1]){
 let prev;
 for(let a of zs){
 let row=[];
 for(let x=-5800,i=0;x<=6800;x+=22,i++){
 const z=sign*a,y=land(x,z),h=y-alt(x);
 let v=[x,y,z];row.push(v);
 if(prev&&i){
 let cc=C(0x506f45).lerp(C(0x95ab68),n(x*.012,z*.015));
 if(a>206)cc.lerp(C(0x3d5b52),sat((a-206)/530));
 if(h>125)cc.lerp(C(0x667069),.46);
 if(Math.abs(prev[i][1]-y)>Math.abs(z-prev[i][2])*.7)cc.lerp(C(0x867662),.48);
 if(h< -22)cc.lerp(C(0x8e8f67),.36);
 cc.multiplyScalar(.72+rand()*.18+.25*n(x*.025,z*.048));
 if(sign>0)earth.quad(cc,prev[i-1],row[i-1],v,prev[i]);else earth.quad(cc,prev[i-1],prev[i],v,row[i-1])
 }
 }
 prev=row
 }
 }
 let terrain=earth.mesh(scene,false);earth=null;
 let water=new Batch();
 for(let x=-5300;x<6400;x+=40){
 let w=x+40;water.quad(0x40858f,[x,alt(x)-29,-348],[x,alt(x)-29,66],[w,alt(w)-29,66],[w,alt(w)-29,-348])
 }
 water.mesh(scene,false);
 let tree=new Batch();
 tree.b(0x514b32,0,.8,0,.35,2,.32);
 for(let j=0;j<3;j++){
 let y=1.2+j*1.33,r=2.07-j*.354;
 for(let i=0;i<7;i++){
 let a=i*(2*Math.PI/7)+j*.68,b=a+Math.PI*2/7;
 let col=tint([0x324b36,0x375b3c,0x4f6d42][j],.78+rand()*.32);
 tree.tri(col,[Math.cos(b)*r,y,Math.sin(b)*r],[Math.cos(a)*r,y,Math.sin(a)*r],[0,y+3.59,0])
 }
 }
 let woods=tree.inst(14800,false), nt=0;
 let leaf=new Batch(),gd=new T.IcosahedronGeometry(1,0);
 leaf.b(0x4d4a37,0,1.53,0,.46,3.18,.39);
 for(let i=0;i<4;i++)leaf.add(gd,[0x395b3c,0x496b40,0x5e8046,0x698843][i],Math.cos(i*2.3)*1.12,2.65+i*.985,Math.sin(i*2.3)*1.06,2.1,2.5,2.15,[0,i*1.4,0]);
 let leafy=leaf.inst(4800,false), nf=0;
 for(let i=0;i<500;i++){
 let x=rand()*8900-4000,z=(21+Math.pow(rand(),1.63)*560)*(rand()<.5?-1:1);
 for(let j=0;j<39&&nt<14800;j++){
 let X=x+rand()*109-54,Z=z+rand()*73-36;if(Math.abs(Z)<11)continue;
 let y=land(X,Z);if(y<alt(X)-27)continue;
 let sc=.60+rand()*.94,rz=rand()*Math.PI*2;
 if(nf<4800&&Math.abs(Z)<168&&noise(i,j)>.38)stamp(leafy,nf++,X,y-1.5,Z,0,sc,rz);else stamp(woods,nt++,X,y-1.39,Z,0,sc,rz)
 }
 }
 // Tile static woodland so a cab detail need not transform every tree in the valley.
 function tile(o,count){
  const grid=new Map(),transform=new T.Matrix4();
  for(let i=0;i<count;i++){
   o.getMatrixAt(i,transform);let a=transform.elements,k=Math.floor(a[12]/340)*100+Math.floor(a[14]/260);
   if(!grid.has(k))grid.set(k,[]);
   grid.get(k).push(i)
  }
  for(let group of grid.values()){
   let item=new T.InstancedMesh(o.geometry,flat,group.length);
   group.forEach((i,k)=>{o.getMatrixAt(i,transform);item.setMatrixAt(k,transform)});item.computeBoundingSphere();
   scene.add(item)
  }
  scene.remove(o);o.dispose()
 }
 tile(woods,nt);tile(leafy,nf);
 // Far bank hamlets, a few agricultural sheds and window groups.
 const farm=new Batch();
 for(let i=0;i<30;i++){
 let x=rand()*7600-3250,z=(rand()<.82?-1:1)*(151+rand()*130);
 for(let m=0;m<6;m++){
 let X=x+rand()*106-53,Z=z+rand()*48-24,y=land(X,Z);
 if(y<alt(X)-24||Math.abs(land(X-8,Z)-land(X+8,Z))>2.3||Math.abs(land(X,Z-6)-land(X,Z+6))>1.65)continue;
 let h=4+rand()*3,w=9+rand()*8;
 farm.b(tint(0xd9cead,.77+rand()*.29),X,y+h/2-4,Z,w,h+8,7);
 farm.b(rand()>.63?0x92503b:0x63747a,X,y+h,Z,w+.45,.78,7.64);
 for(let j=0;j<4;j++)farm.b(0x465154,X-w*.36+j*w*.24,y+h-1.82,Z+3.55,1.14,1.44,.12)
 }
 }
 farm.mesh(scene,false);}
 // Soft contact under rolling stock, independent of the terrain scale.
 let shadow=new Batch();shadow.b(0x222429,0,.004,0,11.36,.01,2.585);let shadows=shadow.inst(216,false);
 const modes=[
 [0,5.6,29,54,8.4,2.12,34],[109,2.5,35,49,10,2.05,35],
 [109,-17.67,4.95,.15,2.7,.77,31],[109,-9,112,64,32,1,40],
 [0,-1319,2420,6,39,0,41],[217,0,29,-58,13,2,37],null,[0,17,5,0,1,2,58],[0,-5,47,-48,13,1.9,41]
 ];
 let state=modes[0].slice(1),mode=0,lock=null,from=null,start=0,extra=0,tilt=0,zoom=1,W=0,H=0,hold=null;
 function choose(m,idx=null,now=false){
 const prevMode=mode;mode=m;extra=tilt=0;zoom=1;lock=idx;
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
 if(w!==W||h!==H){W=w;H=h;renderer.setPixelRatio(software?1:Math.min(1.77,window.devicePixelRatio||1));renderer.setSize(w,h,false);cam.aspect=w/h}
 const cab=mode===7&&!shot;
 let idx=lock===null?modes[mode][0]:lock;
 let axis=data.x-offset[idx],v=state;
 if(from){let t=s(sat((performance.now()-start)/820));v=state.map((a,i)=>mix(from[i],a,t));if(t>=1)from=null}
 let [dx,r,angle,elev,cy,fov]=shot||v;
 let focus=axis+dx,dy=alt(focus)+cy;
 let yaw=(angle+extra)*rad,pitch=(elev+tilt)*rad;
 r*=zoom*Math.max(1,(mode===4?1.83:1.64)/cam.aspect);
 let z=r*Math.cos(pitch);
 cam.fov=fov;cam.near=Math.max(.19,r/115);cam.far=7400;cam.updateProjectionMatrix();
 cam.position.set(focus+z*Math.sin(yaw),dy+r*Math.sin(pitch),z*Math.cos(yaw));cam.lookAt(focus,dy,0);
 let look=0,pitchcab=0;
 if(cab){
  look=Math.min(.32,Math.max(-.32,extra*.0037));pitchcab=Math.min(.13,Math.max(-.12,-tilt*.005));
  let eye=axis+16.54,bob=.003*Math.cos(axis*.52)+.002*Math.sin(axis*.774);
  cam.position.set(eye,alt(eye)+3.59+bob,.295);
  cam.lookAt(eye+30,cam.position.y+30*(grade(eye)-.132+pitchcab),.295-30*look+.012*Math.cos(eye*.34));
  cam.fov=(cam.aspect<1.48?72:68)*Math.min(1.11,Math.max(.64,zoom));cam.near=.27;cam.updateProjectionMatrix();
 }
 sky.position.copy(cam.position);scene.fog.density=mix(evening?.00167:.00123,.000153,sat(r/1780));
 valley?.(focus,r,cam,data.t);
 light.target.position.set(Math.round(focus),alt(focus),0);light.position.copy(light.target.position).add(evening?V(93,28,40):V(77,96,62));
 rails(focus);
 let ns=[0,0,0],nc=0;nRoll=0;
 fire.opacity=evening?.97:.64;skyGlass.color.set(evening?0xffb280:0xe7faff);
 for(let j=0;j<218;j++){
 let x=data.x-offset[j],y=alt(x),a=grade(x),dist=Math.abs(x-focus);
 if(!cab&&dist<62&&r<120)wheelsAt(x,y,a,j===0||j===109);
 if(j===0||j===109){
 let train=locos[+(j===109)];train.visible=!cab;train.position.set(x,y,0);train.rotation.z=a;continue
 }
 if(cab)continue;let k=dist<Math.min(79,r*1.05+22)&&r<160?2:dist<280&&r<600?1:0;stamp(cars[k],ns[k]++,x,y,0,a);
 stamp(shadows,nc++,x,y,0,a)
 }
 for(let i=0;i<3;i++)flush(cars[i],ns[i]);flush(shadows,nc);flush(rolling,nRoll);
 renderer.render(scene,cam);
 if(cab){if(!cockpit)cockpit=buildCab(T,renderer);cockpit(data,cam.aspect,evening,pitchcab,look)}
 }
 function project(x,h){
 let v=V(x,alt(x)+h,0).project(cam);return [(v.x+1)*W/2,(1-v.y)*H/2,v.z]
 }
 function dusk(on){evening=on;sky.material.uniforms.dusk.value=+on;scene.fog.color.set(on?0xe4a683:0xccdeec);
 light.color.set(on?0xffac66:0xfff1dd);light.intensity=on?2.75:2.53;amb.color.set(on?0x99b5e1:0xe7f2ff);amb.intensity=on?1.25:1.88;amb.groundColor.set(on?0x745f63:0xb6ada7)}
 dusk(false);return{choose,draw,renderer,project,software,dusk,inMotion:()=>!!(from||hold),reset:()=>{extra=tilt=0;zoom=1}}
}
