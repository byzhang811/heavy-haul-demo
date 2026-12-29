(()=>{
 const el=id=>document.getElementById(id), status=el('loading');
 let ready=false,wanted=null,failure=false;
 let preview=null;
 function beginPreview(){
  if(!world||!el('entrance')||innerWidth<850||innerHeight<480||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const view=el('view'),parent=view.parentNode,neighbour=view.nextSibling,animate=el('motion'),mq=matchMedia('(min-width:850px) and (min-height:480px)');
  el('entrance').append(view);view.style.visibility='hidden';view.setAttribute('aria-hidden','true');
  let t=0,last=0,paused=false,req=0;
  world.choose(0,null,true);
  function pose(now){
   if(!preview||!world)return;
   if(!paused)req=requestAnimationFrame(pose);
   if(!mq.matches||document.hidden||now-last<40)return;
   if(last)t+=Math.min(90,now-last)/1000;
   last=now;
   const u=Math.min(1,t/32),e=u*u*(3-2*u);
   const f=frame(C.B,Math.min(184,14.9+.62*t));
   world.draw(f,f.offsets,[4.8+Math.sin(t*.134),33.4-1.1*e,60-12*e+Math.sin(t*.14)*3,10.8-3.3*e,1.9,36]);
   view.style.visibility='visible';if(t>265)stop()
  }
  function stop(){paused=true;cancelAnimationFrame(req);animate.textContent='播放画面';animate.setAttribute('aria-pressed','true')}
  animate.hidden=false;
  animate.onclick=()=>{if(paused){if(t>265)t=0;paused=false;last=0;animate.textContent='暂停画面';animate.setAttribute('aria-pressed','false');req=requestAnimationFrame(pose)}else stop()};
  preview=()=>{cancelAnimationFrame(req);view.style.visibility='';view.removeAttribute('aria-hidden');parent.insertBefore(view,neighbour);preview=null};
  if(world.software)stop();else req=requestAnimationFrame(pose)
 }
  function enter(kind){
  if(failure){location.reload();return}
  if(!ready){wanted=kind;el(kind).textContent='准备中…';return}
  if(preview)preview();document.body.classList.remove('landing');el('entrance').remove();
  if(kind==='walk')demoControl.startStep(0);
  else if(kind==='explore')window.lab.enter(true);
  else if(kind==='startFork'){lab.enter(false);lab.keyPoint()}
  demoControl.paint();
  el((kind==='explore'||kind==='startFork')?'engine':'guide').focus({preventScroll:true})
 }
 for(let k of ['walk','explore','startFork'])el(k).onclick=()=>enter(k);
 function js(src){
  return new Promise((ok,no)=>{let z=document.createElement('script');z.src=src+'?v=3.0.0';z.onload=ok;z.onerror=no;document.body.append(z)})
 }
 async function fetchCases(){
  const response=await fetch('replay.bin?v=3.0.0');
  if(!response.ok)throw Error('replay unavailable');
  const raw=await response.arrayBuffer();
  let data;
  if('DecompressionStream' in window){
   let stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
   data=await new Response(stream).json()
  }else{await js('inflate.js');data=JSON.parse(new TextDecoder().decode(fflate.gunzipSync(new Uint8Array(raw))))}
  for(let a of Object.values(data.cases)){
   for(let k of ['bc','bp','offsets','f']){
    let x=a[k],scale=k==='offsets'?1000:10;
    if(k==='offsets')for(let j=1;j<x.length;j++)for(let n=0;n<x[j].length;n++)x[j][n]+=x[0][n];
    for(let row of x)for(let n=0;n<row.length;n++)row[n]/=scale
   }
   for(let k of ['f109','f110']){
    for(let j=0;j<a[k].length;j++)a[k][j]/=10
   }
  }
  window.DATA=data
 }
 Promise.all([fetchCases(),js('three.min.js').catch(()=>{}),js('world.js'),js('valley.js'),js('cab.js'),js('sound.js'),js('engine.js').then(async()=>{window.railEngine=await createRailEngine('engine.wasm?v=3.0.0')})]).then(()=>js('app.js')).then(()=>js('drive.js')).then(()=>{
  if(!window.demoControl)throw Error('start failed');
  ready=true;status.textContent='实时引擎已就绪　/　导览约 87 秒';
  if(location.search==="?challenge"&&!wanted)enter("startFork");
  else if(location.search==="?drive"&&!wanted)enter("explore");
  else if(wanted||location.search==="?tour"||location.search==="?replay")enter(wanted||(location.search==="?tour"?"walk":"replay"));
  else beginPreview()
 }).catch(e=>{console.error(e);failure=true;status.textContent='加载未完成，请检查网络后重试';el('explore').textContent='重新加载';el('walk').hidden=true})
})()
