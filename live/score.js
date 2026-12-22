/* Procedural voice, no microphone or voice samples. A pitched glottal pulse train through three formants. */
const RATE=24000;
function scoreTrack(){
 const sr=RATE,tau=2*Math.PI,a=new Float32Array(Math.floor(10.0*sr));
 let seed=3104;
 const noise=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1};
 const voice=(time,dur,freq,fall,amp,shade)=>{
    const resonant=[820*shade,1240*shade,2620*shade];
    const state=resonant.map((f,i)=>{
       let r=Math.exp(-Math.PI*[134,170,233][i]/sr);return [0,0,2*r*Math.cos(tau*f/sr),r*r,1-r];
    });
    let phase=0,w=0,lp=0;
    for(let i=0;i<sr*dur;i++){
       let t=i/sr,x=t/dur,j=Math.floor(sr*time)+i;
       let f=freq+fall*x+22*Math.sin(x*3.14)+3*Math.sin(t*54);
       phase=(phase+f/sr)%1;
       let wind=noise();lp+=.26*(wind-lp);
       let env=Math.min(1,t/.026)*Math.pow(1-x,.47)*Math.min(1,(dur-t)/.027);
       let air=1-Math.min(1,Math.max(0,(t-.009)/.04));
       let source=(Math.pow(1-phase,5)-.16)*(1-air)+lp*(air*.98+.19);
       let sum=0;
       for(let n=0;n<3;n++){
          const b=state[n];let v=b[2]*b[0]-b[3]*b[1]+source*b[4];
          b[1]=b[0];b[0]=v;sum+=v*[.95,.6,.4][n];
       }
       w+=.58*(sum-w);
       a[j]+=amp*env*Math.tanh(4.5*w);
    }
 };
 const note=(start,f,v=.13,dur=.35)=>{
   for(let i=0;i<sr*dur;i++){
     let t=i/sr;
     a[Math.floor(start*sr)+i]+=v*(1-Math.exp(-410*t))*Math.exp(-t*13)*(Math.sin(f*tau*t)+.24*Math.sin(2.01*f*tau*t)+.07*Math.sin(3.04*f*tau*t));
   }
 };
 const tap=(s,f,amp,d)=>{
    let m=0;
    for(let i=0;i<d*sr;i++){
       let t=i/sr;m+=.16*(noise()-m);
       a[Math.floor(s*sr)+i]+=amp*(.58*Math.sin(tau*t*f*(1-.40*t/d))+.65*m)*Math.exp(-5*t/d);
    }
 };
 note(.018,641,.13);note(.105,917,.12);
 for(const t of [1.82,3.43,6.58,7.45,9.66]){note(t,830,.18);note(t+.075,1070,.15);}
 // The belly moves at roughly 4.7Hz, with an inhalation on the turn.
 [[2.76,.23,208,24,.27,1.04],[2.97,.21,252,-29,.31,1.1],[3.18,.2,243,-22,.33,1.12],[3.39,.22,227,-42,.26,1.06],[3.61,.20,206,-29,.24,1],[3.82,.22,182,-38,.26,.96],[4.04,.20,163,-21,.25,.91],[4.31,.20,182,36,.24,.99],[4.53,.21,227,-13,.29,1.1],[4.74,.23,183,-59,.24,1]].forEach(x=>voice(...x));
 tap(5.52,170,.19,.13);tap(5.97,105,.41,.26);tap(6.03,119,.22,.21);
 tap(7.69,370,.08,.16);tap(8.30,161,.16,.14);tap(8.66,102,.36,.23);
 let fade=0;
 for(let i=0;i<a.length;i++){
    const t=i/sr;
    fade+=.07*(noise()-fade);a[i]+=.006*Math.sin(99*t*tau)+.055*fade;
    a[i]*=Math.min(1,(10-t)*6,t*60);
 }
 return a;
}
if(typeof module==='object')module.exports={scoreTrack,RATE};
