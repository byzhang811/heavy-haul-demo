'use strict';
const $=id=>document.getElementById(id), $$=s=>Array.from(document.querySelectorAll(s)),D=DATA,keys=['A','B','early'],C=D.cases,labels=['A 基准','B 对照','B′ 提前退级'],labelsCol=['#467fc4','#d96730','#09867b'];
const paths={play:'M7 4 20 12 7 20Z',pause:'M7 4v16M16 4v16',expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',cam:'M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 7v.7',reset:'M4 9a8.5 8.5 0 1 1 0 7M4 3v6h6',restart:'M5 5v14M19 5 9 12l10 7Z',peak:'M2 13h5l3-9 4 16 3-9 2 2h3',arrow:'M3 12h17m-6-6 6 6-6 6',close:'M5 5l14 14M5 19 19 5',next:'M5 5v14l10-7ZM19 5v14',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'};
function icon(k){return '<svg width="17" height="17" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?4:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
$$('[data-i]').forEach(o=>o.innerHTML=icon(o.dataset.i))
let mode='B',c=C.B, time=115, speed=2, running=false, page='run', camId=0, link=110,pressure='bc',world,dirty=true,guide=-1,gstart=0,last=0,stopped=false,plotCache=new Map();
const pickW=()=>link===109?108:link;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(a,l,h)=>Math.min(h,Math.max(l,a)),tick=v=>Math.round(clamp(v,0,190)*500)/500;
const signed=(v,n=1)=>(Math.abs(v)<.5*10**-n?'':v<0?'−':'+')+Math.abs(v).toFixed(n);
function lineSlope(x){return D.route.find(r=>x<r[1])?.[2]||0}
function elevation(x){let y=0;for(const [a,b,g] of D.route){y+=(Math.min(x,b)-a)*g/1000;if(x<=b)break}return y}
function frame(q,t){
 const u=Math.round(t*500)/100,i=Math.min(Math.floor(u),950),j=Math.min(i+1,950),r=u-i;
 let obj={air:q.air[i],notch:q.notch?.[i],t,level:Math.abs(q.notch?.[i]||0)},pk=q.peak;
 if(Math.abs(t-pk.t)<.00001)return Object.assign(obj,pk);
 for(let k of ['x','v'])obj[k]=lerp(q[k][i],q[k][j],r);
 for(let k of ['offsets','bc','bp','f','motor'])obj[k]=q[k][i].map((e,h)=>lerp(e,q[k][j][h],r));
 obj.f[108]=q.f109[Math.round(t*500)]; obj.f[109]=q.f110[Math.round(t*500)];
 return obj
}
function state(v){running=v;$('play').innerHTML=icon(v?'pause':'play');last=performance.now();dirty=true}
function setTime(t,pause=true){time=tick(t);if(pause)state(false);dirty=true}
function slider(el,frac){el.style.setProperty('--progress',100*frac+'%')}
function linkName(j){return j===109?'从控前钩':j===110?'从控后钩':D.kind[j-1]===2?'牵引杆':'车钩'}
function active(selector,att,val){for(let el of $$(selector)){let on=el.dataset[att]===String(val);el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))}}
function chooseCam(id,now=false){
 camId=world?id:6;
 $('view').hidden=camId===6;$('profile').hidden=camId!==6;
 document.body.classList.toggle('incab',camId===7);if(camId!==6)world.choose(camId,null,now);
 $('viewtag').textContent=camId===6?'纵向压缩 · 高差放大':camId===7?'驾驶室示意 · 拖动环视':camId===8?'路侧跟拍 · 点击复位切换机位':'三维示意 · 拖动旋转';
 active('[data-cam]','cam',camId);dirty=true;
}
function changeCase(k){
 mode=k;c=C[k];$('runlabel').textContent=k==='early'?'固定指令 · 干预回放':'规则控制 · 仿真';active('[data-case]','case',k);
 $('scenario').textContent=(k==='A'?'阈值曲线':'过原点曲线')+'　'+c.release+' s 缓解 · '+c.ramp+' s 开始退级';
 $('max').textContent=c.peak.kn.toFixed(1)+' kN';$('maxT').textContent=c.peak.t.toFixed(3)+' s';
 let points=[[3,'施闸'],[c.release,'缓解'],[c.ramp,'退级'],[190,'']];
 $('marks').innerHTML=points.map(([t,lab],i)=>'<button data-t="'+t+'" '+(i!==3?'style="left:'+100*t/190+'%"':'')+'>'+lab+' '+t+'s</button>').join('');
 $$('[data-t]').forEach(el=>el.onclick=()=>setTime(+el.dataset.t));clearGraphs();dirty=true
}
function setLink(j,move=false){
 link=clamp(Math.round(j),1,217);
 $('flabel').textContent=link+' 号 · '+linkName(link);
 $('plabel').textContent=(pickW()+1)+' 号车体 · '+(pressure==='bc'?'制动缸':'列车管');
 $('swapP').textContent=pressure==='bc'?'看管压':'看缸压';
 if(move&&camId!==6){
  if(link===110)chooseCam(2);
  else{document.body.classList.remove('incab');camId=-1;world.choose(1,link-1);active('[data-cam]','cam',-1);$('viewtag').textContent='跟随 '+link+' 号连接'}
 }
 clearGraphs();dirty=true
}
function clearGraphs(){plotCache.clear()}
function prep(cv){
 let w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
 if(!w||!h)return null;
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 let g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.lineCap='round';g.lineJoin='round';return [g,w,h]
}
function textAt(g,str,x,y,col='#62788c',align='left',size=11,weight=450){
 if(g.canvas.id==="distribution"&&window.lab?.current)col="#bed2e1";
 g.font=weight+' '+size+'px "Segoe UI",system-ui,"PingFang SC","Microsoft YaHei",sans-serif';g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.fillText(str,x,y)
}
function ln(g,x,y,X,Y,col,w=1){
 g.beginPath();g.strokeStyle=col;g.lineWidth=w;g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
}
function dot(g,x,y,c,r=3.5){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();g.lineWidth=1.6;g.strokeStyle='#fff';g.stroke()}
function trace(id,arr,values,mn,mx,pens,labels,timeMark=time/190,xticks=null){
 const cv=$(id),ctx=prep(cv);if(!ctx)return;
 let [g,w,h]=ctx,L=id==='cmpplot'?49:35,R=w-13,B=h-19,T=9,Y=y=>B-(B-T)*(y-mn)/(mx-mn),X=f=>L+(R-L)*f;
 if(B-T<16)return;
 let key=id+'-'+w+'-'+h,bb=plotCache.get(key);
 if(!bb){
  bb=document.createElement('canvas');bb.width=cv.width;bb.height=cv.height;let gg=bb.getContext('2d');gg.setTransform(cv.width/w,0,0,cv.height/h,0,0);
  for(let y of labels){
   gg.setLineDash(y===0?[]:[3,3]);ln(gg,L,Y(y),R,Y(y),y===0?'#c1cfd6':'#dbe4ec');gg.setLineDash([]);textAt(gg,(y<0?'−':'')+Math.abs(y),L-5,Y(y),'#768795','right',10)
  }
  for(let [u,txt] of (xticks||[[0,'0'],[.5,'95'],[1,'190 s']]))textAt(gg,txt,X(u),B+12,'#768795',u===0?'left':u===1?'right':'center',10);
  arr.forEach((series,j)=>{
   let xstep=Math.max(1,Math.ceil(series.length/((R-L)*2)));
   gg.beginPath();gg.lineJoin='round';gg.strokeStyle=pens[j];gg.lineWidth=arr.length>1?1.56:1.67;
   // Preserve both extrema within each subpixel bucket.
   for(let i=0;i<series.length;i+=xstep){
    let e=Math.min(i+xstep,series.length),hi=i,lo=i;
    for(let z=i+1;z<e;z++){if(series[z]>series[hi])hi=z;if(series[z]<series[lo])lo=z}
    for(let b of hi===lo?[hi]:[Math.min(hi,lo),Math.max(hi,lo)])gg.lineTo(X(b/(series.length-1)),Y(series[b]))
   }
   gg.stroke();
   if(arr.length===1){gg.lineTo(R,Y(clamp(0,mn,mx)));gg.lineTo(L,Y(clamp(0,mn,mx)));gg.closePath();gg.fillStyle=pens[j]+'10';gg.fill()}
   if(id==='sweep')series.forEach((q,i)=>dot(gg,X(i/(series.length-1)),Y(q),pens[0],2.5))
  });
  plotCache.set(key,bb)
 }
 g.drawImage(bb,0,0,w,h);const x=X(timeMark);
 ln(g,x,T,x,B,'#627789',1);
 values.forEach((y,j)=>dot(g,x,Y(y),pens[j],4.3));
 cv._fraction=e=>clamp((e.clientX-cv.getBoundingClientRect().left-L)/(R-L),0,1)
}
let series={};
function charts(q){
 if(!series.f||series.tag!==[mode,link,pressure].join()){
  series={tag:[mode,link,pressure].join(),f:link===109?c.f109:link===110?c.f110:c.f.map(r=>r[link-1]),p:c[pressure].map(r=>r[pickW()])};
 }
 let y=q.f[link-1],p=q[pressure][pickW()];
 $('sign').textContent=y<-.05?'压缩':y>.05?'拉伸':'近零';$('sign').classList.toggle('neg',y<-.05);
 $('fval').textContent=signed(y);$('pval').textContent=p.toFixed(1);
 $('fval').style.color=y<0?'#c45b23':'#108179';
 trace('forcePlot',[series.f],[y],-1000,500,['#d66b36'],[500,0,-1000]);
 trace('pressPlot',[series.p],[p],pressure==='bc'?0:520,pressure==='bc'?150:610,['#277db3'],pressure==='bc'?[0,75,150]:[530,570,610])
}
function distribution(q){
 const live=window.lab?.current;
 let cv=$('distribution'),ctx=prep(cv);if(!ctx)return;
 let [g,w,h]=ctx,L=50,R=w-12,dx=(R-L)/218,Y=h*.57,a=h*.225,b=h*.205;
 textAt(g,'连接力',0,Y-a*.54);textAt(g,'制动缸',0,Y+b*.55);
 for(let i=0;i<218;i++){
  let x=L+dx*i,f=q.f[Math.min(i,216)],bc=q.bc[i];
  if(i<217){
   g.fillStyle=f<0?'rgba(203,89,20,'+(.085+.915*Math.pow(Math.min(1,-f/940),live?.6:1))+')':'rgba(4,144,122,'+(.09+.91*Math.pow(Math.min(1,f/480),live?.62:1))+')';
   g.fillRect(x+dx*.5,Y-a-1,dx-.15,a)
  }
  g.fillStyle=(i===0||i===109)?'#1a364e':'rgba(33,127,186,'+(.085+.915*Math.pow(clamp(bc/150,0,1),live?.71:1))+')';g.fillRect(x,Y+1,dx-.13,b)
 }
 let sx=L+link*dx;
 for(let [i,txt,align] of [[0,'首机 01','left'],[109,'从控机车 110','center'],[218,'列尾 218','right']]){
  let x=L+dx*i;ln(g,x,Y-a-6,x,Y+b+5,'#32536e',1);
  textAt(g,txt,x,11,'#2b485e',align,w<600?10:12,630)
 }
 if(w>620)for(let j of [27,54,81,136,163,190]){textAt(g,'#'+j,L+dx*j,12,'#7c8e9e','center',10);ln(g,L+dx*j,Y-a-5,L+dx*j,Y-a-2,'#aebcc8')}
 g.strokeStyle=window.lab?.current?'#f4fcff':'#102c41';g.lineWidth=1.7;g.strokeRect(sx-Math.max(2,dx*.54),Y-a-3,Math.max(4,1.08*dx),a+b+6);
 g.fillStyle=window.lab?.current?'#ddeeff':'#122d42';g.beginPath();g.moveTo(sx-4,Y+b+10);g.lineTo(sx+4,Y+b+10);g.lineTo(sx,Y+b+5);g.fill();
 cv._index=e=>(e.clientX-cv.getBoundingClientRect().left-L)/dx;
 $('detail').textContent=link+' 号'+linkName(link)+'  '+signed(q.f[link-1])+' kN　｜　'+(pickW()+1)+' 号车体  ·  缸压 '+q.bc[pickW()].toFixed(1)+' kPa　管压 '+q.bp[pickW()].toFixed(1)+' kPa'
}
function profile(q){
 const ctx=prep($('profile'));if(!ctx)return;
 let [g,w,h]=ctx,bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#1a3d5a');bg.addColorStop(1,'#0d2135');g.fillStyle=bg;g.fillRect(0,0,w,h);
 const full=window.lab?.current&&lab.state.long,endX=full?6480:4010,span=endX+2870;
 let X=x=>.045*w+(x+2870)/span*.91*w,Y=x=>h*(full?.37:.406)-elevation(x)*h*(full?.0044:.0059);
 for(let x=full?-2000:-2500;x<endX-300;x+=w<650?(full?2000:1500):1000){ln(g,X(x),h*.205,X(x),h*.637,'#ffffff1c');textAt(g,(x/1000)+' km',X(x),h*.674,'#b3c4d4','center',11)}
 for(let [i,r] of D.route.entries()){
  let l=i?r[0]:-2870,end=Math.min(endX,r[1]);ln(g,X(l),Y(l),X(end),Y(end),'#d0e4ec',2);
  textAt(g,signed(r[2],2)+'‰',X((l+end)/2),h*.175,'#9bede0','center',w>600?15:11,600)
 }
 for(let i=217;i>=0;i--){
  let x=q.x-q.offsets[i],loc=i===0||i===109;
  g.fillStyle=loc?'#ffb858':i<pickW()?'#c8d5dd':'#79c5c4';let ww=Math.max(loc?5:1,D.lengths[i]*w*.91/span);
  g.fillRect(X(x)-ww/2,Y(x)-(loc?16:9),ww-.18,loc?14:7);
  if(loc)textAt(g,i?'从控':'首机',X(x),Y(x)-29,'#ffc874','center',11,650)
 }
 const z=q.x-q.offsets[link-1]+D.lengths[link-1]*-.5;dot(g,X(z),Y(z)+7,'#f18a46',4);textAt(g,link+' 号',X(z),Y(z)+23,'#ffe9cd','center',11)
}
function compare(){
 let n=Math.round(time*500),zs=keys.map(k=>C[k].f110[n]);
 trace('cmpplot',keys.map(k=>C[k].f110),zs,-1000,500,labelsCol,[500,250,0,-250,-500,-750,-1000],time/190,[[0,'0'],[.25,'47.5'],[.5,'95'],[.75,'142.5'],[1,'190 s']]);
 $('cmpread').innerHTML='<span>'+time.toFixed(3)+' s</span>'+zs.map((v,i)=>'<span style="color:'+labelsCol[i]+'">'+labels[i].split(' ')[0]+'　'+signed(v)+' kN</span>').join('');
 let index=+$('ramp').value,r=D.sweep[index],z=D.sweep;
 trace('sweep',[z.map(x=>x.peak)],[r.peak],600,1000,['#11857b'],[600,700,800,900,1000],index/(z.length-1),[0,.25,.5,.75,1].map(x=>[x,z[Math.round(x*(z.length-1))].ramp+' s']));
 $('insight').textContent=r.link===110?'B 在退级指令前已达约 922 kN。B′ 是固定指令干预，不能把峰值归因于退级瞬间。':'这个时序的最大压缩力在 '+r.link+' 号连接。只测 110 号钩能核对该处响应，无法确认全列峰值。';
 slider($('ramp'),index/(z.length-1));$('rtime').textContent=r.ramp;$('rpeak').textContent=r.peak.toFixed(1);$('peaked').textContent=r.link+' 号 · '+r.t.toFixed(3)+' s';
}
function timeBar(){
 $('clock').textContent=time.toFixed(3);$('seek').value=time;slider($('seek'),time/190);
 for(let el of $$('[data-t]'))el.classList.toggle('hit',Math.abs(time-Number(el.dataset.t))<.22)
}
function paint(){
 if($('view').parentNode?.id==='entrance'){dirty=false;return}
 if(window.lab?.current){dirty=false;window.lab.draw();return}
 dirty=false;
 if(page==='compare'){compare();return}
 if(page==='verify')return;
 let q=frame(c,time);
 $('tags').hidden=!(camId===4||camId===2);
 if(camId===6)profile(q);else if(world){world.draw(q,q.offsets);if(!$('tags').hidden)markView(q)}
 timeBar();charts(q);distribution(q);
 $('speed').textContent=q.v.toFixed(1);$('meters').textContent=q.x.toFixed(1);$('grade').textContent=signed(lineSlope(q.x),2);
 $('air').textContent=q.air?'减压 '+q.air+' kPa':time<c.apply?'定压':'缓解';
 $('electric').textContent=Math.abs(q.motor[0]).toFixed(0);
}
function showPage(v){
 if(window.lab?.current)window.lab.leave();
 page=v;state(false);document.body.classList.remove('immersive');for(let div of $$('.page'))div.hidden=div.id!==page;active('[data-page]','page',v);
 clearGraphs();dirty=true;window.scrollTo(0,0)
}
function jumpPeak(k){
 if(page!=='run')showPage('run');
 changeCase(k);setTime(c.peak.t);setLink(c.peak.link);chooseCam(2,true)
}
function pointer(cv,f){
 let drag=false;
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=true;f(e)};
 cv.onpointermove=e=>{if(drag)f(e)};
 cv.onpointerup=cv.onpointercancel=()=>drag=false;
}
function init(){
 $('model').textContent='两台双节电力机车各带 108 辆 C80。合成工况总质量 '+D.massT.toFixed(1)+' t，名义全长 '+D.lengthM.toFixed(3)+' m。218 个质点、217 个连接，采用串联缓冲器模型 S 和扩散补风模型 D。电制动力显示首机轮周幅值。';
 $('legend').innerHTML=labels.map((s,i)=>'<span><b style="background:'+labelsCol[i]+'"></b>'+s+'</span>').join('');
 $('compareCards').innerHTML=keys.map((k,i)=>{
  let q=C[k];
  return '<button data-open="'+k+'"><div class="bar"><strong style="color:'+labelsCol[i]+'">'+labels[i]+'</strong><small>缓解 '+q.release+' s　退级 '+q.ramp+' s</small></div><div class="bar"><div><b>'+q.peak.kn.toFixed(1)+'</b> kN</div><small>'+q.peak.t.toFixed(3)+' s　↗</small></div></button>'
 }).join('');
 $('ramp').max=D.sweep.length-1;$('ramp').min=0;$('ramp').value=Math.max(0,D.sweep.findIndex(q=>q.ramp===140));
 $('limits').textContent=D.sweep[0].ramp+'–'+D.sweep.at(-1).ramp+' s';
 $('fieldbars').innerHTML=[['大秦 · 170 kPa 减压　停车距离',1083,729,'m'],['大秦 · 同次制动　最大压钩力',1631,1549,'kN'],['朔黄 · 80 kPa 减压　停车距离',1978,821,'m']].map(([name,a,b,u])=>'<div class="entry"><h3>'+name+'</h3><p><span style="background:#163e61;width:62%"></span>'+a+' '+u+'</p><p><span style="background:#159f90;width:'+62*b/a+'%"></span>'+b+' '+u+'</p></div>').join('');
 $$('[data-open]').forEach(el=>el.onclick=()=>jumpPeak(el.dataset.open));
 $$('[data-case]').forEach(el=>el.onclick=()=>{state(false);changeCase(el.dataset.case)});
 $$('[data-cam]').forEach(el=>el.onclick=()=>{if(+el.dataset.cam===2)setLink(110);chooseCam(+el.dataset.cam)});
 $$('[data-page]').forEach(el=>el.onclick=()=>showPage(el.dataset.page));
 $('back1').onclick=$('back2').onclick=()=>showPage('run');
 $('seek').oninput=e=>setTime(+e.target.value);
 $('other').onclick=()=>{$('ramp').value=D.sweep.findIndex(r=>r.ramp===128);dirty=true};
 $('ramp').oninput=()=>{dirty=true};
 $('rate').onchange=()=>{speed=+$('rate').value};
 $('play').onclick=()=>{if(time>=190)time=0;state(!running)};
 $('restart').onclick=()=>setTime(0);$('peak').onclick=()=>jumpPeak(mode);
 $('microNext').onclick=()=>setTime(time+.002);$('microPrev').onclick=()=>setTime(time-.002);
 $('swapP').onclick=()=>{pressure=pressure==='bc'?'bp':'bc';setLink(link)};
 $('to110').onclick=()=>{setLink(110);chooseCam(1)};
 for(let id of ['forcePlot','pressPlot','cmpplot'])pointer($(id),e=>{let t=$(id)._fraction?.(e);if(t!==undefined)setTime(190*t)});
 pointer($('sweep'),e=>{if(!$('sweep')._fraction)return;$('ramp').value=Math.round($('sweep')._fraction(e)*(D.sweep.length-1));dirty=true});
 pointer($('distribution'),e=>{if($('distribution')._index)setLink($('distribution')._index(e),true)});
 $('distribution').onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();setLink(link+(e.key==='ArrowRight'?1:-1),true)}};
 $('info').onclick=()=>{if(window.lab?.current){$('how').click();return}state(false);$('about').showModal()};$('close').onclick=()=>$('about').close();
 $('about').onclick=e=>{if(e.target===$('about')&&e.clientX<$('about').getBoundingClientRect().left)$('about').close()};
 $('focus').onclick=()=>{if(window.lab?.current){document.body.classList.toggle('cabfull');dirty=true;return}document.body.classList.toggle('immersive');clearGraphs();dirty=true;window.scrollTo(0,0)};
 $('resetCam').onclick=()=>{chooseCam(camId<0?0:camId,true);world?.reset()};
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){if(window.lab?.current){$('focus').click();return}showPage('run');$('focus').click()}};
 $('csv').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF相对时间_s,相对里程_m,首机速度_kmh,首机制动级位,从控制动级位,首机电制动力_kN,从控电制动力_kN,列车管减压指令_kPa,空气制动状态,车体编号,列车管压力_kPa,制动缸压力_kPa,从控前钩力_kN,从控后钩力_kN,坡度_千分数,备注\r\n'],{type:'text/csv;charset=utf-8'}));a.download='重载列车_同步记录字段_空表.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
 window.addEventListener('resize',()=>{dirty=true;clearGraphs()});
 for(let s of ['pointermove','pointerup','wheel'])$('view').addEventListener(s,()=>dirty=true);
 window.addEventListener('keydown',e=>{
 if($('about').open||document.body.classList.contains('landing')||$('whyLab')?.open)return;
 if(e.key==='Escape'){if(guide>=0)endTour();else if(document.body.classList.contains('immersive'))$('focus').click();return}
 if(window.lab?.current)return;
 if(e.target.matches('select,input')||page!=='run')return;
 if(e.code==='KeyW'&&!e.repeat)$('weather')?.click();if(e.code==='KeyL'&&!e.repeat)$('light')?.click();
 if(e.code==='Space'||['ArrowRight','ArrowLeft','KeyP'].includes(e.code)){e.preventDefault();endTour();if(e.code==='Space')$('play').click();else if(e.code==='KeyP')jumpPeak(mode);else setTime(time+(e.key==='ArrowRight'?1:-1))}
 });
 $('guide').onclick=()=>{if(guide>=0)endTour();else startStep(0)};
 $('skip').onclick=()=>startStep(guide+1);$('stopTour').onclick=endTour;
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#tour,#guide')&&guide>=0)endTour()},true);
 document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden){endTour();state(false)}});
}
const tour=[
 [8,0,0,2,'两台双节机车，216 辆 C80','看首机施加制动。整列约 2.66 公里，首尾响应有时间差。'],
 [6,4,17,2,'218 个车体 · 217 个连接','下方两条色带分别表示连接力和货车制动缸压力。'],
 [7,6,91,2,'同一列车跨越多个坡段','纵坡放大显示。不同位置的车辆同时受到不同坡度的作用。'],
 [7,1,103,1.5,'106 s　空气制动开始缓解','观察从控机车后方的 111 号车体。缓解指令发出后，缸压需要时间才能消退。'],
 [7,3,122,2,'电制动仍在维持','工况 B 中，首机在 140 秒开始降低电制动级位。压钩力在退级之前已开始增大。'],
 [8,2,136,.65,'110 号后钩　观察压缩冲击','从控机车后方出现压缩。看右侧 110 号钩力与相邻货车的制动缸压力。'],
 [7,2,140.416,0,'140.416 s　最大压钩力 935.4 kN','定位到 2 毫秒力学步。峰值在从控机车后钩。负号表示压缩。'],
 [8,1,130,1.4,'对照 B′　122 s 开始退级','保持空气制动指令不变，只把电制动退级提前 18 秒。比较同期后钩力。'],
 [7,2,18.07,0,'18.070 s　全段最大值变为 653.9 kN','此时最大值来自更早的一次冲击。两个峰的位置相同，出现时间不同。'],
 [10,-1,140.416,0,'','看下方的 128 秒工况。最大压缩力移至 51 号连接。单测从控后钩，无法确认全列最大值。'],
 [12,-2,0,0,'','我们希望用一段经过脱敏的同步实测记录，验证缸压消退、操纵动作与峰值的时序关系。']
];
function endTour(){if(guide<0)return;guide=-1;$('tour').hidden=$('caption').hidden=true;$('guide').innerHTML=icon('play')+'自动导览';state(false)}
function startStep(i){
 if(i>=tour.length){endTour();return}
 guide=i;let [dur,cam,t,rate,title,words]=tour[i];
 showPage(cam===-1?'compare':cam===-2?'verify':'run');
 $('tour').hidden=false;$('caption').hidden=!title;$('caption').textContent=title;$('tourtext').textContent=words;$('progress').textContent=(i+1)+' / '+tour.length;$('guide').innerHTML=icon('close')+'结束导览';
 if(cam>=0){changeCase(i<7?'B':'early');setLink(110);pressure='bc';setLink(110);chooseCam(cam,true)}
 if(cam===-1)$('ramp').value=D.sweep.findIndex(q=>q.ramp===128);
 setTime(t);gstart=performance.now()
}
function loop(now){
 if(stopped)return;
 if(window.lab?.current)window.lab.advance(now);
 if(guide>=0){let p=tour[guide],elapsed=(now-gstart)/1000;if(elapsed>=p[0])startStep(guide+1);else if(p[3]){time=tick(p[2]+Math.max(0,elapsed)*p[3]);dirty=true}}
 if(running){time+=Math.max(0,Math.min((now-last)/1000,.25))*speed;if(time>=190){state(false);time=190}dirty=true}
 last=now;
 if(dirty||(page==="run"&&camId!==6&&world?.inMotion()))paint();
 requestAnimationFrame(loop)
}
function fallback(){world=null;$$('[data-cam]').forEach(e=>e.disabled=+e.dataset.cam!==6);$('resetCam').disabled=true;chooseCam(6);$('viewtag').textContent='坡面回放 · 当前设备未启用 WebGL'}
init();changeCase('B');setLink(110);
try{if(!location.hash.includes('profile'))world=makeScene($('view'),D)}catch(e){console.error('3D '+e.stack)}
if(!world)fallback();else chooseCam(0,true);
$('view').addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
window.demoControl={showPage,chooseCam,setTime,changeCase,paint,jumpPeak,startStep,endTour,frame,stop:()=>{stopped=true},get state(){return {link,time,mode,camId,page,guide,world:!!world}}};
paint();requestAnimationFrame(loop);
function markView(q){
 let e=prep($('tags'));if(!e)return;let [g,w,h]=e;
 const ink='#0c2336eb',light='#e8fbff',col='#80f8e4';
 if(camId===4){
  let pts=[217,109,0].map(i=>world.project(q.x-q.offsets[i],4));
  let texts=['列尾','从控机车','首机'];
  if(pts.some(p=>p[2]>1))return;
  for(let j of [0,1]){let [x,y]=pts[j],[a,b]=pts[j+1];ln(g,x,y,a,b,'#022134bb',6);ln(g,x,y,a,b,col,2)}
  for(let i of [0,2,1]){
   const [x,y]=pts[i],ty=y-Math.min(.16*h,74),u=w<550?11:13;
   ln(g,x,y,x,ty,col,1.5);dot(g,x,y,'#072e3b',6);dot(g,x,y,col,3.4);
   g.fillStyle=ink;g.beginPath();g.roundRect(x-u*3.1,ty-14,u*6.2,28,8);g.fill();textAt(g,texts[i],x,ty,light,'center',u,600)
  }
 }else{
  const val=q.f[109],a=Math.min(1,Math.abs(val)/1000),x=q.x-q.offsets[109]-17.67;
  let [X,Y,z]=world.project(x,.87),color=val<0?'#ff904f':'#62f9e3';
  if(z>1||X<.1*w||X>.9*w||Y<h*.21||Y>.68*h)return;
  let width=Math.min(w*.23,h*.38)*(a*.77+.24),m=h*.109;
  function arr(A,B,s){
   let d=Math.sign(B-A);g.beginPath();g.moveTo(A,Y-s*.4);g.lineTo(B-d*s,Y-s*.4);g.lineTo(B-d*s,Y-s);g.lineTo(B,Y);g.lineTo(B-d*s,Y+s);g.lineTo(B-d*s,Y+s*.4);g.lineTo(A,Y+s*.4);g.closePath();g.strokeStyle='#0d2637ae';g.lineWidth=3;g.stroke();g.fillStyle=color;g.fill()
  }
  if(a>.003)for(let s of [-1,1]){
   let A=X+s*m,B=A+s*width;arr(val<0?B:A,val<0?A:B,Math.max(7,h*.029))
  }
  let u=w<500?11:14,ty=Y-h*.166;
  ln(g,X,Y-m*.72,X,ty,color,1.5);
  g.fillStyle=ink;g.beginPath();g.roundRect(X-5*u,ty-15,10*u,30,9);g.fill();
  textAt(g,(a<.003?'近零':val<0?'压缩':'拉伸')+'  '+Math.abs(val).toFixed(1)+' kN',X,ty,color,'center',u,650)
 }
}
