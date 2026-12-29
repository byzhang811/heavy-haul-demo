/* Standalone educational model. All its state is generated from the controls.
   No fitted research model, recorded control policy or operating thresholds here. */
window.lab=(()=>{
 const N=218,h=1/100,goal=1200,origin=1250;
 const mass=Float64Array.from(D.lengths,(_,j)=>j===0||j===109?190:100);
 const gap=Float64Array.from(D.lengths,(v,j)=>j?(v+D.lengths[j-1])/2:0);
 const X=new Float64Array(N),V=new Float64Array(N),P=new Float64Array(N),F=new Float64Array(N-1),O=new Float64Array(N),Pipe=new Float64Array(N);
 const lag=new Uint16Array(N);
 const airMemory=new Float64Array(2048),electricMemory=new Float64Array(2048);
 const foot=document.querySelector("footer span:last-child"),origFoot=foot.textContent;
 let active=false,go=false,ended=false,prev=0,steps=0,acc=0,elec=0,air=0,E=[0,0],peak=0,at=1,peakTime=0,samples=[],record=null,rate=3,commands=0;
 const tag=document.querySelector('.stamp'),old=tag.innerHTML;
 const txt=(id,s)=>$(id).textContent=s;
 const nav=document.querySelector('nav');
 nav.insertAdjacentHTML('afterbegin','<button id="driveNav">驾驶体验</button>');
 const pane=document.querySelector('.workspace');
 pane.insertAdjacentHTML('beforeend','<div class="console box" id="console3d">'+
  '<div class="cltop"><h2>制动控制台</h2><button id="how" class="tiny">简化模型说明</button></div>'+
  '<div class="objective"><span>本轮目标</span><strong>终点速度 52–58 km/h</strong><div>到达目标速度的同时，尽量降低全列最大压缩力。</div></div>'+
  '<div class="lever"><div class="bar"><h3>电制动</h3><small>主从机车</small></div><div id="elecLevel" class="levels"></div></div>'+
  '<div class="lever"><div class="bar"><h3>空气制动</h3><small>沿列车逐步传递</small></div><div id="airLevel" class="levels"></div></div>'+
  '<div class="monitor"><div class="bar"><h3 id="liveLabel"></h3><strong id="liveForce"></strong></div><canvas id="labPlot"></canvas>'+
  '<div class="bar"><small>全列最大压缩力</small><b id="peakLive"></b></div><div class="bar"><small id="peakWhen"></small><small id="labclock"></small></div></div>'+
  '<div id="labhint">选制动强度，观察钩力。点下方色带可换测点。</div></div>');
 document.querySelector('.theatre').insertAdjacentHTML('beforeend','<div class="road"><div class="bar"><button id="engine" class="guidebtn"></button><button id="resetLab" class="outline">重来</button><button id="pace" class="tiny">3×</button><div class="space"></div><strong id="left"></strong></div><div class="roadline"><i id="distance"></i></div></div>');
 $('stage').insertAdjacentHTML('beforeend','<div class="endview" hidden id="endview"><div><small>驾驶体验　/　简化模型</small><h2 id="titleEnd"></h2><p id="briefEnd"></p><p id="prevEnd"></p><button id="again" class="guidebtn">再试一次</button><button class="outline" id="compareLab">看独立研究案例</button></div></div>');
 document.body.insertAdjacentHTML('beforeend','<dialog id="whyLab"><button class="sq" id="hideHow">✕</button><span class="overline">驾驶体验　/　原理示意</span><h1>操作会怎样改变列车？</h1><h3>先看两种制动的差别</h3><p>电制动作用在首机和从控机车上，后面的车可能向前挤压。空气制动信号需要沿列车传递，压力建立和消退也要时间。试着改变操作顺序，看同一钩位的拉伸与压缩如何变化。</p><h3>看懂色带和读数</h3><p>橙色表示压缩，青色表示拉伸。下排蓝色越深，表示货车缸压越高。点色带切换连接。力值拉正压负，峰值只记录最大的压缩幅值。空格暂停或继续，按 1 至 4 选择空气制动，左右方向键调整电制动。</p><h3>体验和研究回放分开</h3><p>这里实时计算 218 个简化质点的纵向运动，连接用线性弹簧与阻尼器近似，制动用传播延迟和一阶响应近似。未建模真实阀系、间隙和摩擦滞回。强度档位、目标速度和任务终点仅用于互动，无实车操纵含义。研究回放展示独立的预计算结果，两者的数字不可直接对比。</p></dialog>');
 function levels(id,labels,fn){
  labels.forEach((s,j)=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>fn(j);$(id).append(b)})
 }
 function update(){
  for(let [id,a] of [['elecLevel',elec],['airLevel',air]])Array.from($(id).children).forEach((b,i)=>{b.classList.toggle('sel',i===a);b.setAttribute('aria-pressed',i===a);b.disabled=ended})
  $('engine').innerHTML=icon(go?'pause':'play')+(go?'暂停':ended?'再来一轮':steps?'继续':'开始行驶');
  txt('pace',rate+'×');dirty=true
 }
 function setE(v){if(!ended){elec=clamp(v,0,4);commands++;update()}}
 function setA(v){if(!ended){air=v;commands++;update()}}
 levels('elecLevel',['关闭','25%','50%','75%','满档'],setE);
 levels('airLevel',['缓解','轻','中','强'],setA);
 function start(run){
  steps=0;acc=0;elec=air=commands=0;peak=0;at=1;peakTime=0;E=[0,0];samples=[];
  P.fill(0);F.fill(0);airMemory.fill(0);electricMemory.fill(0);Pipe.fill(600);V.fill(70/3.6);
  for(let i=0;i<N;i++){X[i]=i===0?origin:X[i-1]-gap[i];O[i]=origin-X[i]}
  for(let i=1;i<N;i++)lag[i]=Math.round(Math.min(O[i],Math.abs(O[i]-O[109]))/(235*h));
  ended=false;$('endview').hidden=true;prev=performance.now();go=run;update()
 }
 function step(){
  const loc=steps%2048;
  airMemory[loc]=air*47;electricMemory[loc]=elec*108;
  E[0]+=(elec*108-E[0])*(h/2.1);E[1]+=(electricMemory[(loc+1848)%2048]-E[1])*(h/2.1);
  let qmax=0;
  for(let i=1;i<N;i++){
   const val=17500*(X[i-1]-X[i]-gap[i])+895*(V[i-1]-V[i]);
   F[i-1]=val;
   if(-val>peak){peak=-val;at=i;peakTime=steps*h}
  }
  for(let i=0;i<N;i++){
   let q=airMemory[(loc+2048-lag[i])%2048],motor=i===0||i===109;
   Pipe[i]+=(600-q*.54-Pipe[i])*(h/1.2);
   if(!motor)P[i]+=(q-P[i])*h/(q>P[i]?4.4:5.8);
   let brake=motor?E[i===0?0:1]:P[i]*.238;
   let slope=X[i]<D.route[0][1]?D.route[0][2]:X[i]<D.route[1][1]?D.route[1][2]:D.route[2][2];
   let net=(i?F[i-1]:0)-(i<N-1?F[i]:0);
   let a=(net-brake)/mass[i]-.00981*slope-.014-.000019*V[i]*V[i];
   V[i]=Math.max(0,V[i]+h*a);X[i]+=V[i]*h;qmax=Math.max(qmax,V[i])
  }
  if(steps%15===0)samples.push(F.slice());
  steps++;
  if(X[0]-origin>=goal||qmax<.07||steps>=13500)finish()
 }
 function finish(){
  go=false;ended=true;
  let done=X[0]-origin>=goal,v=Number((V[0]*3.6).toFixed(1)),ok=done&&v>=52&&v<=58;
  $('endview').hidden=false;
  txt('titleEnd',!done?'本轮未到终点':ok?'达成速度目标':v>58?'终点速度偏高':'终点速度偏低');
  txt('briefEnd',(done?'终点':'结束')+'速度 '+v.toFixed(1)+' km/h　·　最大压缩力 '+peak.toFixed(1)+' kN');
  txt('prevEnd',record?'上一轮 '+record.v+' km/h · '+record.peak+' kN'+(record.ok&&ok?'　两轮达标，压峰变化 '+signed(peak-Number(record.peak))+' kN':''):'再试一次，比较两轮的速度和压缩力。');
  record={v:v.toFixed(1),peak:peak.toFixed(1),ok};update()
 }
 function draw(){
  for(let i=0;i<N;i++)O[i]=X[0]-X[i];
  const q={x:X[0],v:V[0]*3.6,offsets:O,f:F,bc:P,bp:Pipe};
  $('tags').hidden=!(camId===4||camId===2);
  if(camId===6)profile(q);else if(world){world.draw(q,O);if(!$('tags').hidden)markView(q)}
  distribution(q);
  let m=Math.min(goal,X[0]-origin);
  txt('speed',q.v.toFixed(1));txt('meters',m.toFixed(1));txt('grade',signed(lineSlope(q.x),2));
  txt('air',['缓解','轻','中','强'][air]);txt('electric',Math.round(E[0]));
  txt('left','距终点 '+Math.max(0,Math.round(goal-m))+' m');$('distance').style.width=m/goal*100+'%';
  txt('labclock',(steps*h).toFixed(1)+' s');txt('liveLabel',link+' 号'+linkName(link));txt('liveForce',signed(F[link-1])+' kN');
  $('liveForce').style.color=F[link-1]<0?'#c25824':'#007c73';
  txt('peakLive',peak.toFixed(1)+' kN');txt('peakWhen',peak>0?at+' 号连接 · '+peakTime.toFixed(2)+' s':'等待运行');
  txt('labhint',commands===0?'切换制动强度，观察钩力。点击下方色带能换测点。':(pickW()+1)+' 号车体缸压 '+P[pickW()].toFixed(1)+' kPa　·　制动信号有传播延迟');
  let ctx=prep($('labPlot'));if(ctx){
   let [g,w,hh]=ctx,f=samples.slice(-300).map(z=>z[link-1]),top=Math.max(200,Math.ceil(Math.max(...f.map(Math.abs))/100)*100),ym=hh*.49,Y=v=>ym-.39*hh*v/top;
   for(let [v,k] of [[top,'+'],[0,''],[-top,'−']]){ln(g,44,Y(v),w-5,Y(v),'#d4dfe6');textAt(g,k+Math.abs(v),37,Y(v),'#718797','right',10)}
   f.forEach((v,i)=>{if(i>0)ln(g,44+(i-1)*(w-50)/299,Y(f[i-1]),44+i*(w-50)/299,Y(v),v<0?'#cc5927':'#06897a',2)})
  }
 }
 function toggle(){if(ended)start(true);else{go=!go;prev=performance.now();update()}}
 function enter(run=true){
  endTour();showPage('run');setLink(110);chooseCam(0,true);active=true;
  foot.textContent="简化模型　·　浏览器实时计算　·　10 ms";activeNav();document.body.classList.add('driving');tag.innerHTML='<em></em>简化模型　·　驾驶体验';document.querySelector('.tele .ctlread label').textContent='空气制动';
  start(run);window.scrollTo(0,0)
 }
 function activeNav(){nav.querySelectorAll('button').forEach(el=>el.classList.toggle('on',el.id==='driveNav'))}
 function leave(){
  foot.textContent=origFoot;active=false;go=false;document.body.classList.remove('driving');$('driveNav').classList.remove('on');tag.innerHTML=old;
  document.querySelector('.tele .ctlread label').textContent='列车管指令';
  $('endview').hidden=true;clearGraphs();dirty=true
 }
 function advance(now){
  if(go&&!ended){
   acc+=Math.min(.25,Math.max(0,(now-prev)/1000))*rate;
   while(acc>=h&&!ended){step();acc-=h}
   dirty=true
  }
  prev=now
 }
 $('driveNav').onclick=()=>{if(!active)enter(true)};
 $('again').onclick=()=>start(true);$('compareLab').onclick=()=>{showPage('run');jumpPeak('B')};
 $('resetLab').onclick=()=>start(false);$('engine').onclick=toggle;
 $('pace').onclick=()=>{rate=rate===3?1:rate===1?2:rate===2?5:3;update()};
 $('how').onclick=()=>{go=false;update();$('whyLab').showModal()};$('hideHow').onclick=()=>$('whyLab').close();
 
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){go=false;update()}});
 window.addEventListener('keydown',e=>{
  if(!active||$('whyLab').open||$('about').open||(e.target===$('distribution')&&e.key.startsWith('Arrow'))||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Space'){if(!e.repeat)toggle()}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft')setE(elec+(e.key==='ArrowRight'?1:-1));
  else if(['1','2','3','4'].includes(e.key))setA(Number(e.key)-1);
  else return;e.stopImmediatePropagation();e.preventDefault()
 },true);
 return {enter,leave,advance,draw,get current(){return active},get state(){return {steps,go,ended,elec,air,peak,v:V[0],x:X[0]}}}
})();
