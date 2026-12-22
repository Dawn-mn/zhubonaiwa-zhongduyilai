(async function() {
 'use strict';
 const $=id=>document.getElementById(id);
 const clamp=x=>Math.max(0,Math.min(1,x)), smooth=v=>.5-.5*Math.cos(Math.PI*clamp(v));
 const el=(tag,cn,txt)=>{const a=document.createElement(tag);a.className=cn||'';if(txt!==undefined)a.textContent=txt;return a;};
 const canvas=(w,h)=>{const c=el('canvas');c.width=w;c.height=h;return c};
 const img=src=>new Promise((res,rej)=>{let a=new Image();a.onload=()=>res(a);a.onerror=()=>rej(new Error('无法读取本机图像'));a.src=src});
 const [room,photo,face,...atlases]=await Promise.all([img('art/room.webp'),img('../assets/frog-main.jpg'),img('../assets/frog-face.png'),...sheets.map(img)]);
 const cut=new Path2D(CUT_LINE);
 const cv=$('stage'),g=cv.getContext('2d',{alpha:false}),bars=[...document.querySelectorAll('.vu i')];
 const labels={nai:'奶蛙',fish:'大肥鱼',qian:'千问大小姐',gpt:'GPT',dou:'豆包',sys:'系统',you:'房管（我）'};
 const colors={nai:'#935803',dou:'#a53664',qian:'#7549af',fish:'#166799',gpt:'#128164',sys:'#164e8f',you:'#9b4a1c'};
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const atlas=(ctx,f)=>{
   if(f===-1){ctx.save();ctx.clip(cut);ctx.drawImage(photo,0,0);ctx.restore();return}
   const [id,x,y,left]=poses[f];
   ctx.drawImage(atlases[id],x,y,400,560,left,192,640,896);
 };
 function square(ctx,f,side,white=true){
   ctx.save();
   if(white){ctx.fillStyle='#fff';ctx.fillRect(0,0,side,side)}
   const at=f===-1?[160,278,554,1068]:limits[f];
   let [l,t,r,b]=at;t+=f===-1?0:192;b+=f===-1?0:192;
   const z=side*.96/Math.max(r-l,b-t);
   ctx.translate(side/2,side/2);ctx.scale(z,z);ctx.translate(-(l+r)/2,-(t+b)/2);
   atlas(ctx,f);ctx.restore()
 }
 function sprite(f){
   let c=canvas(178,178);c.className='proof';square(c.getContext('2d'),f,c.width);
   c.setAttribute('aria-label',clipName(f)+'表情');c.setAttribute('role','img');return c;
 }
 function ellipse(ctx,x,y,w,h,power) {
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const a=ctx.createRadialGradient(0,0,0,0,0,1);
    a.addColorStop(0,'rgba(42,24,21,'+power+')');a.addColorStop(1,'rgba(42,24,21,0)');
    ctx.fillStyle=a;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 function camera(ctx,f,t,focus=0,flash=0,archival=false){
   const w=ctx.canvas.width,h=ctx.canvas.height;
   ctx.save();ctx.setTransform(w/1448,0,0,h/1086,0,0);
   const k=1+focus*1.05;
   ctx.translate(-k*680+680,-k*345+345+74*focus);ctx.scale(k,k);
   ctx.drawImage(room,0,0,1448,1086);
   const swirl=reduce?0:Math.sin(.94*t+.25)*.58;
   drawFan(ctx,reduce?.01:t,-.23+swirl);
   // The frame's projected ground position is continuous through takeoff and landing.
   const a=Math.max(0,f)/20;
   const w1=clamp((a-5.57)/.40),w2=clamp((a-8.29)/.36);
   const x=47*w1*(1-w2);
   const jump=4*(w1*(1-w1)+w2*(1-w2));
   const faceForward=smooth(w1)*(1-smooth(w2));
   ctx.translate(674,970);ctx.scale(.988,.988);
   ellipse(ctx,x+16,-12,270+jump*30,45+jump*10,.33-.1*jump);
   ellipse(ctx,x+58+82*faceForward,-10-23*faceForward,96+jump*37,26,.55*(1-.91*jump));
   ellipse(ctx,x-85-56*faceForward,-51+13*faceForward,105+jump*34,22,.54*(1-.9*jump));
   ctx.translate(-356,-1066);
   atlas(ctx,f);
   ctx.restore();
   ctx.save();
   const wash=ctx.createLinearGradient(0,0,0,h);
   wash.addColorStop(0,'#465d9026');wash.addColorStop(.54,'#7f74b00c');wash.addColorStop(1,'#37224826');
   ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
   if(!archival&&!reduce){
     ctx.fillStyle='#eef2ff0d';ctx.fillRect(0,(t*96)%(h+90)-90,w,80);
     if(flash){ctx.fillStyle='rgba(245,244,254,'+(.31*flash)+')';ctx.fillRect(0,0,w,h)}
   }
   ctx.restore();
 }
 const clipName=f=>f<0?'站着不动':f<19?'偷看公屏':f<49?'托腮思考':f<58?'憋不住了':f<74?'仰天大笑':f<88?'笑到弯腰':f<104?'捧腹大笑':f<112?'蹲下蓄力':f<120?'跳到一半':f<135?'一拳一掌':f<149?'突然收笑':f<163?'两手一摊':f<174?'跳回原位':f<207?'假装没动':'盯着房管';
 const caption=f=>f<0?'我都没动，你怎么还有。':f<22?'我眼珠动一下你也截？':f<53?'我还没想好做什么呢。':f<108?'你笑归笑，别存啊。':f<120?'我脚都没沾地你就有了？':f<148?'这张谁教你截的。':f<164?'我投降也不行吗。':'我都快站好了。';
 const messages=$('messages'),actionBox=$('actions'),stageIcon=$('requestPic');
 const A=$('album'),player=$('player'),note=$('hint'),post=$('postcard');
 let chatKey='',panelKey='',lastDialog='';
 function msg(who,txt='',f=null,tag=''){
   const row=el('div','msg'),pic=el('i','pic '+who),wrap=el('div','txt');
   const n=el('b','',labels[who]);n.style.setProperty('--tone',colors[who]);wrap.append(n);
   if(txt)wrap.append(el('span','',txt));row.append(pic,wrap);
   if(f!==null){row.append(sprite(f));row.dataset.frame=String(f)}
   if(tag)row.append(el('span','tag',tag));
   return row;
 }
 function chat(key,lines){
    if(chatKey===key)return;
    chatKey=key;messages.replaceChildren(...lines.slice(-3).map(x=>msg(...x)));
 }
 function panel(key,tag,who,speech,actions,proof=null){
    if(panelKey===key)return;
    panelKey=key;$('dialogTag').textContent=tag;$('speaker').textContent=labels[who];
    $('speech').textContent=speech;
    stageIcon.className='pic '+(proof===null?who:'custom');
    stageIcon.replaceChildren();if(proof!==null)stageIcon.append(sprite(proof));
    if(actions.length===actionBox.children.length&&actions.every(([id],i)=>actionBox.children[i].id==='do-'+id)){
       actions.forEach(([id,text],i)=>actionBox.children[i].textContent=text);return;
    }
    actionBox.replaceChildren(...actions.map(([id,text],i)=>{
       const b=el('button',i?'':'primary',text);b.id='do-'+id;b.onclick=()=>act(id);return b;
    }));
 }
 const opening=[['fish','房管，你踢的那张图想上麦。'],['nai','那是我。'],['gpt','请做一个表情包里没有的动作。']];
 const found=[['qian','有。',33,'01'],['fish','我也有',63,'02'],['gpt','已找到同款',127,'03']];
 const timing=[1.82,3.43,6.58];
 const timeLabel=t=>String(Math.floor(Math.round(t*20)/20)).padStart(2,'0')+'.'+String((Math.round(t*20)%20)*5).padStart(2,'0')+' 秒';
 let mode='idle',off=false,start=0,base=performance.now()/1000,latest=0,lastT=0,pick=0,pickTime=0,shown=0,pausedAt=0;
 let reveal=0;
 const total=9.8, fps=20;
 const current=()=>performance.now()/1000;
 const mute=()=>!enabled||off||A.open;
 let ac,enabled=true,source=null,score=null,chan=null;
 function unlock(){
   if(!enabled||off)return;
   try{
     if(!ac&&window.AudioContext){
       ac=new AudioContext();chan=ac.createGain();chan.gain.value=1;chan.connect(ac.destination);
       const pcm=scoreTrack();
       score=ac.createBuffer(1,pcm.length,RATE);score.getChannelData(0).set(pcm);
     }
     if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});
   }catch(e){ enabled=false; $('audio').setAttribute('aria-pressed','false'); }
 }
 function stopAudio(){if(source){try{source.stop()}catch{}source.disconnect();source=null;}}
 function playAudio(offset,limit){
   stopAudio();if(!ac||!score||mute())return;
   source=ac.createBufferSource();source.buffer=score;source.connect(chan);source.start(0,offset,limit);
 }
 function tone(seq){
   if(!ac||mute())return;
   seq.forEach((hz,i)=>{
     let a=ac.createOscillator(),env=ac.createGain(),t=ac.currentTime+i*.092;
     a.type='sine';a.frequency.value=hz;env.gain.setValueAtTime(.0001,t);
     env.gain.exponentialRampToValueAtTime(.08,t+.006);env.gain.exponentialRampToValueAtTime(.0001,t+.34);
     a.connect(env);env.connect(chan);a.start(t);a.stop(t+.35);
   });
 }
 $('audio').onclick=()=>{
   enabled=!enabled;unlock();$('audio').setAttribute('aria-pressed',enabled?'true':'false');
   if(chan)chan.gain.value=enabled?1:0;
   if(enabled&&mode==='live')playAudio(lastT,total-lastT);else stopAudio();
   if(enabled)tone([440,660]);
 };
 function begin(){unlock();mode='live';start=current();lastT=0;chatKey=panelKey='';playAudio(0,total);paint(0);}
 function reset(){
   stopAudio();off=false;mode='idle';start=current();base=start;pick=pickTime=shown=0;
   chatKey=panelKey='';paint(0)
 }
 $('restart').onclick=()=>{const manual=off;reset();if(manual)requestAnimationFrame(loop)};
 $('library').onclick=()=>library();
 function act(id){
   if(id==='start'||id==='again')return begin();
   if(id==='library')return library();
   if(id==='save')return card();
   if(!['live','held'].includes(mode))return;
   if(id==='send'||id==='pass'){
     pick=shown;pickTime=shown<0?total:shown/fps;mode=id==='send'?'sent':'pass';start=current();
     stopAudio();unlock();tone(id==='send'?[1280,760]:[650,870,1090]);paint(0);
   }
 }
 function paint(t){
   lastT=t;let f=0,focus=0,flash=0,subtitle='',signal='',system='',status='申请上麦',pct=0;
   const hold=mode==='held',live=mode==='live';
   const ot=off?reveal:current()-base;
   if(mode==='idle'){
     f=-1;chat('in',opening);
     system='奶蛙得证明自己不是表情包。';signal='你是房管';
     panel('idle','恢复主播身份 · 真人验证','sys','你是房管。帮他上麦，还是截成表情？',[['start','让他动一下'],['library','动作回放']]);
   }else if(hold||live){
     let seconds=hold?total:Math.min(total,t);
     f=seconds>=9.7?-1:Math.round(seconds*fps);
     const n=timing.filter(v=>seconds>=v).length;
     let all=opening.concat(found.slice(0,n));
     if(seconds>=7.45)all.push(['dou','宝宝，你站着别动试试。']);
     if(seconds>=9.7)all.push(['nai','这回总没有了吧。']);
     chat('l'+n+(seconds>=7.45?'d':'')+(seconds>=9.7?'h':''),all);
     pct=100*seconds/total;
     status='正在验证';signal=timeLabel(seconds);
     system=seconds>=9.7?'轮到房管了。你见过这张吗？':n?'公屏已找到 '+n+' 张同款表情。':'奶蛙正在证明自己是活的。';
     if(seconds>=9.7){
       panel('hold','房管确认','nai','这回总没有了吧。',[['send','截成表情'],['pass','放他上麦']]);
     }else{
       panel('live','真人验证','sys','截图发公屏就能拦住他。',[['send','截成表情'],['pass','放他上麦']]);
     }
   }else if(mode==='sent'){
     const foundN=timing.filter(v=>pickTime>=v).length;
     let hist=opening.concat(found.slice(0,foundN));
     if(pickTime>=7.45)hist.push(['dou','宝宝，你站着别动试试。']);
     if(pickTime>=9.7)hist.push(['nai','这回总没有了吧。']);
     hist.push(['you','',pick,'刚刚']);
     if(t>=1.12)hist.push(['dou','房管，你现截的吧。']);
     if(t>=2.04)hist.push(['nai',caption(pick)]);
     chat('e'+pick+(t>=1.12?'d':'')+(t>=2.04?'e':''),hist);
     flash=1-clamp(t/.23);status='验证失败';
     f=t<.7?pick:Math.min(253,207+Math.floor((t-.7)*fps));
     focus=reduce?0:smooth((t-.87)/1.37)*.86;
     system='验证失败。房管也有这张表情。';signal=timeLabel(pickTime);
     panel('sent'+pick,'本次被截获的表情','you','《'+clipName(pick)+'》',[['save','保存现场'],['again','再截一次']],pick);
   }else{
     const cleared=[['you','上麦申请已通过。'],['nai','谢谢房管。'],['fish','谢谢房管',63]];
     chat('pass'+(t>=1.6?'b':''),t>=1.6?cleared:cleared.slice(0,2));
     f=t<.24?pick:t<2.72?Math.min(103,Math.floor(53+(t-.24)*20)):240;
     status='正在直播';system=t>=1.6?'大肥鱼将「谢谢房管」添加到了表情。':'奶蛙已重新上麦。';signal='已通过';
     panel('pass','已恢复主播身份','nai','这段谢谢能不能别存？',[['save','保存现场'],['again','再验一次']]);
   }
   shown=f;$('library').hidden=mode==='idle';
   $('signal').textContent=signal;$('systemText').textContent=system;$('online').textContent=status;
   $('command').style.setProperty('--pct',pct+'%');
   cv.setAttribute('aria-label','奶蛙 · '+clipName(f));$('subtitle').textContent=subtitle;
   const sec=Math.floor(ot);
   $('clock').textContent='18:'+String(48+Math.floor(sec/60)%12)+':'+String(sec%60).padStart(2,'0');
   camera(g,f,ot,focus,flash);
   bars.forEach((n,i)=>n.style.height=(reduce?50:(live&&t>2.58&&t<4.98?30+Math.abs(68*Math.cos(t*14.75+i*.2)):16+Math.abs(45*Math.cos(t*6+i*2.24))))+'%');
   document.querySelector('.rec').style.opacity=(ot%1.6<1.1||reduce)?'1':'.35';
 }

 const clips=[['侧眼',0,22],['托腮',13,52],['捧腹大笑',49,104],['跳转亮掌',102,147],['举手投降',139,193],['看着你',207,272]];
 let clip=0,nowFrame=0,playing=true,loopTime=0,stopT=0;
 const mini=$('mini'),m=mini.getContext('2d',{alpha:false});
 function showAlbum(kind){
   pausedAt=current();stopAudio();lastDialog=kind;
   $('folderTitle').textContent=kind==='motion'?'奶蛙的表情文件夹':'另存为 · 验证现场';
   $('pause').hidden=kind!=='motion';$('save').textContent=kind==='motion'?'保存表情':'保存图片';
   player.hidden=kind!=='motion';post.hidden=kind==='motion';
   if(!A.open)A.showModal();
 }
 function animateMini(t){
   let [name,b,e]=clips[clip];
   if(playing)nowFrame=b+Math.min(e-b,Math.floor((t-loopTime)*fps)%(e-b+11));
   m.fillStyle='#fff';m.fillRect(0,0,mini.width,mini.height);
   m.save();m.scale(.75,.75);m.translate(0,-192);atlas(m,nowFrame);m.restore();
   note.textContent='第 '+String(nowFrame).padStart(3,'0')+' 帧　·　'+(playing?'点暂停可以留住当前表情':'已暂停，保存为白底 PNG');
 }
 function choose(i){
    clip=i;loopTime=current();playing=true;$('pause').textContent='暂停';nowFrame=clips[clip][1];
    [...$('clips').children].forEach((a,k)=>a.setAttribute('aria-pressed',k===i?'true':'false'));
    animateMini(loopTime);
 }
 function library(){
    showAlbum('motion');
    $('clips').replaceChildren(...clips.map(([name],i)=>{const b=el('button','',name);b.onclick=()=>choose(i);return b}));
    choose(0);
 }
 function togglePlay(){
    if(playing){playing=false;stopT=current();$('pause').textContent='继续'}
    else{playing=true;loopTime+=current()-stopT;$('pause').textContent='暂停'}
    animateMini(current());
 }
 $('pause').onclick=togglePlay;
 $('exit').onclick=$('return').onclick=()=>A.close();
 A.addEventListener('close',()=>{
   let delta=current()-pausedAt;
   start+=delta;base+=delta;
   if(mode==='live')playAudio(lastT,Math.max(.1,total-lastT));
 });
 // The exported PNG is generated only on this device from the frame the user actually saw.
 function postcard(f,approved){
   const c=canvas(960,1280),a=c.getContext('2d',{alpha:false});
   function bar(x,y,w,h,colors){
     let d=a.createLinearGradient(x,y,x,y+h);
     colors.forEach((s,i)=>d.addColorStop(i/(colors.length-1),s));
     a.fillStyle=d;a.fillRect(x,y,w,h);
   }
   function write(txt,x,y,size,color='#153458',weight=500){
     a.fillStyle=color;a.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",Arial,sans-serif';a.textBaseline='middle';a.fillText(txt,x,y);
   }
   function box(x,y,w,h,bg,stroke){
     a.fillStyle=bg;a.fillRect(x,y,w,h);
     if(stroke){a.lineWidth=2;a.strokeStyle=stroke;a.strokeRect(x,y,w,h)}
   }
   bar(0,0,960,1280,['#326db1','#a8c8ea','#91bee2']);
   box(11,10,938,1260,'#d9ebfb','#153965');
   bar(13,12,934,87,['#93bde9','#4881c6','#2863a9','#3d80ce']);
   a.drawImage(face,34,30,50,50);write('直播奶蛙重度依赖',102,57,34,'#fff',700);write('请证明你不是表情包',617,56,31,'#f0f7ff',600);
   const shot=canvas(1392,1044);
   const late=f<0;
   camera(shot.getContext('2d'),late?244:f,pickTime,late?.85:.026,0,true);
   a.drawImage(shot,27,110,906,680);
   for(let y=111;y<790;y+=5)box(27,y,906,1,'#17223616');
   a.save();a.shadowBlur=7;a.shadowColor='#101934';
   a.fillStyle='#ff4439';a.beginPath();a.arc(69,155,11,0,2*Math.PI);a.fill();
   write('REC',94,157,29,'#fff',700);
   write('18:48:'+String(Math.floor(pickTime)).padStart(2,'0'),749,157,32,'#fff',600);
   a.restore();
   box(27,790,906,50,'#fff7ce','#bfa15e');
   write(approved?'上麦申请已通过。':'验证失败。房管也有这张表情。',50,815,28,'#794510',700);
   box(27,848,906,303,'#fff','#8fa9c0');
   box(48,870,222,222,'#fff','#b9c8d6');
   if(late){
      a.save();a.translate(53,875);square(a,f,212);a.restore();
   }else{
      const zoom=canvas(928,696);camera(zoom.getContext('2d'),244,pickTime+1.72,.95,0,true);
      a.drawImage(zoom,224,58,410,410,51,873,216,216);
   }
   write(late?'房管的存图':'两秒后',late?95:114,1120,25,'#567190',500);
   function line(who,text,y,shade){
     write(who,297,y,28,shade,700);
     write(text,297,y+43,text.length>13?36:39,'#162e4d',700);
   }
   if(approved){
     line('房管（我）','通过。',876,'#9c510d');
     line('大肥鱼','这张谢谢房管我存了。',974,'#2167a2');
     line('奶蛙','这段谢谢能不能别存？',1072,'#8d5000');
   }else{
     line('房管（我）','我也有这张。',876,'#92510b');
     line('豆包','房管，你现截的吧。',974,'#a8325f');
     line('奶蛙',caption(f),1072,'#975200');
   }
   bar(27,1162,906,85,['#eff8ff','#d2e3f6','#bcd4f0']);
   write('《'+(approved?'谢谢房管':clipName(f))+'》',49,1205,36,'#194276',700);
   write('第 '+String(approved?63:Math.round(pickTime*fps)).padStart(3,'0')+' 帧',717,1204,31,'#375881',500);
   return c;
 }
 function card(){
    showAlbum('card');
    const f=mode==='pass'?63:pick;
    $('cardPhoto').src=postcard(f,mode==='pass').toDataURL('image/png');
    note.textContent='图片只保存在本机。手机也可以长按图片。';
 }
 function download(href,file){
    const a=el('a');a.download=file;a.href=href;document.body.append(a);a.click();a.remove();
 }
 $('save').onclick=()=>{
   if(lastDialog==='card')return download($('cardPhoto').src,'奶蛙-'+(mode==='pass'?'谢谢房管':clipName(pick))+'-现场.png');
   if(playing)togglePlay();
   const c=canvas(800,800);square(c.getContext('2d'),nowFrame,800);
   download(c.toDataURL('image/png'),'奶蛙-'+clipName(nowFrame)+'-'+nowFrame+'.png');
 };
 function loop(){
   if(off)return;
   let now=current();
   if(!document.hidden&&now-latest>=1/50){
      latest=now;
      if(A.open){
         if(lastDialog==='motion')animateMini(now);
      }else{
         let t=now-start;
         if(mode==='live'&&t>=total)mode='held';
         paint(mode==='held'?total:t);
      }
   }
   requestAnimationFrame(loop);
 }
 let hiddenAt=0;
 document.addEventListener('visibilitychange',()=>{
    if(off||A.open)return;
    if(document.hidden){hiddenAt=current();stopAudio()}
    else if(hiddenAt){
      const gap=current()-hiddenAt;start+=gap;base+=gap;hiddenAt=0;
      if(mode==='live'&&!mute())playAudio(lastT,Math.max(.03,total-lastT));
    }
 });
 window.trialRead=()=>({mode,f:shown,pick,player:nowFrame,time:lastT,open:A.open});
 window.showTake=(time,hit=12.85,beginAt=2.30,route='sent')=>{
    off=true;stopAudio();reveal=time;
    const at=hit-beginAt;
    if(time<beginAt){mode='idle';paint(time);return}
    if(time<hit){mode=time-beginAt>=total?'held':'live';paint(Math.min(total,time-beginAt));return}
    mode=route;pick=at>=9.7?-1:Math.round(at*fps);pickTime=Math.min(total,at);
    paint(time-hit);
 };
 window.readyForScreening=true;
 reset();loop()
})().catch(e=>{
 document.getElementById('systemText').textContent='动作加载不完整，请刷新重试。';
 console.error(e)
});
