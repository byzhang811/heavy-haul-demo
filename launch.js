(()=>{
 const el=id=>document.getElementById(id), status=el('loading');
 let ready=false,wanted=null,failure=false;
 function enter(kind){
  if(failure){location.reload();return}
  if(!ready){wanted=kind;el(kind).textContent='准备中…';return}
  document.body.classList.remove('landing');el('entrance').remove();
  if(kind==='walk')demoControl.startStep(0);
  else if(kind==='explore')window.lab.enter(true);
  demoControl.paint();
  el(kind==='explore'?'engine':'guide').focus({preventScroll:true})
 }
 for(let k of ['walk','explore'])el(k).onclick=()=>enter(k);
 function js(src){
  return new Promise((ok,no)=>{let z=document.createElement('script');z.src=src;z.onload=ok;z.onerror=no;document.body.append(z)})
 }
 async function fetchCases(){
  const response=await fetch('replay.bin');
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
 Promise.all([fetchCases(),js('three.min.js').catch(()=>{}),js('world.js')]).then(()=>js('app.js')).then(()=>js('drive.js')).then(()=>{
  if(!window.demoControl)throw Error('start failed');
  ready=true;status.textContent='已就绪　·　导览约 87 秒　/　体验为简化模型';
  if(wanted||location.search==="?tour"||location.search==="?replay")enter(wanted||(location.search==="?tour"?"walk":"replay"))
 }).catch(()=>{failure=true;status.textContent='加载未完成，请检查网络后重试';el('explore').textContent='重新加载';el('walk').hidden=true})
})()
