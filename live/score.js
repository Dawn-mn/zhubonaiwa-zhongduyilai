
/* Small, locally synthesized foley. No network, audio sample downloads or speech API. */
const RATE=24000;
function scoreTrack(){
  const sr=RATE,n=sr*10,out=new Float32Array(n),tau=Math.PI*2;
  let seed=2718;
  const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2147483648-1};
  function put(t,len,fn){
    const start=Math.round(t*sr);
    for(let i=0;i<Math.floor(len*sr)&&i+start<n;i++)out[i+start]+=fn(i/sr,i/(len*sr));
  }
  // An irregular breath through an open mouth, followed by a little throat catch.
  function breath(time,len,pitch,volume,voicing,shape){
    let phase=0,lp=0,bp=0,filtered=0,air=0;
    const resonators=[[610*shape,145,.65],[1090*shape,210,.4],[2070*shape,320,.23]].map(([f,w,gain])=>{
      const r=Math.exp(-Math.PI*w/sr);
      return {u:0,v:0,b:2*r*Math.cos(tau*f/sr),c:-r*r,k:(1-r)*gain};
    });
    put(time,len,(t,x)=>{
      const noise=rnd();
      lp+=.3*(noise-lp);bp+=.11*(lp-bp);
      const pulse=Math.pow(Math.sin(Math.PI*Math.pow(x,.76)),1.65);
      phase+=tau*(pitch*(1.10-.27*x+.045*Math.sin(tau*x))+.9*Math.sin(t*44))/sr;
      const voice=Math.tanh(1.5*Math.sin(phase)+.48*Math.sin(2*phase-.8)+.23*Math.sin(3*phase))*.68;
      const flow=(lp-bp)*(1.6+.5*Math.sin(phase)) + voice*voicing*Math.min(1,t*19);
      let sum=0;
      for(const a of resonators){
        const value=a.u*a.b+a.v*a.c+flow*a.k;
        a.v=a.u;a.u=value;sum+=value;
      }
      air+=.29*((noise-lp)-air);
      const sample=.72*sum+flow*.25+.045*air;
      filtered+=.4*(sample-filtered);
      return volume*pulse*filtered;
    });
  }
  function click(time,hz,vol,len){
    let low=0;
    put(time,len,(t,x)=>{
      low+=.2*(rnd()-low);
      return vol*Math.min(1,t*480)*Math.exp(-6*x)*(.8*Math.sin(tau*hz*t*(1-.31*x))+.4*low+.13*Math.sin(tau*hz*1.9*t));
    });
  }
  function rustle(time,len,vol){
    let a=0,b=0;
    put(time,len,(t,x)=>{a+=.16*(rnd()-a);b+=.05*(a-b);return vol*(a-b)*Math.sin(x*Math.PI)**2;});
  }
  function note(time,hz,vol){
    put(time,.44,(t,x)=>vol*(1-Math.exp(-280*t))*Math.exp(-t*13)*(Math.sin(tau*hz*t)+.11*Math.sin(2.01*tau*hz*t)));
  }
  click(.02,415,.11,.091);note(.07,523,.048);note(.143,784,.042);
  rustle(.81,.49,.055);click(1.39,237,.045,.17);
  breath(2.32,.38,206,.12,.01,1.38);
  [[2.70,.21,202,.27,.45,1.16],[2.89,.29,181,.36,.62,1.09],[3.16,.21,165,.30,.51,1.04],
   [3.36,.32,156,.26,.42,.98],[3.72,.16,168,.17,.35,1],[3.86,.25,148,.18,.14,.91],
   [4.28,.22,166,.18,.36,.97],[4.47,.28,183,.32,.52,1.08],[4.70,.21,160,.20,.26,1.01]].forEach(v=>breath(...v));
  rustle(3.56,.45,.077);click(4.99,370,.05,.09);
  rustle(5.41,.35,.11);click(5.52,285,.065,.11);
  click(5.98,131,.20,.19);click(6.02,165,.1,.22);
  rustle(7.32,.33,.059);rustle(8.19,.29,.085);click(8.66,126,.155,.20);
  let lp=0;
  for(let i=0;i<n;i++){
    const t=i/sr;lp+=.071*(rnd()-lp);
    const fan=(.012*Math.sin(99*t*tau)+.035*lp)*(.68+.23*Math.sin(t*1.45));
    out[i]=.63*Math.tanh((out[i]+fan)*1.45)*Math.min(1,(10-t)*6,t*70);
  }
  return out;
}
if(typeof module==='object')module.exports={scoreTrack,RATE};
