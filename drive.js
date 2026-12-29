/* Drive a new instance of the vehicle model. Archive arrays only supply the reference and optional driver inputs. */
window.lab=(()=>{
 const plant=window.railEngine,foot=document.querySelector('footer span:last-child'),before=foot.textContent;
 const nav=document.querySelector('nav'),tag=document.querySelector('.stamp'),old=tag.innerHTML;
 const ref=C.B,goal={x:ref.x[950],v:ref.v[950]},txt=(id,s)=>$(id).textContent=s;
 let current=false,go=false,ended=false,auto=false,long=false,dusk=false,rain=false,clock=0,prev=0,rate=2,steps=0,lastControl=-1;
 let q,level=0,demand=0,air=0,ask=0,applied=-Infinity,released=-Infinity,lastRun=null,taken=-1,exceeded=false,failed=false,record=[],samples=[],lastWarning='',warnUntil=0;
 let branch=false,seeking=false,epoch=0;
 const oldPos=new Float64Array(218),smoothPos=new Float64Array(218);
 const LEVELS=Array.from({length:11},(_,j)=>'<button data-l="'+j+'">'+j+'</button>').join('');
 nav.insertAdjacentHTML('afterbegin','<button id="driveNav">驾驶体验</button>');
 document.querySelector('.workspace').insertAdjacentHTML('beforeend',`<div class="gameconsole" id="station">
  <div class="gbar"><span id="liveMark">实时驾驶</span><button id="how">操作说明 <b>?</b></button></div>
  <div class="radio"><button id="manual">手动驾驶</button><button id="pilot">跟随 B 指令</button></div>
  <div class="gaugewrap"><canvas id="dial"></canvas></div>
  <div class="mission"><div class="gbar"><b id="mission"></b><button id="changeCourse">换任务</button></div><div id="goal"></div><button id="keyPoint" title="重开本轮，按 B 指令快进至 122 秒">从 122 秒接手　↗</button>
  <div class="race"><i id="distance"></i><span id="progressB"></span></div><div class="gbar"><strong id="left"></strong><span id="gameTime"></span></div></div>
  <div class="gbar"><b id="focusLink"></b><strong id="liveForce"></strong></div><canvas id="labPlot"></canvas>
  <div class="maxstat"><div>全列最大压缩力<b id="peakLive"></b></div><div>全列最大拉力<b id="tensionLive"></b></div></div>
  <div id="when"></div>
 </div>`);
 document.querySelector('.theatre').insertAdjacentHTML('beforeend',`<div class="desk">
   <div class="deckLeft"><button id="engine"></button><div><button id="resetLab" title="重置本轮">重来</button><button id="pace">2×</button></div></div>
   <div class="elech"><div class="gbar"><b>电制动</b><span id="actual"></span></div>
    <div class="notches">${LEVELS}</div><div class="notchbar"><i id="needle"></i></div></div>
   <div class="airh"><div class="gbar"><b>空气制动</b><span id="airState"></span></div>
    <div class="airkeys"><button id="applyAir">施闸</button><button id="releaseAir">缓解</button></div></div>
   <div id="notice" role="status"></div>
 </div>`);
 document.querySelector('.ctls').insertAdjacentHTML('afterbegin',`<button id="whistle" title="鸣笛 · H" aria-label="鸣笛"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 11h6L18 5v14l-9-5H3zM8 14l2 6H7l-2-6m16-5v6"/></svg></button>
 <button id="sound" aria-label="环境声" title="开启环境声"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 9h4l5-4v14l-5-4H3z"/><path id="soundline" d="m16 9 6 6m0-6-6 6"/></svg></button>
 <button id="weather" aria-label="切换雨天" title="切换雨天 · W" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14a4 4 0 0 1-1-7.91A6 6 0 0 1 16.5 7a3.8 3.8 0 1 1 .7 7.54H7m1 2.9-1 2.6m6-2.6-1 3.8m6-3.8-1 2.6"/></svg></button>
 <button id="light" title="昼暮切换 · L" aria-label="昼暮切换"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20.5 13.7A9 9 0 0 1 10.3 3.5a9 9 0 1 0 10.2 10.2z"/></svg></button>`);
 $('stage').insertAdjacentHTML('beforeend',`<div id="loadingDrive" hidden><span>按 B 指令重算列车状态</span><progress id="seekbar" max="2440"></progress></div><div class="fork" id="fork" hidden>
   <b>122 s　·　此时开始退级吗？</b>
   <span>缓解指令已发出 16 秒。看从控机车后钩接下来如何受力。</span>
   <div><button id="nowRamp">现在退级</button><button id="laterRamp">按 B 等到 140 秒</button></div>
 </div><div class="endview" hidden id="endview"><div><small id="labelEnd"></small><h2 id="titleEnd"></h2><p id="briefEnd"></p><p id="prevEnd"></p><div id="resultDiff"></div><button id="again">再试一次</button><button id="saveLog">导出操纵记录</button><button id="compareLab">看 B 存档</button></div></div>`);
 document.body.insertAdjacentHTML('beforeend',`<dialog id="whyLab"><button class="sq" id="hideHow">✕</button><span class="overline">驾驶体验　/　6028/S · D · B</span><h1>在坡度过渡段控制整列冲击</h1>
 <h3>先跟车，再接手</h3><p>选择“跟随 B 指令”从起点按论文工况 B 的指令重新计算。途中点击电制动级位、空气制动或“手动驾驶”即可接手。“从 122 秒接手”会重开本轮并快进，点“现在退级”会把目标设到 0 级，或选择按原指令继续。选择“换任务”可在 190 秒挑战与 6 公里长程间切换，切换会从头开始。</p>
 <h3>试试车内手柄</h3><p>驾驶室内上下拖动左手柄调整电制动，右手柄下拉施闸、上推缓解。手柄显示实际执行位置。拖动窗外区域转头，滚轮调整视野。切到“路侧”可看列车从固定机位经过。</p><p>雨天会联动雨刷、车窗、天空和轨面反光。缓弯、景观、信号和天气只参与视听呈现，未加入曲线阻力或雨天黏着变化。线路纵坡和控制约束沿用研究工况。</p><h3>两种制动如何配合</h3><p>每整秒执行一次输入。电制动每秒最多改变一级，从控机车指令滞后 2 秒。空气制动减压 50 kPa，保持至少 35 秒，缓解 100 秒且尾管压达到 580 kPa 才能再次施闸。倒计时期间可预选下一动作。这是研究工况的控制约束，不能用于实车操纵。</p>
 <h3>读数与任务</h3><p>手动驾驶直接使用论文纵向动力学与制动模型的浏览器移植版。218 个车体、217 个连接，力学步长 2 ms，气路步长 50 ms。车体运动在步间做显示插值。实时钩力取最近一个力学步，压峰和拉峰逐步统计。受浮点运算影响，重算可能与存档不同。“仿真回放”读取单独保存的原始研究轨迹。</p>
 <p>进度条橙线是 B 存档的同期位置。橙色为压缩，青色为拉伸。点击底部色带查看不同测点。短程挑战对比相同时间下的走行距离和速度，容差按游戏设定。长程挑战检查 420 秒内能否通过 6 km，按 0.2 秒采样检查全列 80 km/h 标记。这里不复现论文的完整控制器评分。</p>
 <h3>快捷键</h3><p>空格暂停或继续　← → 调整电制动　A 施闸　R 缓解　C 切换视角　L 切换光照　W 切换雨天　H 鸣笛。行车音效为程序合成，默认关闭。</p></dialog>`);
 let sound=makeRailSound();
 function warn(msg){lastWarning=msg;warnUntil=performance.now()+2600;dirty=true}
 function update(){
  $('engine').innerHTML=icon(go?'pause':'play')+(go?'暂停':ended?'再来':steps?'继续':'出发');
  txt('pace',rate+'×');$('manual').classList.toggle('selected',!auto);$('pilot').classList.toggle('selected',auto);
  $('keyPoint').hidden=long;$('pilot').disabled=long;txt('mission',long?'6 公里长程':'190 秒挑战');
  txt('goal',long?'420 秒内通过 6 km · 观察全列限速标记':'终点 2810 ± 50 m，末速 48.5 ± 3 km/h');
  txt('liveMark',auto?'B 指令 · 重算':taken>=0?'已接手':'手动 · 实时计算');
  for(let b of $$('[data-l]')){b.disabled=ended;b.classList.toggle('sel',+b.dataset.l===demand);b.setAttribute('aria-pressed',+b.dataset.l===demand)}
  $('releaseAir').disabled=$('applyAir').disabled=ended;
  $('applyAir').classList.toggle('sel',!!ask);$('releaseAir').classList.toggle('sel',!ask);dirty=true
 }
 function hand(){if(seeking)return;$('fork').hidden=true;if(auto&&!ended){auto=false;demand=level;ask=air;taken=steps/20;warn('已切换为手动操纵');update()}}
 function eLevel(n){if(ended||seeking)return;hand();demand=clamp(n,0,10);sound.click();update()}
 function setAir(a){if(ended||seeking)return;hand();ask=a;sound.click();update()}
 function gate(sec){
  return air?Math.max(0,applied+35-sec):Math.max(0,released+100-sec)
 }
 function command(sec){
  if(auto){demand=-ref.notch[sec*5];ask=ref.air[sec*5]}
  level+=Math.sign(demand-level);
  if(ask!==air&&!gate(sec)&&(air||q.bp[217]>=580)){
   air=ask;if(air)applied=sec;else released=sec;
   if(go)sound.hiss()
  }
  if(auto&&(level!==demand||air!==ask))throw Error('inconsistent input at '+sec);
  record.push([sec,demand,level,ask,air,q.x.toFixed(3),q.v.toFixed(4),q.bp[217].toFixed(2),q.peak.kn.toFixed(3),q.tension.kn.toFixed(3),auto?'B':'manual']);
  lastControl=sec;update()
 }
 function start(run,follow=false){
  ++epoch;branch=false;seeking=false;$('loadingDrive').hidden=true;sound.quiet();q=plant.reset();steps=level=air=demand=ask=clock=0;auto=follow;applied=released=-Infinity;
  exceeded=failed=ended=false;lastControl=taken=-1;prev=performance.now();record=[];samples=[];warnUntil=0;
  oldPos.set(q.positions);$('endview').hidden=true;$('fork').hidden=true;go=run;update()
 }
 function step(){
  if(steps%20===0)command(steps/20);
  oldPos.set(q.positions);q=plant.step(-level,air);steps++;
  if(!Number.isFinite(q.x+q.v+q.peak.kn+q.tension.kn))throw Error('nonfinite');
  if(steps%4===0){samples.push(q.f.slice());if(q.velocities.some(v=>v*3.6>80))exceeded=true}
  if((long?(q.x>=6000||steps===8400):steps===3800)||q.velocities.every(v=>v<.005))finish()
 }
 function finish(){
  go=false;ended=true;clock=0;sound.quiet();$('endview').hidden=false;
  let ok=long?q.x>=6000&&!exceeded:steps===3800&&Math.abs(q.x-goal.x)<=50&&Math.abs(q.v-goal.v)<=3;
  txt('labelEnd',(long?'6 公里长程':'190 秒挑战')+'　/　'+(auto?'B 指令重算':'手动驾驶'));
  txt('titleEnd',q.velocities.every(v=>v<.005)?'全列停车':ok?'达成任务目标':long?(q.x<6000?'未在时限内到达':'途中触发限速标记'):'本轮结束');
  txt('briefEnd',q.t.toFixed(2)+' s · '+q.x.toFixed(1)+' m · '+q.v.toFixed(1)+' km/h');
  txt('prevEnd','全列压峰 '+q.peak.kn.toFixed(2)+' kN · 拉峰 '+q.tension.kn.toFixed(1)+' kN'+(auto?'　存档压峰 '+ref.peak.kn.toFixed(2)+' kN':lastRun&&lastRun.long===long?'　上轮压峰 '+lastRun.peak+' kN':''));
  $('resultDiff').hidden=long||steps!==3800;
  txt('again',branch?'换个时机':'再试一次');
  if(!long){
   let d=q.peak.kn-ref.peak.kn;
   txt('resultDiff','相对 B 存档　压峰 '+signed(d,2)+' kN　走行 '+signed(q.x-goal.x)+' m　末速 '+signed(q.v-goal.v)+' km/h');
   if(branch)txt('titleEnd',auto?'140 秒退级 · 指令重算':taken===122&&record.slice(122).every(row=>row[1]===0&&row[3]===0)?'122 秒退级 · 接管结果':'接管结果');
  }
  lastRun={long,peak:q.peak.kn.toFixed(1)};update()
 }
 function advance(now){
  if(go&&!ended&&!seeking){
   clock+=Math.min(.2,Math.max(0,(now-prev)/1000))*rate;
   try{while(clock>=.05&&!ended){clock-=.05;step()}}
   catch(err){go=false;failed=true;console.error(err);warn('计算暂停，请重置本轮');update()}
   dirty=true
  }
  prev=now
 }
 function toggle(){if(seeking)return;$('fork').hidden=true;if(ended||failed)start(true,auto);else{go=!go;prev=performance.now();if(!go)sound.quiet();update()}}
 function enter(run=true){
  endTour();showPage('run');setLink(110);chooseCam(7,true);current=true;
  foot.textContent='6028/S · D · B　/　WebAssembly　/　2 ms';
  nav.querySelectorAll('button').forEach(el=>el.classList.toggle('on',el.id==='driveNav'));
  document.body.classList.add('driving');tag.innerHTML='<em></em>6028/S　·　研究模型';document.querySelector('.tele .ctlread label').textContent='空气制动';
  start(run);window.scrollTo(0,0)
 }
 function leave(){
  ++epoch;current=go=seeking=false;$('loadingDrive').hidden=true;foot.textContent=before;document.body.classList.remove('driving','cabfull');$('driveNav').classList.remove('on');tag.innerHTML=old;$('fork').hidden=true;
  document.querySelector('.tele .ctlread label').textContent='列车管指令';$('endview').hidden=true;
  sound.quiet();clearGraphs();dirty=true
 }
function dial(){
  const a=prep($('dial'));if(!a)return;
  let [g,w,h]=a,r=Math.max(38,Math.min(w*.49-22,(h-28)*.742)),x=w*.5,y=h*.53+r*.343;
  const ang=v=>Math.PI*(.93+v*.0114);
  function arc(l,h,color,d){g.beginPath();g.strokeStyle=color;g.lineWidth=d;g.arc(x,y,r,ang(l),ang(h));g.stroke()}
  arc(0,100,'#344453',8);arc(80,100,'#814d41',8);if(q.v>0)arc(0,clamp(q.v,0,100),q.v>80?'#ff845a':'#69ead3',7);
  let size=Math.max(10,r*.126);
  for(let i=0;i<=100;i+=2){
   let c=Math.cos(ang(i)),s=Math.sin(ang(i)),R=r-8;
   ln(g,x+R*c,y+R*s,x+(R-(i%10?3:8))*c,y+(R-(i%10?3:8))*s,i%10?'#48616f':'#aec8d0',1);
   if(i%20===0)textAt(g,i,x+(r+13)*c,y+(r+13)*s,'#b5c9d3','center',size)
  }
  textAt(g,q.v.toFixed(1),x,y-r*.35,'#f1fbff','center',(q.v>=100?.44:.53)*r,650);
  textAt(g,'km/h',x,y+r*.01,'#86a8bc','center',size);
  textAt(g,(lineSlope(q.x)>0?'坡度 +':'坡度 ')+lineSlope(q.x).toFixed(2)+' ‰',x,y+r*.27,'#a2babf','center',size)
 }
 function plot(){
  let ctx=prep($('labPlot'));if(!ctx)return;
  let [g,w,h]=ctx,f=samples.slice(-200).map(z=>z[link-1]),top=Math.max(200,Math.ceil(Math.max(...f.map(Math.abs))/100)*100),Y=v=>h*(.49-.38*v/top);
  for(let v of [top,0,-top]){ln(g,45,Y(v),w-5,Y(v),'#37495a');textAt(g,v===0?'0':signed(v,0),37,Y(v),'#9bb2c2','right',10)}
  f.forEach((v,i)=>{if(i)ln(g,45+(i-1)*(w-50)/199,Y(f[i-1]),45+i*(w-50)/199,Y(v),v<0?'#ff976e':'#62dfcb',2)})
 }
 function draw(){
  if(seeking)return;
  let frac=ended?1:Math.min(1,clock/.05),x=lerp(oldPos[0],q.x,frac);
  for(let j=0;j<218;j++)smoothPos[j]=x-lerp(oldPos[j],q.positions[j],frac);
  let viewQ={...q,x,level,air,offsets:smoothPos,viewTime:Math.max(0,q.t-(1-frac)*.05)};
  $('tags').hidden=!(camId===4||camId===2);
  if(camId===6)profile(viewQ);else if(world){world.draw(viewQ,smoothPos);if(!$('tags').hidden)markView(viewQ)}
  distribution(q);dial();plot();
  txt('speed',q.v.toFixed(1));txt('meters',q.x.toFixed(1));txt('grade',signed(lineSlope(q.x),2));txt('air',air?'减压 50 kPa':released<0?'定压':'缓解指令');txt('electric',Math.abs(q.motor[0]).toFixed(0));
  let t=steps/20,remaining=Math.ceil(gate(t)),locked=!air&&q.bp[217]<580;
  txt('actual','目标 '+demand+'  ·  当前 '+level+' 级');
  $('needle').style.width=(level*10)+'%';
  let waiting=remaining?'最早 '+remaining+' s 后可'+(air?'缓解':'施闸'):locked?'等待尾管回充':air?'减压 50 kPa':released<0?'定压':'已发缓解指令';
  txt('airState',waiting);txt('gameTime',t.toFixed(1)+' s');
  txt('left',long?Math.max(0,6000-q.x).toFixed(0)+' m 剩余':q.x.toFixed(0)+' / '+Math.round(goal.x)+' m');
  $('distance').style.width=Math.min(100,100*q.x/(long?6000:goal.x))+'%';
  $('progressB').style.display=long?'none':'block';
  if(!long)$('progressB').style.left=clamp(100*ref.x[Math.min(950,Math.floor(steps/4))]/goal.x,0,100)+'%';
  txt('focusLink',link+' 号'+linkName(link));txt('liveForce',signed(q.f[link-1])+' kN');
  $('liveForce').style.color=q.f[link-1]<0?'#ffa074':'#6ef2d7';
  txt('peakLive',q.peak.kn.toFixed(1)+' kN');txt('tensionLive',q.tension.kn.toFixed(1)+' kN');
  txt('when',q.peak.kn>.05?'压峰　'+q.peak.link+' 号 · '+q.peak.t.toFixed(3)+' s':'等待受力变化');
  txt('notice',ended?'本轮已结束　·　合成场景演示，不能直接用于行车决策':failed?'计算暂停，请重置本轮':performance.now()<warnUntil?lastWarning:ask!==air?'已预选'+(ask?'施闸':'缓解')+'，待满足条件后自动生效':auto?(!go?'已暂停　·　按 B 指令继续，或手动接管':'正在按存档指令计算，操作任一制动即可接手'):(exceeded?'曾触发 80 km/h 标记　':'')+(long?'通过 6 km':'目标 '+goal.v.toFixed(1)+' km/h')+'　·　首机电制动 '+Math.abs(q.motor[0]).toFixed(0)+' kN　·　尾管 '+q.bp[217].toFixed(0)+' kPa');
  if(go)sound.update(q,rain,camId===7)
 }
 async function keyPoint(){
  if(seeking)return;
  long=false;start(false,true);branch=seeking=true;
  const key=epoch;
  setLink(110);chooseCam(2,true);
  $('seekbar').value=0;$('loadingDrive').hidden=false;
  try{
   while(steps<2440&&!ended){
    await new Promise(resolve=>setTimeout(resolve,12));
    if(epoch!==key)return;
    let max=Math.min(2440,steps+160);
    while(steps<max&&!ended)step();
    $('seekbar').value=steps
   }
   oldPos.set(q.positions);$('fork').hidden=false
  }catch(err){go=false;failed=true;console.error(err);update()}
  if(epoch===key){seeking=false;$('loadingDrive').hidden=true;dirty=true;demoControl.paint()}
 }
 $('keyPoint').onclick=keyPoint;
 $('nowRamp').onclick=()=>{eLevel(0);toggle()};
 $('laterRamp').onclick=()=>toggle();
 $('driveNav').onclick=()=>{if(!current)enter()};
 $('engine').onclick=toggle;$('resetLab').onclick=()=>start(false,auto);
 $('again').onclick=()=>branch?keyPoint():start(true,auto);$('compareLab').onclick=()=>{showPage('run');jumpPeak('B')};
 $('pilot').onclick=()=>{if(!long&&(!auto||ended)&&!seeking)start(true,true)};$('manual').onclick=()=>{if(ended)start(true);else hand()};
 $('changeCourse').onclick=()=>{long=!long;start(false);sound.quiet()};
 $('pace').onclick=()=>{rate=rate===1?2:rate===2?4:rate===4?.5:1;update()};
 $('how').onclick=()=>{go=false;update();sound.quiet();$('whyLab').showModal()};$('hideHow').onclick=()=>$('whyLab').close();
 $('weather').onclick=()=>{rain=!rain;world?.weather(rain);document.body.classList.toggle('raining',rain);$('weather').classList.toggle('active',rain);$('weather').setAttribute('aria-pressed',String(rain));$('weather').title=rain?'停止降雨 · W':'切换雨天 · W';dirty=true};
 $('light').onclick=()=>{dusk=!dusk;world?.dusk(dusk);document.body.classList.toggle('dusk',dusk);$('light').classList.toggle('active',dusk);dirty=true};
 $('sound').onclick=()=>sound.toggle();$('whistle').onclick=()=>sound.horn();
 $('applyAir').onclick=()=>setAir(50);$('releaseAir').onclick=()=>setAir(0);
 for(let el of $$('[data-l]'))el.onclick=()=>eLevel(+el.dataset.l);
 $('saveLog').onclick=()=>{
  let a=document.createElement('a'),rows=['t_s,goal_step,step,requested_reduction_kPa,reduction_kPa,head_m,head_kmh,tail_bp_kPa,peak_compression_kN,peak_tension_kN,source',...record.map(r=>r.join(','))];
  rows.push([q.t,'','', '', '',q.x,q.v,q.bp[217],q.peak.kn,q.tension.kn,'end'].join(','));
  a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}));a.download='6028S-drive.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3500)
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&current){go=false;update();sound.quiet()}});
 window.addEventListener('keydown',e=>{
  if(!current||seeking||$('whyLab').open||$('about').open||(e.target===$('distribution')&&e.key.startsWith('Arrow'))||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Space'){if(!e.repeat)toggle()}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft')eLevel(demand+(e.key==='ArrowRight'?1:-1));
  else if(e.code==='KeyA')setAir(50);else if(e.code==='KeyR')setAir(0);
  else if(e.code==='KeyC'){const list=[7,0,1,2,3,4,5,8,6];document.querySelector('[data-cam="'+list[(list.indexOf(camId)+1)%list.length]+'"]').click()}
  else if(e.code==='KeyW'){if(!e.repeat)$('weather').click()}else if(e.code==='KeyL')$('light').click();else if(e.code==='KeyH'){if(!e.repeat)sound.horn()}
  else if(e.key==='Escape')document.body.classList.remove('cabfull');else return;
  e.stopImmediatePropagation();e.preventDefault()
 },true);
 return {enter,keyPoint,leave,advance,draw,get current(){return current},get state(){return {steps,go,ended,failed,auto,air,ask,level,demand,peak:q.peak,v:q.v,x:q.x,t:q.t,taken,long}}}
})();
