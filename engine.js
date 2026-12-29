/* Local engine runtime. Each instance owns one private state and its views. */
globalThis.createRailEngine=async function(source='engine.wasm'){
 const data=typeof source==='string'||source instanceof URL?await (async()=>{
   const res=await fetch(source);if(!res.ok)throw Error('Engine HTTP '+res.status);return res.arrayBuffer()
 })():source;
 const result=await WebAssembly.instantiate(data,{});
 const api=(result.instance||result).exports;
 const ptr=api.reset();
 let pos=ptr;
 function view(n){const r=new Float64Array(api.memory.buffer,pos,n);pos+=8*n;return r}
 const positions=view(218),velocities=view(218),offsets=view(218),f=view(217),
       bc=view(218),bp=view(218),ar=view(218),motor=view(2),summary=view(15);
 function peak(j,sign){return {kn:summary[j],signedKn:summary[j]*sign,link:summary[j+1],t:summary[j+2]}}
 function read(){
  const compression=peak(1,-1),tension=peak(7,1);
  return {t:summary[0],x:positions[0],v:velocities[0]*3.6,positions,offsets,velocities,f,bc,bp,ar,motor,
    peak:compression,stepPeak:peak(4,-1),tension,stepTension:peak(10,1),
    absolute:compression.kn>=tension.kn?compression:tension,mtStrokeMM:summary[13],qStrokeMM:summary[14]}
 }
 return {read,reset(){api.reset();return read()},
  step(notch,reductionKPa,count=1){
   if(!Number.isInteger(notch)||Math.abs(notch)>10||!Number.isInteger(reductionKPa)||reductionKPa<0||reductionKPa>140||!Number.isInteger(count)||count<1||count>8400)throw RangeError('Invalid command or duration');
   const rc=api.step(notch,reductionKPa,count);
   if(rc===3)throw RangeError('Release to zero before a smaller reduction');
   if(rc)throw Error('Mechanical update failed. Reset before continuing. Code '+rc);
   return read()
  }}
};
