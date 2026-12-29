/* Schematic northern China valley. Ground, tree atlas, water and settlements
   are made locally from geometry and deterministic brush strokes. Heights
   of scenery never enter the physics or alter the supplied track profile. */
function makeValley({T,scene,V,C,rand,noise,n,mix,s,sat,alt,Batch,tint,stamp,flush,flat,tiny,software}){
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
 const forest=(x,z)=>n(x*.007+25,z*.009)*.62+n(x*.018,z*.023+42)*.38;
 const ridged=(x,z)=>1-Math.abs(2*n(x,z)-1);
 for(let i=0;i<=N;i++){
  let x=X[i],bottom=track[i]-18+3.2*Math.sin(x*.005)+1.4*Math.sin(x*.017);
  for(let j=0;j<nz;j++){
   let z=zs[j],d=Math.abs(z),edge=Math.abs(z-mid[i])-radius[i],f=n(x*.0034,z*.0031);
   let fbank=bottom+2.1*n(x*.039,z*.044)+6.9*n(x*.0077,z*.0089);
   let h=fbank;
   if(d>33){
    const z0=d+20*Math.sin(x*.008+z*.0009)+55*(f-.5),mask=smooth(z0,50,435);
    let warp=x+58*n(x*.005+3,z*.008),u=z+80*n(x*.0041,z*.0032);
    let hill=63+124*n(warp*.0039,u*.0048)+90*ridged(warp*.0028+3,u*.0034)+31*ridged(warp*.0097,u*.0098);
    let rock=34*ridged(warp*.023,u*.018)+12*n(x*.065,z*.059);
    h+=mask*(hill+rock*.77-65)+smooth(z0,166,1170)*(80+333*f+140*ridged(warp*.002,u*.0014))+smooth(z0,1100,3110)*(335+f*450);
    h+=smooth(z0,18,225)*(13*n(x*.016,z*.016)+9*f);
   }
   if(edge<45){
    let bed=waterY[i]-4.5+2*n(x*.089,z*.067)+smooth(edge,-14,9)*6.1;
    h=mix(bed,h,smooth(edge,0,45));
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
 const ao=canvas(low?2048:4096,low?256:512),xmin=-4400,xmax=6540,zmax=572;
 ao.fillStyle='white';ao.fillRect(0,0,ao.canvas.width,ao.canvas.height);
 ao.scale(ao.canvas.width/(xmax-xmin),ao.canvas.height/(2*zmax));ao.translate(-xmin,zmax);
 function band(z,alpha){
  ao.beginPath();
  for(let x=xmin;x<=xmax+30;x+=30){
   let xx=x-14,y=z;
   for(let j=0;j<2;j++){
    let h=alt(x)-Math.max(floorAt(xx,y),level(xx));xx=x-h*.73;y=-h*.6774
   }
   if(x===xmin)ao.moveTo(xx,y);else ao.lineTo(xx,y);
   if(z<8){ao.lineTo(x,0);ao.lineTo(xx,y)}
  }
  ao.strokeStyle=alpha;ao.lineWidth=z;ao.stroke()
 }
 band(11,'rgba(26,30,49,.26)');band(5.6,'rgba(20,24,39,.66)');
 const shade=canvas(48,48),gr=shade.createRadialGradient(24,24,1,24,24,24);
 gr.addColorStop(0,'rgba(8,15,22,.93)');gr.addColorStop(.48,'rgba(9,16,23,.64)');gr.addColorStop(1,'rgba(15,25,30,0)');
 shade.fillStyle=gr;shade.fillRect(0,0,48,48);
 const darken=(x,z,h)=>ao.drawImage(shade.canvas,x-h*.94,z-h*.87,h*1.31,h*1.23);
 const atlas=new T.CanvasTexture(ao.canvas);atlas.flipY=false;atlas.channel=1;
 const landMat=new T.MeshLambertMaterial({vertexColors:true,map:detail,aoMap:atlas,aoMapIntensity:1.15});
 const green=C(0x829550),dry=C(0xc1b26d),spruce=C(0x3e6652),dust=C(0xb2a07c),crag=C(0x8e8272),high=C(0x567076),snow=C(0x88959a);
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
   color.lerp(spruce,Math.min(.98,thick*.82+smooth(d,105,450)*.31));
   color.lerp(crag,stone*.86).lerp(high,frost*.81).lerp(snow,smooth(h,570,960)*.71);
   color.lerp(dust,1-smooth(y-waterY[i],1.3,6.6));
   let relief=(dx+dz)*.061;
   let under=sat((H[l*nz+j]+H[r*nz+j]+H[i*nz+a]+H[i*nz+b]-4*y)/22);
   color.multiplyScalar((1.06+.33*(n(x*.044,z*.04)-.5)+.12*(noise(i,j)-.5)+Math.min(.11,Math.max(-.10,relief)))*(1-.28*under));
   color.toArray(rgb,k*3);
   p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z;
   uv[k*2]=(x+.12*z)/48;uv[k*2+1]=(z-.12*x+.43*y)/48;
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
  sh.uniforms.rippleGrain={value:detail};sh.uniforms.drift=clock;
  sh.vertexShader='varying vec2 riverUV;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriverUV=position.xz;');
  sh.fragmentShader='varying vec2 riverUV;uniform sampler2D rippleGrain;uniform float drift;\n'+sh.fragmentShader
   .replace('#include <normal_fragment_maps>',[
    '#include <normal_fragment_maps>',
    'vec2 ruv=riverUV+vec2(drift*.35,0.);',
    'float rn=texture2D(rippleGrain,ruv*vec2(.035,.117)).r-.84;',
    'float rm=texture2D(rippleGrain,(riverUV.yx-vec2(0.,drift*.24))*vec2(.073,.009)).r-.84;',
    'normal=normalize(normal+mat3(viewMatrix)*vec3(rn*.51,0.,rm*.46));'
   ].join('\n'))
   .replace('#include <opaque_fragment>',[
    'float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);',
    'outgoingLight=mix(outgoingLight,vec3(.38,.54,.62),.05+.72*fr);',
    '#include <opaque_fragment>'
   ].join('\n'))
 };
 {
  let pos=[],col=[],u=[],ix=[];
  for(let i=0;i<=N;i++)for(let j=0;j<9;j++){
   const x=X[i],z=mid[i]+(j-4)*(radius[i]+7)/3;
   pos.push(x,waterY[i],z);u.push(sat((x-xmin)/(xmax-xmin)),sat(.5+z/(2*zmax)));
   const deep=smooth(radius[i]-Math.abs(z-mid[i]),-4,14);
   color.setHex(0x81a598).lerp(C(0x377588),deep).multiplyScalar(.8+.24*n(.03*x,z*.021));col.push(color.r,color.g,color.b);
   let k=i*9+j;if(i<N&&j<8)ix.push(k,k+1,k+9,k+1,k+10,k+9)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('uv1',new T.Float32BufferAttribute(u,2));
  geo.setIndex(ix);geo.computeVertexNormals();let o=new T.Mesh(geo,waterMat);o.receiveShadow=true;scene.add(o)
 }
 // A few low pitched-roof courtyards sit on flat benches, clear of water.
 const homes=[];
 for(let i=-14;i<=23;i++){
  let x=i*230+80*rand(),z=(rand()<.66?-1:1)*(76+55*rand()),b=new Batch(),count=0;
  for(let j=0;j<8;j++){
   let X=x+20*(j%4)+rand()*3,Z=z+16*Math.floor(j/4)+rand()*2;
   if(Math.abs(channel(X)-Z)<width(X)+39)continue;
   const corners=[floorAt(X-7,Z-5),floorAt(X-7,Z+5),floorAt(X+7,Z-5),floorAt(X+7,Z+5)];
   let Y=Math.max(...corners);
   if(Y-Math.min(...corners)>1.85||Y>alt(X)+4)continue;
   let w=10+rand()*3,h=3.72+rand()*.73;
   b.b(0xc8bfa9,X,Y+h/2-2,Z,w,h+4,7.4);
   b.b(0x887861,X,Y-1.36,Z,w+.23,3,7.61);
   let roof=rand()>.72?0x905144:0x475969;
   for(let side of [-1,1]){
    b.b(roof,X,Y+h+.52,Z+side*2,w+.8,.35,4.31,[side*.31,0,0]);
    for(let m=-2;m<=2;m++){
     b.b(0x404a4c,X+m*1.88,Y+(m===1?1.48:2.19),Z+side*3.73,m===1?1.24:1.12,m===1?2.91:1.44,.16);
     b.b(0xafa58f,X+m*1.88,Y+2.18,Z+side*3.84,.064,1.49,.06)
    }
    let A=[X+side*w/2,Y+h,Z-3.7],B=[A[0],Y+h+1.05,Z],D=[A[0],Y+h,Z+3.7];
    b.tri(0xb2a895,A,B,D)
   }
   b.b(0x897663,X+w*.32,Y+h+1.13,Z-1.8,.62,2,.57);
   homes.push([X,Z]);count++;darken(X,Z,15)
  }
  if(count){let o=b.mesh(scene,false);tiles.push([o,x,1])}
 }
 // The texture atlas is drawn once. The intersecting branch planes keep
 // their orientation to the land rather than rotating with the camera.
 const A=low?192:256,leaf=canvas(4*A,A);
 function drawSpecies(id){
  leaf.save();leaf.translate(id*A,0);leaf.scale(A/256,A/256);
  leaf.fillStyle='#554d3d';leaf.beginPath();leaf.moveTo(123,255);leaf.lineTo(130,31);leaf.lineTo(134,255);leaf.fill();
  const palette=[
   ['#172f29','#29493b','#486e47','#769350','#a3b164'],
   ['#263b2c','#425533','#6c8343','#9bac58','#c6c770'],
   ['#16342f','#2d5140','#466d47','#728945','#91ae62'],
   ['#25412c','#4e6533','#7e9447','#a2b94f','#d4cc6d']
  ][id];
  let lobes=[];
  for(let i=0;i<85;i++){
   let u=rand(),d=rand()*2-1,y=34+u*167;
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
 const groups=new Map();
 function grow(x,z,h,id){
  if(Math.abs(z)<13||Math.abs(z-channel(x))<width(x)+8)return;
  const y=floorAt(x,z);
  if(y<level(x)+1.7||Math.abs(y-floorAt(x+2,z))>2.02||homes.some(([u,v])=>Math.abs(x-u)<9&&Math.abs(z-v)<7))return;
  const tile=Math.floor(x/span),g=groups.get(tile)||{p:[],uv:[],c:[],i:[]};groups.set(tile,g);
  const phase=rand()*pi,light=.66+.48*rand(),w=h*(.41+.13*rand());
  for(let j=0;j<2;j++){
   let a=phase+j*pi/2,u=Math.cos(a)*w,v=Math.sin(a)*w,k=g.p.length/3;
   let base=y-.25,top=base+h;
   g.p.push(x-u,base,z-v,x+u,base,z+v,x+u,top,z+v,x-u,top,z-v);
   let l=(id+.004)*.25,r=(id+.996)*.25;g.uv.push(l,0,r,0,r,1,l,1);
   g.i.push(k,k+1,k+2,k,k+2,k+3);
   for(let factor of [.6,.58,1.21,1.14]){
    let lum=light*factor;g.c.push(lum,lum,lum)
   }
  }
  darken(x,z,h)
 }
 for(let i=0;i<(low?570:850);i++){
  let x=-3700+rand()*9580,z=(rand()<.56?-1:1)*(26+Math.pow(rand(),1.5)*406);
  if(forest(x,z)<.39)continue;
  let id=Math.floor(rand()*4),base=6+rand()*5;
  for(let j=0;j<42;j++){
   let xx=x+rand()*87-44,zz=z+rand()*61-31;
   if(forest(xx,zz)<.32)continue;
   grow(xx,zz,base*(.6+.7*rand()),rand()<.8?id:Math.floor(rand()*4))
  }
 }
 // Willows grow in small runs along each side of the channel.
 for(let i=-3750;i<5980;i+=5.9)for(let k of [-1,1]){
  if(n(i*.017,k*51)<.4)continue;
  let x=i+rand()*2,z=channel(x)+k*(width(x)+13+rand()*11);
  grow(x,z,5.8+rand()*6.3,rand()<.59?0:1)
 }
 for(let [i,a] of groups){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(a.c,3));geo.setIndex(a.i);
  let tree=new T.Mesh(geo,leafMat);scene.add(tree);tiles.push([tree,(i+.5)*span,2])
 }
 atlas.needsUpdate=true;
 return (focus,r,cam,t)=>{
  clock.value=Number.isFinite(t)?t:focus*.025;
  let range=mix(1370,6800,sat(r/1410));
  for(const [o,x,kind] of tiles){
   let limit=kind===2?Math.min(range,1180+Math.min(900,r)):range;
   o.visible=Math.abs(x-focus)<limit+.5*span;
  }
 }
}
