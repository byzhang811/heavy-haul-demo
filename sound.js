/* Synthesised rail noise, dynamic brake fans, wheel joints, valves and a horn. */
function makeRailSound(){
 let ctx,master,enabled=false,wind,fan,hum,noise,spray,roof,last=0;
 const level=(a,x,t=.05)=>a.setTargetAtTime(x,ctx.currentTime,t);
 function osc(pitch,volume,dest){
  let a=ctx.createOscillator(),b=ctx.createGain();a.frequency.value=pitch;b.gain.value=volume;a.connect(b);b.connect(dest);a.start();return [a,b]
 }
 function channel(freq,type){
  let src=ctx.createBufferSource(),fil=ctx.createBiquadFilter(),g=ctx.createGain();
  fil.type=type;fil.frequency.value=freq;fil.Q.value=.8;src.buffer=noise;src.loop=true;
  src.connect(fil);fil.connect(g);g.connect(master);g.gain.value=0;src.start();return {src,fil,g}
 }
 function init(){
  if(!ctx){
   let AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
   ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);master.gain.value=.36;
   noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
   let arr=noise.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
   spray=channel(4200,'highpass');roof=channel(680,'lowpass');wind=channel(310,'lowpass');fan=channel(700,'bandpass');hum=osc(96,0,master)
  }
  if(ctx.state==='suspended')ctx.resume()
 }
 function flash(freq,amp,dur){
  const a=channel(freq,'bandpass'),t=ctx.currentTime;
  a.g.gain.setValueAtTime(amp,t);a.g.gain.exponentialRampToValueAtTime(.0001,t+dur);a.src.stop(t+dur+.01)
 }
 function quiet(){if(ctx)for(let g of [wind.g,fan.g,hum[1],spray.g,roof.g])level(g.gain,0,.07)}
 function toggle(){init();if(!ctx)return;enabled=!enabled;if(!enabled)quiet();
  $('soundline').setAttribute('d',enabled?'M15 8Q20 12 15 16M18 5Q26 12 18 19':'m16 9 6 6m0-6-6 6');$('sound').classList.toggle('active',enabled);$('sound').title=enabled?'关闭环境声':'开启环境声'}
 let end=-1;
 function horn(){
  init();if(!ctx||ctx.currentTime<end)return;
  let t=ctx.currentTime;end=t+.92;
  for(let [hz,v] of [[294,.21],[369,.18],[586,.061],[735,.044],[882,.019]]){
   let [a,b]=osc(hz,0,master);a.frequency.setValueAtTime(hz*.987,t);a.frequency.linearRampToValueAtTime(hz,t+.1);b.gain.linearRampToValueAtTime(v,t+.045);b.gain.setTargetAtTime(0,t+.65,.09);a.stop(t+1.09)
  }
 }
 function update(q,rain=false,cab=false){
  if(!ctx||!enabled)return;
  let v=Math.max(0,q.v)/82,e=Math.abs(q.motor[0])/460;
  level(spray.g.gain,rain?(cab?.043:.083):0,.25);
  level(roof.g.gain,rain?(cab?.18:.12):0,.25);
  level(wind.g.gain,(cab?.243:.32)*v);level(wind.fil.frequency,120+v*367);
  level(fan.g.gain,(v*.14+.04*e));level(fan.fil.frequency,630+v*560);
  level(hum[0].frequency,46+95*v+28*e);level(hum[1].gain,.04*v+.035*e);
  let rhythm=Math.floor(q.x/25)*2+((q.x%25)>2.82?1:0);
  if(rhythm!==last){last=rhythm;flash(168,.39*v,.22);flash(1030,.16*v,.08)}
 }
 return {toggle,horn,update,quiet,hiss(){if(enabled)flash(1750,.29,1.8)},click(){if(enabled)flash(1650,.26,.059)}}
}
