/* Schematic northern China valley. Ground, tree atlas, water and settlements
   are made locally from geometry and deterministic brush strokes. Heights
   of scenery never enter the physics or alter the supplied track profile. */
function makeValley({T,scene,V,C,rand,noise,n,mix,s,sat,alt,Batch,tint,stamp,flush,flat,tiny,software,railZ=()=>0}){
 const low=software||tiny, smooth=(v,a,b)=>s(sat((v-a)/(b-a))), pi=Math.PI;
 const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d')};
 const tiles=[],span=480,lo=-6240,hi=9120,step=low?10:7.5,N=(hi-lo)/step,side=span/step;
 const zs=[0];
 for(let z=0;z<4200;){z+=z<150?(low?6:4):z<320?10:z<680?21:z<1300?38:z<2360?72:133;zs.push(z)}
 zs.unshift(...zs.slice(1).reverse().map(x=>-x));
 const nz=zs.length,H=new Float32Array((N+1)*nz),X=Array.from({length:N+1},(_,i)=>lo+i*step);
 const track=X.map(alt);
 // A shallow channel winds across the alignment. Its waterline falls
 // downstream even where the railway climbs briefly over the river.
 const channel=x=>-61+94*Math.sin(.00294*x+1.12)+47*Math.sin(.00528*x-1.27)+13*Math.sin(.0129*x);
 const width=x=>30+12*Math.sin(.00635*x+.3)+8*n(.007*x,17.1)+3*Math.sin(.031*x);
 const level=x=>-28.5-.00893*Math.min(x,1520)-.00032*Math.max(0,x-1520)-.01018*Math.max(0,x-2310);
 const mid=X.map(channel),radius=X.map(width),waterY=X.map(level);
 const dusk={value:0},rain={value:0};
 const path=x=>72+8*Math.sin(.010*x+.4)+7*Math.sin(.0043*x)+Math.max(0,channel(x)+width(x)-14);
 const forest=(x,z)=>n(x*.007+25,z*.009)*.62+n(x*.018,z*.023+42)*.38;
 const ridged=(x,z)=>1-Math.abs(2*n(x,z)-1);
 for(let i=0;i<=N;i++){
  let x=X[i],bottom=track[i]-18+3.2*Math.sin(x*.005)+1.4*Math.sin(x*.017);
  for(let j=0;j<nz;j++){
   let z=zs[j],d=Math.abs(z),edge=Math.abs(z-mid[i])-radius[i],f=n(x*.0034,z*.0031);
   let fbank=bottom+1.2*n(x*.039,z*.044)+6.2*n(x*.0077,z*.0089);
   let h=fbank;
   if(d>33){
    const z0=d+15*Math.sin(x*.008+z*.0009)+42*(f-.5)-39*Math.sin(x*.0023+1.2),mask=smooth(z0,105,555);
    let warp=x+58*n(x*.005+3,z*.008),u=z+80*n(x*.0041,z*.0032);
    let hill=55+127*n(warp*.0039,u*.0048)+86*ridged(warp*.0028+3,u*.0034)+36*ridged(warp*.0097,u*.0098);
    let rock=34*ridged(warp*.023,u*.018)+12*n(x*.065,z*.059);
    h+=mask*(hill+rock*.83-62)+smooth(z0,230,1270)*(60+299*f+132*ridged(warp*.002,u*.0014))+smooth(z0,1100,3110)*(335+f*450);
    let fold=smooth(z0,119,280)*(1-smooth(z0,410,700));
    h+=fold*(18*ridged(x*.014,z*.003)+24*ridged(x*.007,z*.0044));
    h+=smooth(d,70,238)*(16*n(x*.016,z*.016)+9*f);
    // A broad farm road runs along the shelf, with a gentle graded cut.
    if(z>0)h=mix(bottom+4.5,h,smooth(Math.abs(z-path(x)),3,34));
   }
   if(edge<45){
    let bed=waterY[i]-5.4+1.85*n(x*.089,z*.067)+smooth(edge,-15,11)*6.8;
    h=mix(bed,h,smooth(edge,5,48));
   }
   H[i*nz+j]=h;
  }
 }
 // Interpolate in the very same triangle planes that are sent to WebGL.
 // Tree feet, house foundations and rock bases stay on the surface.
 function floorAt(x,z){
  let a=0,b=nz-1;
  while(b-a>1){let j=(a+b)>>1;if(z<zs[j])b=j;else a=j}
  let u=(x-lo)/step,i=Math.floor(u),p=i*nz+a,v=(z-zs[a])/(zs[b]-zs[a]);u-=i;
  return u+v<1?H[p]*(1-u-v)+u*H[p+nz]+v*H[p+1]:H[p+nz+1]*(u+v-1)+H[p+nz]*(1-v)+H[p+1]*(1-u)
 }
 // Repeating high-frequency grain is multiplied with non-repeating
 // valley colours. Texture mip levels keep thin grass from shimmering.
 const S=low?256:512,texels=new Uint8Array(S*S*4);
 function wrapNoise(u,v,size){
  let p=u*size,q=v*size,i=Math.floor(p),j=Math.floor(q),a=(i+1)%size,b=(j+1)%size;
  return mix(mix(noise(i,j),noise(a,j),s(p-i)),mix(noise(i,b),noise(a,b),s(p-i)),s(q-j))
 }
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){
  let u=i/S,v=j/S,k=(i+j*S)*4;
  let a=wrapNoise(u,v,8),b=wrapNoise(u,v,22),c=wrapNoise(u,v,70),t=wrapNoise(u,v,151),g=rand();
  let lum=108+a*42+b*46+c*56+t*32+g*44;
  texels[k]=Math.min(255,lum+30*(a-.5));texels[k+1]=Math.min(255,lum+9*(c-.5));
  texels[k+2]=Math.min(255,lum+18*(b-.5));texels[k+3]=255
 }
 const detail=new T.DataTexture(texels,S,S);
 detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.generateMipmaps=true;
 detail.magFilter=T.LinearFilter;detail.minFilter=T.LinearMipmapLinearFilter;detail.needsUpdate=true;
 // Soft ground-shadow atlas. A long projected shadow beneath the bridge
 // and at the foot of each tree costs no additional real-time shadow pass.
 const ao=canvas(4096,512),xmin=-4400,xmax=6540,zmax=572;
 ao.fillStyle='white';ao.fillRect(0,0,ao.canvas.width,ao.canvas.height);
 ao.scale(ao.canvas.width/(xmax-xmin),ao.canvas.height/(2*zmax));ao.translate(-xmin,zmax);
 function band(z,alpha){
  ao.beginPath();
  for(let x=-4380;x<=xmax+30;x+=30){
   let center=railZ(x),xx=x-14,y=center-12;
   for(let j=0;j<2;j++){
    let h=alt(x)-Math.max(floorAt(xx,y),level(xx));xx=x-h*.73;y=center-h*.6774
   }
   if(x===-4380)ao.moveTo(xx,y);else ao.lineTo(xx,y);
   if(z<8){ao.lineTo(x,center);ao.lineTo(xx,y)}
  }
  ao.strokeStyle=alpha;ao.lineWidth=z;ao.stroke()
 }
 band(11,'rgba(26,30,49,.26)');band(5.6,'rgba(20,24,39,.66)');
 const shade=canvas(48,48),gr=shade.createRadialGradient(24,24,1,24,24,24);
 gr.addColorStop(0,'rgba(8,15,22,.93)');gr.addColorStop(.48,'rgba(9,16,23,.64)');gr.addColorStop(1,'rgba(15,25,30,0)');
 shade.fillStyle=gr;shade.fillRect(0,0,48,48);
 function darken(x,z,h){
  ao.drawImage(shade.canvas,x-h*.81,z-h*.76,h*1.12,h*1.08);
  ao.drawImage(shade.canvas,x-h*.43,z-h*.43,h*.86,h*.86)
 }
 const atlas=new T.CanvasTexture(ao.canvas);atlas.flipY=false;atlas.channel=1;
 const landMat=new T.MeshLambertMaterial({vertexColors:true,map:detail,aoMap:atlas,aoMapIntensity:.78});
 // Blend cliff, hillside and plateau projections so even a steep bank
 // retains a grain at the correct scale. Keep the field rows in world space.
 landMat.onBeforeCompile=sh=>{
  sh.uniforms.wet=rain;sh.uniforms.contact= {value:atlas};
  sh.vertexShader='varying vec3 earthP,earthN; varying vec2 shadowCoord,accessRoad;\n'+sh.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nearthP=position;earthN=normal;shadowCoord=vec2((position.x+4400.)/10940.,.5+position.z/1144.);accessRoad=uv;');
  sh.fragmentShader='varying vec3 earthP,earthN;varying vec2 shadowCoord,accessRoad;uniform float wet;uniform sampler2D contact;\n'+sh.fragmentShader
   .replace('#include <map_fragment>','')
   .replace('#include <color_fragment>',[
    '#include <color_fragment>',
    'vec3 P=earthP;',
    'vec3 weight=earthN*earthN;weight=weight/max(dot(weight,vec3(1.)),.01);',
    'float detailA=texture2D(map,P.xz*.020).r;',
    'float detailB=texture2D(map,P.zy*vec2(.012,.056)).r;',
    'float detailC=texture2D(map,P.xy*vec2(.014,.064)).r;',
    'float grain=dot(weight,vec3(detailB,detailA,detailC));',
    'float macro=texture2D(map,vec2(P.x*.0032-P.z*.0024,(P.z+P.y*.67)*.0039)).r;',
    'float cliff=smoothstep(.11,.63,1.-weight.y);',
    'float shelf=sin(P.y*1.31+P.z*.085+P.x*.013+macro*3.4);',
    'float stratum=cliff*(.05*shelf-.16*(1.-smoothstep(-1.,-.76,shelf)));',
    'float key=texture2D(contact,shadowCoord).r;',
    'vec3 base=vec3(clamp(.87+1.64*(grain-.84)+1.19*(macro-.84)+stratum,.42,1.29));',
    'base*=mix(vec3(1.),vec3(.73,.79,.86),wet);',
    'base*=mix(.52,1.,key);',
    'base*=mix(vec3(1.),vec3(1.09,1.,.9),cliff);',
    'diffuseColor.rgb*=base;',
    'float trackDist=abs(accessRoad.x);',
    'float lane=1.-smoothstep(2.5,3.28,trackDist);',
    'float shoulder=1.-smoothstep(3.36,5.89+2.*(grain-.84),trackDist);',
    'float rut=1.-smoothstep(.08,.39,abs(trackDist-1.01));',
    'float gravel=texture2D(map,P.xz*.17).r;',
    'vec3 pavement=vec3(.42,.365,.287)*(.94+.94*(gravel-.84)+.13*rut);',
    'diffuseColor.rgb=mix(diffuseColor.rgb,base*mix(vec3(.48,.38,.235),pavement,lane),shoulder);',
    'float furrow=(1.-smoothstep(.92,1.,abs(sin((P.x*.37+P.z)*2.75))))*.16;',
    'diffuseColor.rgb*=1.-furrow*accessRoad.y*(1.-smoothstep(90.,248.,length(cameraPosition-P)));'
   ].join('\n'));
 };
 const green=C(0x758e4e),dry=C(0xb7a65e),spruce=C(0x345445),dust=C(0xb8ab90),crag=C(0x897f71),high=C(0x4d6870),snow=C(0x88959a);
 const color=C(0),normal=V();
 function terrainTile(i0,i1,j0,j1){
  const W=j1-j0+1,m=(i1-i0+1)*W;
  let p=new Float32Array(m*3),rgb=new Float32Array(m*3),norm=new Float32Array(m*3);
  let uv=new Float32Array(m*2),uv1=new Float32Array(m*2),ids=new Uint16Array((i1-i0)*(W-1)*6);
  for(let i=i0,k=0,q=0;i<=i1;i++)for(let j=j0;j<=j1;j++,k++){
   let x=X[i],z=zs[j],d=Math.abs(z),y=H[i*nz+j],h=y-track[i];
   let a=Math.max(0,j-1),b=Math.min(nz-1,j+1),l=Math.max(0,i-1),r=Math.min(N,i+1);
   const dx=(H[l*nz+j]-H[r*nz+j])/(X[r]-X[l]),dz=(H[i*nz+a]-H[i*nz+b])/(zs[b]-zs[a]);
   normal.set(dx,1,dz).normalize().toArray(norm,k*3);
   let f=forest(x,z),thick=smooth(f,.46,.66),frost=smooth(h,275,650),stone=smooth(1-normal.y,.123,.42);
   color.copy(green).lerp(dry,smooth(n(x*.0121+11,z*.0094),.24,.92));
   if(d<148&&f<.55){
    let alpha=(1-smooth(d,88,148))*smooth(h,-25,-15)*(1-smooth(h,-6,8));
    let field=noise(Math.floor((x+.23*z)/74),Math.floor((z+.09*x)/38));
    color.lerp(field<.34?green:field<.74?dry:dust,alpha*.61)
   }
   color.lerp(spruce,Math.min(.98,thick*.86+smooth(d,96,446)*.41));
   color.lerp(crag,stone*.86).lerp(high,frost*.81).lerp(snow,smooth(h,570,960)*.71);
   color.lerp(dust,1-smooth(y-waterY[i],1.4,4.6));
   let relief=(dx+dz)*.061;
   let under=sat((H[l*nz+j]+H[r*nz+j]+H[i*nz+a]+H[i*nz+b]-4*y)/22);
   color.multiplyScalar((1.06+.33*(n(x*.044,z*.04)-.5)+.12*(noise(i,j)-.5)+Math.min(.11,Math.max(-.10,relief)))*(1-.28*under));
   color.toArray(rgb,k*3);
   p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z;
   uv[k*2]=z-path(x);uv[k*2+1]=sat(1-Math.abs(y-track[i]+13)*.14)*(1-smooth(f,.38,.59));
   uv1[k*2]=sat((x-xmin)/(xmax-xmin));uv1[k*2+1]=sat(.5+z/(2*zmax));
   if(i<i1&&j<j1){
    ids[q++]=k;ids[q++]=k+1;ids[q++]=k+W;
    ids[q++]=k+1;ids[q++]=k+W+1;ids[q++]=k+W
   }
  }
  const geo=new T.BufferGeometry();
  for(let [id,data,width] of [['position',p,3],['normal',norm,3],['color',rgb,3],['uv',uv,2],['uv1',uv1,2]])geo.setAttribute(id,new T.BufferAttribute(data,width));
  geo.setIndex(new T.BufferAttribute(ids,1));
  let o=new T.Mesh(geo,landMat);o.receiveShadow=true;scene.add(o);tiles.push([o,(X[i0]+X[i1])/2,0])
 }
 const split=zs.findIndex(x=>x>=535),bands=[0,nz-1-split,split,nz-1];
 for(let i=0;i<N;i+=side)for(let t=0;t<3;t++)terrainTile(i,i+side,bands[t],bands[t+1]);
 // Fine river ripples, skylight reflection that increases at glancing angles,
 // and shallow, silty margins. No mirror pass or remote sky texture.
 const waterMat=new T.MeshPhongMaterial({color:0xffffff,vertexColors:true,aoMap:atlas,aoMapIntensity:1.1,specular:0x536862,shininess:57});
 const clock={value:0};
 waterMat.onBeforeCompile=sh=>{
  sh.uniforms.rippleGrain={value:detail};sh.uniforms.drift=clock;sh.uniforms.wet=rain;sh.uniforms.dusk=dusk;sh.uniforms.bridgeAO={value:atlas};
  sh.vertexShader='varying vec2 riverUV;varying float riverSide;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriverUV=position.xz;riverSide=color.g-color.b;');
  sh.fragmentShader='varying vec2 riverUV;varying float riverSide;uniform sampler2D rippleGrain,bridgeAO;uniform float drift,wet,dusk;\n'+sh.fragmentShader
   .replace('#include <normal_fragment_maps>',[
    '#include <normal_fragment_maps>',
    'vec2 ruv=riverUV+vec2(drift*.35,0.);',
    'float rn=texture2D(rippleGrain,ruv*vec2(.035,.117)).r-.84;',
    'float rm=texture2D(rippleGrain,(riverUV.yx-vec2(0.,drift*.24))*vec2(.073,.009)).r-.84;',
    'float rw=texture2D(rippleGrain,ruv*vec2(.014,.032)+drift*.002).r-.84;',
    'normal=normalize(normal+(1.+wet*.62)*mat3(viewMatrix)*vec3(rn*.61+rw*.21,0.,rm*.56));'
   ].join('\n'))
   .replace('#include <opaque_fragment>',[
    'float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);',
    'vec3 horizon=mix(vec3(.48,.67,.77),vec3(.99,.49,.21),dusk);',
    'horizon=mix(horizon,vec3(.3,.37,.41),wet*.66);',
    'float bank=smoothstep(-.05,.039,riverSide+rn*.071);',
    'float glint=smoothstep(.09,.18,rn+rm*.3+rw*.26);',
    'outgoingLight=mix(outgoingLight*(.94+rw*.6),horizon,(.075+.78*fr)*(1.-.76*bank));',
    'outgoingLight+=horizon*(glint*.28+smoothstep(.68,.98,bank)*.09);',
    'vec2 underpass=(riverUV+vec2(rn,rm)*3.8+vec2(4400.,572.))/vec2(10940.,1144.);',
    'float shadeWater=1.-texture2D(bridgeAO,underpass).r;',
    'outgoingLight*=mix(vec3(1.),vec3(.34,.43,.54),shadeWater*(1.-.48*wet));',
    '#include <opaque_fragment>'
   ].join('\n'))
 };
 {
  let pos=[],col=[],u=[],ix=[];
  for(let i=0;i<=N;i++)for(let j=0;j<9;j++){
   const x=X[i],z=mid[i]+(j-4)*(radius[i]+7)/3;
   pos.push(x,waterY[i],z);u.push(sat((x-xmin)/(xmax-xmin)),sat(.5+z/(2*zmax)));
   const deep=smooth(radius[i]-Math.abs(z-mid[i]),-4,14);
   color.setHex(0x83a991).lerp(C(0x246376),deep).multiplyScalar(.75+.34*n(.03*x,z*.021));col.push(color.r,color.g,color.b);
   let k=i*9+j;if(i<N&&j<8)ix.push(k,k+1,k+9,k+1,k+10,k+9)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('uv1',new T.Float32BufferAttribute(u,2));
  geo.setIndex(ix);geo.computeVertexNormals();let o=new T.Mesh(geo,waterMat);o.receiveShadow=true;scene.add(o)
 }
 // A few low pitched-roof courtyards sit on flat benches, clear of water.
 const homes=[],lights=[],rotors=[];
 const windowMat=new T.MeshBasicMaterial({color:0xffc96e});
 for(let i=-14;i<=28;i++){
  let x=i*210+37*rand(),z=(i%3?1:-1)*(62+46*rand()),b=new Batch(),count=0,glow=new Batch();
  if(!i){x=55;z=-68}
  if(i%3&&Math.abs(channel(x+26)-z)<width(x)+43)z=-86;
  for(let j=0;j<8;j++){
   let X=x+20*(j%4)+rand()*3,Z=z+16*Math.floor(j/4)+rand()*2;
   if(Math.abs(channel(X)-Z)<width(X)+30||Math.abs(path(X)-Z)<14||Math.abs(Z-railZ(X))<21)continue;
   const corners=[floorAt(X-7,Z-5),floorAt(X-7,Z+5),floorAt(X+7,Z-5),floorAt(X+7,Z+5)];
   let Y=Math.max(...corners);
   if(Y-Math.min(...corners)>2.9||Y>alt(X)+6)continue;
   let w=10+rand()*3,h=3.72+rand()*.73+(rand()<.24?2.95:0);
   b.b(0xc8bfa9,X,Y+h/2-2,Z,w,h+4,7.4);
   b.b(0x887861,X,Y-1.36,Z,w+.23,3,7.61);
   let roof=[0x76544a,0x32475b,0x40586a,0x965945,0x365873][Math.floor(5*rand())];
   for(let side of [-1,1]){
    b.b(roof,X,Y+h+.52,Z+side*2,w+.8,.35,4.31,[side*.31,0,0]);
    for(let m=-2;m<=2;m++){
     b.b(0x404a4c,X+m*1.88,Y+(m===1?1.48:2.19),Z+side*3.73,m===1?1.24:1.12,m===1?2.91:1.44,.16);
     b.b(0xafa58f,X+m*1.88,Y+2.18,Z+side*3.84,.064,1.49,.06)
     if(m!==1&&rand()<.48)glow.b(0xffffff,X+m*1.88,Y+2.19,Z+side*3.83,1.08,1.36,.023);
     if(h>6){
      b.b(0x38454a,X+m*1.88,Y+5.09,Z+side*3.73,1.12,1.44,.16);
      if(rand()<.4)glow.b(0xffffff,X+m*1.88,Y+5.09,Z+side*3.83,1.06,1.36,.023)
     }
    }
    let A=[X+side*w/2,Y+h,Z-3.7],B=[A[0],Y+h+1.05,Z],D=[A[0],Y+h,Z+3.7];
    b.tri(0xb2a895,A,B,D)
   }
   b.b(0x897663,X+w*.32,Y+h+1.13,Z-1.8,.62,2,.57);
   b.b(0xc6ba99,X,Y-.8,Z+6.5,13,4.1,.25);
   b.b(0x605953,X,Y+1.3,Z+6.5,13.2,.18,.42);
   b.b(0xd0c5a7,X-6.48,Y-.8,Z+3.4,.25,4.1,6.4);
   b.b(0x555246,X+2,Y+.32,Z+6.63,2,1.88,.16);
   b.b(0xa45836,X+1.98,Y+1.54,Z+6.4,2.77,.28,1.16);
   homes.push([X,Z]);count++;darken(X,Z,15)
  }
  if(count){let o=b.mesh(scene,false);tiles.push([o,x,1])}
  if(glow.p.length){let o=glow.mesh(scene,false,windowMat);lights.push([o,x])}
 }
 // Telegraph poles beside the service road, with suspended conductors.
 for(let i=-8;i<14;i++){
  let b=new Batch();
  for(let j=0;j<12;j++){
   let x=i*480+j*40,z=path(x)+5.3,y=floorAt(x,z),p=x+40,q=path(p)+5.3,v=floorAt(p,q);
   b.b(0x7c7160,x,y+2.3,z,.2,10,.2);
   b.b(0x575451,x,y+6.83,z,.17,.16,2.56);
   for(let k of [-1,1]){
    b.b(0xc0bba6,x,y+7.02,z+k,.18,.32,.18);
    if(!low){
     b.rod(0x4d4c42,.021,[x,y+7.13,z+k],[x+20,(v+y)/2+6.16,(z+q)/2+k]);
     b.rod(0x4d4c42,.021,[x+20,(v+y)/2+6.16,(z+q)/2+k],[p,v+7.13,q+k])
    }
   }
  }
  tiles.push([b.mesh(scene,false),i*480+240,1])
 }
 // Ridge-top wind farms mark the successive valley reaches. Bearings are
 // placed on local summits and all rotors turn with simulation time.
 const mast=new T.CylinderGeometry(1.1,2.55,88,10);
 for(let i=-2;i<=4;i++){
  let sign=Math.abs(i)%2===0?-1:1,b=new Batch(),farm=new T.Group();
  scene.add(farm);
  for(let j=0;j<4;j++){
   let x=i*1510+j*183+284,z=sign*(267+rand()*107),y=floorAt(x,z),h=74+rand()*18;
   for(let k=0;k<9;k++){
    let u=x+rand()*46-23,v=z+rand()*40-20,m=floorAt(u,v);
    if(m>y){x=u;z=v;y=m}
   }
   b.add(mast,0xdbdedb,x,y+h*.5-4,z,1,(h+8)/88,1);
   b.b(0xdedfd8,x,y+h,z,3.1,3.51,10);
   let hub=new Batch();
   hub.cyl(0xe9eae7,0,0,0,2,2.5,1);
   for(let k=0;k<3;k++){
    const a=k*2*pi/3,ph=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),v*Math.cos(a)+u*Math.sin(a),0];
    hub.quad(0xe7e6de,ph(-.76,0),ph(-1.6,10),ph(2.32,10),ph(.74,0));
    hub.quad(0xe7e6de,ph(-1.6,10),ph(.5,36),ph(1.62,36),ph(2.32,10));
    hub.quad(0xbe4c35,ph(.5,36),ph(1.68,40),ph(2.12,40),ph(1.62,36))
   }
   let rotor=hub.mesh(farm,false);rotor.position.set(x,y+h,z-sign*5.61);
   rotors.push([rotor,x,rand()*6,.58+rand()*.13])
  }
  b.mesh(farm,false);
  tiles.push([farm,i*1510+540,3])
 }
 // Stone bars, gravel fans and broken outcrop faces. Each boulder starts
 // partly underground even on inclined channel banks.
 const shards=new T.DodecahedronGeometry(1,0),pebble=new T.IcosahedronGeometry(1,0);
 const rockMat=new T.MeshLambertMaterial();
 const rockTiles=new Map();
 function rock(x,z,r,cliff){
  if(Math.abs(z-railZ(x))<5+r||Math.abs(z-path(x))<5+r)return;
  let y=floorAt(x,z),w=level(x);if(y+r<w-.65||y>w+3.8&&!cliff)return;
  const key=Math.floor(x/span),arr=rockTiles.get(key)||[];
  let tone=cliff?0x83745f:y<w+.72?0x686759:0xb0a48c;
  arr.push([x,y-(cliff?.33:.12)*r,z,r,tone]);rockTiles.set(key,arr);
  darken(x,z,(cliff?3.15:2.02)*r)
 }
 for(let i=-3740;i<6370;i+=low?7.5:5.8)for(let sign of [-1,1]){
  let z=channel(i)+sign*(width(i)+rand()*6);
  if(n(i*.024,sign*38)<.38)continue;
  let h=.56+rand()*1.35;
  for(let j=0;j<5;j++)rock(i+rand()*7-3.5,z+rand()*6-3,h*(.29+rand()*.93),false)
 }
 for(let i=0;i<458;i++){
  const x=-3730+rand()*9980,z=(rand()<.5?-1:1)*(148+rand()*209);
  if(Math.abs(floorAt(x,z+8)-floorAt(x,z-8))<8)continue;
  let size=4+rand()*9;
  for(let j=0;j<14;j++)rock(x+32*rand()-16,z+rand()*12-6,size*(.4+.76*rand()),true)
 }
 const temp=new T.Object3D();
 for(let [key,arr] of rockTiles){
  let mesh=new T.InstancedMesh(low?pebble:shards,rockMat,arr.length);
  arr.forEach(([x,y,z,r,tone],i)=>{
   temp.position.set(x,y,z);temp.rotation.set(rand()*.54,rand()*6,rand()*.57);temp.scale.set(r*1.33,r*(.44+rand()*.51),r*.86);
   temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,tint(tone,.56+.69*rand()))
  });
  scene.add(mesh);tiles.push([mesh,(key+.5)*span,2])
 }
 // The texture atlas is drawn once. The intersecting branch planes keep
 // their orientation to the land rather than rotating with the camera.
 const A=low?192:256,leaf=canvas(4*A,A);
 function drawSpecies(id){
  leaf.save();leaf.translate(id*A,0);leaf.scale(A/256,A/256);
  leaf.fillStyle='#43382c';leaf.beginPath();leaf.moveTo(119,256);leaf.lineTo(130,31);leaf.lineTo(138,256);leaf.fill();
  const palette=[
   ['#172f29','#29493b','#486e47','#769350','#a3b164'],
   ['#263b2c','#425533','#6c8343','#9bac58','#c6c770'],
   ['#16342f','#2d5140','#466d47','#728945','#91ae62'],
   ['#25412c','#4e6533','#7e9447','#a2b94f','#d4cc6d']
  ][id];
  let lobes=[];
  for(let i=0;i<85;i++){
   let u=rand(),d=rand()*2-1,y=34+u*179;
   let r=[.29,.58,.48,.69][id]*115*(id===2?(.12+u):Math.sqrt(1-Math.pow(u*2-1,2)));
   let x=128+d*r,w=(id===0?14:23)*(.41+.59*rand());
   leaf.lineWidth=1.3+rand()*1.62;leaf.strokeStyle='#494933';leaf.beginPath();leaf.moveTo(128,Math.min(234,y+Math.abs(d)*31));leaf.lineTo(x,y);leaf.stroke();
   lobes.push([x,y,w])
  }
  lobes.sort((a,b)=>b[1]-a[1]);
  for(let [x,y,w] of lobes){
   let value=.42+(.5-x/256)*.52+(.5-y/256)*.78+(rand()-.5)*.43;
   for(let k=0;k<78;k++){
    let a=2*pi*rand(),r=Math.sqrt(rand())*w,xx=Math.cos(a)*r,yy=Math.sin(a)*r*1.2;
    let q=Math.max(0,Math.min(4,Math.floor(3.25*(value+.19*rand()-.24*yy/w))));
    leaf.fillStyle=palette[q];let j=1+rand()*(k<31?6:2.7);
    leaf.beginPath();leaf.arc(x+xx,y+yy,j,0,pi*2);leaf.fill()
   }
  }
  leaf.restore()
 }
 for(let i=0;i<4;i++)drawSpecies(i);
 const leaves=new T.CanvasTexture(leaf.canvas);leaves.colorSpace=T.SRGBColorSpace;
 const leafMat=new T.MeshBasicMaterial({map:leaves,vertexColors:true,alphaTest:.43,side:T.DoubleSide});
 const groups=new Map(),scrub=new Map();
 function grow(x,z,h,id,bush=false){
  if(Math.abs(z-railZ(x))<12||Math.abs(z-channel(x))<width(x)+(bush?2:7)||Math.abs(z-path(x))<6)return;
  const y=floorAt(x,z);
  if(y<level(x)+(bush?.35:1.7)||Math.abs(y-floorAt(x+2,z))>2.37||homes.some(([u,v])=>Math.abs(x-u)<9&&Math.abs(z-v)<8))return;
  const tile=Math.floor(x/span);
  const phase=rand()*pi,light=.56+.45*rand(),w=h*(bush?.78+rand()*.21:.42+.13*rand());
  if(bush){
   const patch=scrub.get(tile)||[];
   patch.push([x,y,z,h,w,phase,light,id]);scrub.set(tile,patch);
   darken(x,z,h*1.96);return
  }
  const g=groups.get(tile)||{p:[],uv:[],c:[],i:[]};groups.set(tile,g);
  for(let j=0;j<2;j++){
   let a=phase+j*pi/2,u=Math.cos(a)*w,v=Math.sin(a)*w,k=g.p.length/3;
   let base=y-h*.108,top=base+h;
   g.p.push(x-u,base,z-v,x+u,base,z+v,x+u,top,z+v,x-u,top,z-v);
   let l=(id+.004)*.25,r=(id+.996)*.25;g.uv.push(l,0,r,0,r,1,l,1);
   g.i.push(k,k+1,k+2,k,k+2,k+3);
   for(let factor of [.29,.31,1.23,1.19]){
    let lum=light*factor;g.c.push(lum,lum,lum)
   }
  }
  darken(x,z,Math.max(h,4.7))
 }
 for(let i=0;i<(low?1140:1530);i++){
  let x=-3700+rand()*10140,z=(rand()<.56?-1:1)*(26+Math.pow(rand(),1.2)*412);
  if(forest(x,z)<.36)continue;
  let id=Math.floor(rand()*4),base=7+rand()*6;
  for(let j=0;j<44;j++){
   let xx=x+rand()*87-44,zz=z+rand()*61-31;
   if(forest(xx,zz)<.32)continue;
   grow(xx,zz,base*(.6+.7*rand()),rand()<.8?id:Math.floor(rand()*4));
   if(j%4===1)grow(xx+3,zz+2,2.6+rand()*2.6,2,true)
  }
 }
 // Willows grow in small runs along each side of the channel.
 for(let i=-3750;i<6390;i+=3.8)for(let k of [-1,1]){
  let x=i+rand()*2,z=channel(x)+k*(width(x)+12+rand()*13);
  if(n(i*.017,k*51)>.37)grow(x,z,5.8+rand()*6.3,rand()<.59?0:1);
  for(let j=0;j<2;j++)grow(x+rand()*2,channel(x)+k*(width(x)+4+rand()*11),1.7+rand()*2.68,rand()<.38?1:3,true)
 }
 // Low foliage has a solid lobed crown, including when viewed from above.
 const crown=new T.IcosahedronGeometry(1,1),leavesPos=crown.attributes.position,greens=[];
 for(let k=0;k<leavesPos.count;k++){
  let x=leavesPos.getX(k),y=leavesPos.getY(k),z=leavesPos.getZ(k);
  let l=n(11*x+4*z,9*y+4*z),a=.81+.36*l;
  leavesPos.setXYZ(k,x*a,y*a,z*a);
  let lum=.51+.41*y+.42*l;greens.push(lum,lum,.87*lum)
 }
 crown.setAttribute('color',new T.Float32BufferAttribute(greens,3));
 const shrubMat=new T.MeshLambertMaterial({vertexColors:true});
 for(let [tile,patch] of scrub){
  const clumps=new T.InstancedMesh(crown,shrubMat,patch.length*3);
  let k=0;
  for(let [x,y,z,h,w,a,light,id] of patch)for(let j=-1;j<=1;j++){
   const u=x+j*.44*w*Math.cos(a),v=z+j*.44*w*Math.sin(a),scale=j?.77:1;
   temp.position.set(u,floorAt(u,v)+h*.17*scale,v);temp.rotation.set(.09,a+j,.07);
   temp.scale.set(.52*w*scale,.46*h*scale,.49*w*scale);temp.updateMatrix();
   clumps.setMatrixAt(k,temp.matrix);clumps.setColorAt(k++,tint([0x698741,0x8d9c4d,0x426a3e,0x7d9245][id],light*(1+.13*j)))
  }
  scene.add(clumps);tiles.push([clumps,(tile+.5)*span,2])
 }
 for(let [i,a] of groups){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(a.c,3));geo.setIndex(a.i);
  let tree=new T.Mesh(geo,leafMat);scene.add(tree);tiles.push([tree,(i+.5)*span,2])
 }
 atlas.needsUpdate=true;
 return (focus,r,cam,t,evening=false,weather=false)=>{
  clock.value=Number.isFinite(t)?t:focus*.025;
  dusk.value=evening?1:0;rain.value=weather?1:0;
  leafMat.color.setHex(evening?0xbd947a:weather?0xa8b8c1:0xffffff);
  for(let [o,x] of lights)o.visible=!!evening&&Math.abs(x-focus)<1200+r;
  for(let [o,x,phase,rate] of rotors){
   o.rotation.z=phase+clock.value*rate
  }
  let range=mix(1370,6800,sat(r/1410));
  for(const [o,x,kind] of tiles){
   let limit=kind===2?Math.min(range,1180+Math.min(900,r)):range;
   o.visible=Math.abs(x-focus)<limit+.5*span;
  }
 }
}
