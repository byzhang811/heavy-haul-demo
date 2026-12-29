/* Separate near pass. Optical axis is aligned to the track camera. */
function buildCab(T,renderer){
 const interior=new T.Scene(),eye=new T.PerspectiveCamera(62,1.9,.015,5);
 const console3=new T.Group();interior.add(console3);
 const light=new T.DirectionalLight(0xffebc9,2.9);light.position.set(-3,4,-1);interior.add(light);
 const fill=new T.HemisphereLight(0xe4f4ff,0x8d9eaf,1.65);interior.add(fill);
 let trim=0x303f49,soft=0x17232b,mill=0x8e9ba2,bone=0x94a0a5,black=0x0b1015;
 const box=new T.BoxGeometry(),dials=[],mats=new Map();
 function mesh(g,c,x,y,z,parent=console3){
  if(typeof c==='number'){
   if(!mats.has(c))mats.set(c,new T.MeshPhongMaterial({color:c,shininess:c===mill?62:12,specular:c===mill?0x6b787f:0x172027}));
   c=mats.get(c)
  }
  let m=new T.Mesh(g,c);parent.add(m);m.position.set(x,y,z);return m
 }
 function B(c,x,y,z,w,h,d,rot=0,parent){let m=mesh(box,c,x,y,z,parent);m.scale.set(w,h,d);m.rotation.z=rot;return m}
 function disk(c,x,y,z,r,dep=0.016,n=40,parent){
  let a=mesh(new T.CylinderGeometry(r,r,dep,n),c,x,y,z,parent);a.rotation.x=Math.PI/2;return a
 }
 function panel(w,h,x,y,z,pw,ph,fn,dynamic=false){
  let tex=document.createElement('canvas');tex.width=pw;tex.height=ph;let g=tex.getContext('2d');
  let t=new T.CanvasTexture(tex);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  t.generateMipmaps=!dynamic;if(dynamic)t.minFilter=T.LinearFilter;
  let p=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),x,y,z);
  if(dynamic)dials.push(q=>{fn(g,pw,ph,q);t.needsUpdate=true});else fn(g,pw,ph);
  return p
 }
 function text(g,str,x,y,s,color='#dfeef0',align='center',bold=600){
  g.font=bold+' '+s+'px "Arial","PingFang SC","Microsoft YaHei",sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(str,x,y)
 }
 function bolt(x,y,z){
  disk(mill,x,y,z,.007,.004,8);B(0x19272c,x,y,z+.0025,.009,.0014,.001,x*98)
 }
 // Cast dashboard, recessed display surround, glare shield and broad windscreen.
 B(0x202c37,0,-.611,-1.088,5,.756,.23);
 B(0x526170,0,-.276,-1.16,4.9,.074,.44);
 B(black,0,-.254,-1.04,4.85,.042,.28);
 B(trim,0,-.247,-1.028,4.8,.014,.27);
 B(0x485864,0,-.249,-.888,4.8,.012,.016);
 B(0x1c2730,0,-.695,-.792,4,.212,.42);
 B(0x172129,0,.87,-1.22,4.8,.376,.27);
 B(0x64727a,0,.695,-1.077,4.8,.014,.024);
 B(black,0,.672,-1.112,4.8,.043,.052);
 for(let [x,a] of [[-1.12,-.127],[.776,.075],[1.65,.25]]){
  B(bone,x,.215,-1.194,.125,1.26,.18,a);
  B(trim,x,.215,-1.094,.088,1.26,.024,a);
  for(let j of [-1,1])B(black,x+.069*j,.215,-1.141,.016,1.26,.086,a);
  for(let j=0;j<5;j++)bolt(x-(.18*j-.36)*Math.sin(a),-.145+.18*j,-1.076)
 }
 for(let j=0;j<3;j++)B(0x273138,-.28,.674-j*.014,-1.06,.67,.005,.006);
 for(let j=0;j<11;j++)B(black,-.702+j*.023,-.281,-.875,.013,.014,.015);
 // Parked pantograph wiper with joint, second link and rubber blade.
 for(let [x,y,a,len] of [[-.81,-.128,-.31,.49],[-.802,-.151,-.31,.48],[-.66,.061,-.51,.52]]){
  B(black,x,y,-1.16,.018,len,.018,a);
  B(0x4e5659,x+.003,y,-1.149,.005,len*.92,.004,a)
 }
 disk(soft,-.735,.079,-1.136,.026);
 // Very low-contrast interior highlights on the laminated front and side windows.
 const veil=panel(3.86,.93,0,.21,-1.225,1280,288,(g,w,h)=>{
  let fade=g.createLinearGradient(0,0,0,h);
  fade.addColorStop(0,'#10223548');fade.addColorStop(.34,'#95cefa08');fade.addColorStop(.84,'#8ddde504');fade.addColorStop(1,'#d1efff25');
  g.fillStyle=fade;g.fillRect(0,0,w,h);
  g.fillStyle='#d7effa12';g.transform(1,0,-.55,1,105,0);g.fillRect(85,0,26,h);g.fillRect(117,0,8,h);g.fillRect(972,0,53,h);
  g.fillStyle='#c6dfff0d';g.fillRect(242,0,139,h);
  g.setTransform(1,0,0,1,0,0);g.strokeStyle='#c6e3e71a';g.lineWidth=3;
  for(let x of [503,765]){g.beginPath();g.arc(x,298,50,3.25,5.96);g.stroke()}
  g.fillStyle='#d6f3ff0b';g.fillRect(560,245,143,53);
 });
 const frameMat=0x39474e;
 function analog(cx,title,max,color,get,n){
  let cy=-.416,r=.129;
  B(soft,cx,cy,-.94,.295,.31,.082);
  B(frameMat,cx,cy,-.887,.284,.298,.027);
  for(let i of [-1,1])for(let j of [-1,1])bolt(cx+i*.129,cy+j*.137,-.868);
  disk(black,cx,cy,-.87,r+.007);disk(mill,cx,cy,-.861,r+.002);disk(black,cx,cy,-.85,r-.003,.014,80);
  panel(.241,.241,cx,cy,-.84,512,512,(g,w,h)=>{
   let bg=g.createRadialGradient(213,138,8,256,256,255);bg.addColorStop(0,'#34434a');bg.addColorStop(1,'#091316');g.fillStyle=bg;g.beginPath();g.arc(256,256,256,0,Math.PI*2);g.fill();
   for(let i=0;i<=n*5;i++){
    let a=(135+270*i/(n*5))*Math.PI/180,co=Math.cos(a),si=Math.sin(a),big=i%5===0;
    g.strokeStyle=i>n*4.1?'#ffab73':'#ecf5e7';g.lineWidth=big?5:2;g.beginPath();g.moveTo(256+co*237,256+si*237);g.lineTo(256+co*(big?208:222),256+si*(big?208:222));g.stroke();
    if(big)text(g,Math.round(i*max/(n*5)),256+co*174,256+si*174,31)
   }
   text(g,title,256,171,25,'#d5e5d9');text(g,max===120?'km/h':'kPa',256,353,30,'#a2b6bb')
  });
  let needle=new T.Group();console3.add(needle);needle.position.set(cx,cy,-.829);B(new T.MeshBasicMaterial({color}),.043,0,0,.127,.005,.005,0,needle);
  disk(0x657078,cx,cy,-.817,.014,.013);disk(black,cx,cy,-.808,.009);
  dials.push(q=>needle.rotation.z=(-135-270*Math.max(0,Math.min(1,get(q)/max)))*Math.PI/180)
 }
 analog(-.383,'速度',120,0xff7442,q=>q.v,12);analog(.383,'列车管',800,0xff883e,q=>q.bp[217],8);
 B(black,0,-.423,-.932,.455,.336,.123);
 B(0x2f3940,0,-.417,-.856,.441,.314,.042);
 for(let x of [-.203,.203])for(let y of [-.277,-.553])bolt(x,y,-.83);
 B(0x02060c,0,-.397,-.828,.378,.23,.026);
 panel(.36,.208,0,-.399,-.811,704,408,(g,w,h,q)=>{
  g.fillStyle='#091a29';g.fillRect(0,0,w,h);
  g.fillStyle='#213748';g.fillRect(0,0,w,61);
  text(g,'HXD1   /   牵引与制动',26,32,29,'#e3f4fa','left');text(g,'01   主控',673,32,26,'#89ebd9','right');
  text(g,q.v.toFixed(1),185,161,116,'#f0fafb');text(g,'km/h',184,239,32,'#a2c2cf');
  text(g,'电制动',398,114,30,'#c2d4dc','left');text(g,(q.level??0)+' 级',670,114,35,'#ffd390','right');
  text(g,'尾部管压',398,184,30,'#c2d4dc','left');text(g,Math.round(q.bp[217]),670,184,35,'#83d6ff','right');
  text(g,'列车走行',398,254,30,'#c2d4dc','left');text(g,Math.round(q.x)+' m',670,254,35,'#e3f4fa','right');
  g.fillStyle='#253f4e';g.fillRect(29,299,643,4);
  for(let i=0;i<39;i++){g.fillStyle=i<q.v*.39?'#6fdaca':'#274359';g.fillRect(32+i*16.5,333,11,33)}
 },true);
 for(let i=0;i<9;i++)B(i===0?0x258778:0x4e5f6c,-.156+.039*i,-.542,-.822,.031,.026,.034);
 // Paired brake handles, with real axis of rotation and detents.
 for(let sign of [1,-1]){
  let x=.66*sign;
  B(soft,x,-.43,-.942,.225,.33,.102);
  B(0x52626c,x,-.417,-.883,.20,.29,.021);
  B(0x10171b,x,-.411,-.862,.05,.216,.033);
  for(let i=0;i<11;i++)B(0xe3dcce,x-.055*sign,-.321-.018*i,-.86,i%5?.018:.034,.002,.004);
  let lever=new T.Group();lever.position.set(x,-.41,-.87);console3.add(lever);
  B(mill,0,0,.103,.017,.017,.218,0,lever);
  B(sign>0?0x901e15:0x10181d,0,0,.224,.121,.055,.072,0,lever);
  B(sign>0?0xb93323:0x465261,0,.027,.219,.114,.006,.062,0,lever);
  for(let j of [-1,1]){
   B(0x222527,j*.061,0,.223,.005,.048,.067,0,lever);
   for(let i=0;i<4;i++)B(sign>0?0x672321:0x141b1f,j*(.029+.008*i),.031,.219,.004,.002,.055,0,lever);
  }
  let prior=-1;
  dials.push(q=>{
   let target=sign>0?(q.air?.075:-.35):(-.36+.056*(q.level||0));
   let dt=q.t-prior;
   lever.rotation.x=prior<0||dt<=0||dt>.45?target:lever.rotation.x+(target-lever.rotation.x)*(1-Math.exp(-17*dt));prior=q.t
  });
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
   let xx=sign*(.844+j*.043),yy=-.345-i*.057;
   B(soft,xx,yy,-.926,.041,.047,.09);B(i===2&&j===2?0x993522:0x576a75,xx,yy,-.869,.036,.041,.026);
   B(new T.MeshBasicMaterial({color:(i+j)%4===0?0x82edb3:0x273440}),xx,yy+.01,-.851,.019,.005,.005)
  }
  B(0x31393b,sign*1.145,-.411,-.933,.21,.307,.09);
  for(let j=0;j<10;j++)B(0x10191d,sign*1.145,-.317-j*.017,-.88,.146,.007,.021)
 }
 let lastGauge=-1,oldX=0;
 return (q,aspect,dusk,pitch,yaw)=>{
  let h=performance.now();
  if(h-lastGauge>=40||Math.abs(q.x-oldX)>4){for(let f of dials)f(q);lastGauge=h;oldX=q.x}
  eye.aspect=aspect;eye.fov=aspect<1.48?72:68;eye.updateProjectionMatrix();
  eye.rotation.y=yaw;eye.rotation.x=pitch;eye.rotation.z=.0016*Math.sin(q.x*.345)+.00093*Math.cos(q.x*.14);
  veil.material.color.set(dusk?0xffdbc1:0xf8ffff);
  eye.position.y=-.023+.0017*Math.sin(q.x*1.26)+.001*Math.sin(q.x*.24);
  light.intensity=dusk?1.52:3.4;fill.intensity=dusk?1.12:1.92;
  let a=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(interior,eye);renderer.autoClear=a
 }
}
