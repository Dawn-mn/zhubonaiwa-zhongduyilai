(async function() {
 'use strict';
 const $=id=>document.getElementById(id);
 // Analytics cannot block the game, including while its optional script is loading.
 const count=event=>window.frogEvents?.push(event);
 const clamp=x=>Math.max(0,Math.min(1,x)), smooth=v=>.5-.5*Math.cos(Math.PI*clamp(v));
 const el=(tag,cn,txt)=>{const a=document.createElement(tag);a.className=cn||'';if(txt!==undefined)a.textContent=txt;return a;};
 const canvas=(w,h)=>{const c=el('canvas');c.width=w;c.height=h;return c};
 const img=src=>new Promise((res,rej)=>{let a=new Image();a.onload=()=>res(a);a.onerror=()=>rej(new Error('无法读取本机图像'));a.src=src});
 const cut=new Path2D(CUT_LINE);
 let loaded=0;
 const [room,photo,face]=await Promise.all([img('art/room.webp'),img('../assets/frog-main.jpg'),img('../assets/frog-face.png')]);
 const atlases=[];
 const downloadAtlas=async (src,i)=>{
   try{atlases[i]=await img(src)}catch{atlases[i]=await img(src)}
   $('systemText').textContent='载入动作 '+(++loaded)+' / '+sheets.length+' · 你是直播间房管';
 };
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
   let c=canvas(178,178);c.className='proof';square(c.getContext('2d'),f,c.width,false);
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
 const clipName=f=>f>=207?'盯着房管':jury.name(f);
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
 const timeLabel=t=>String(Math.floor(Math.round(t*20)/20)).padStart(2,'0')+'.'+String((Math.round(t*20)%20)*5).padStart(2,'0')+' 秒';
 let mode='idle',start=0,base=performance.now()/1000,latest=0,lastT=0,pick=0,pickTime=0,shown=0,pausedAt=0;

 const total=9.8, fps=20;
 const current=()=>performance.now()/1000;
 const mute=()=>!enabled||A.open;
 let ac,enabled=true,source=null,score=null,chan=null;
 function unlock(){
   if(!enabled)return;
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

 const shelf=$('shelf'),seek=$('seek'),toast=$('toast'),timeline=$('timeline');
 let entries=jury.initial(),round=1,verdict=null,ready=false,judgeStep=-1,uiKey='',shutterAt=0;
 function renderShelf(){
   shelf.replaceChildren(...entries.map(({who,frame})=>{
      const tile=el('div','tile'),head=el('span','judge-name');
      head.append(el('i','pic '+who),el('b','',who==='qian'?'千问':labels[who]));
      const mark=el('strong','match',jury.name(frame));
      tile.append(head,sprite(frame),mark);
      tile.title=labels[who]+'存过《'+jury.name(frame)+'》';
      return tile;
   }));
 }
 const opening=[['nai','房管！他们说我是张图，不让我上麦。'],['dou','宝宝，换个大家没存过的姿势。'],['fish','我相册里可有两万张。']];
 function stage(kind){
    if(uiKey===kind)return;
    uiKey=kind;const run=kind==='play',judge=kind==='judge';
    shelf.hidden=!(run||judge);
    timeline.hidden=!run;$('request').hidden=run;
    $('chatTitle').textContent=run?'观众已存':judge?'观众审核':'公　屏';
    $('roundInfo').textContent=run?'避开这 4 种动作':judge?'正在翻相册':'第 '+round+' 轮 · 你是房管';
    $('library').hidden=judge;
    document.querySelector('.chatPanel').classList.toggle('playing',run||judge);
    document.querySelector('.chatPanel').classList.toggle('reviewing',judge);
    toast.hidden=!run;
 }
 function nextRound(){
   if(verdict?.ok){
     entries=jury.next(entries,pick,round-1);round++;renderShelf();
   }
   delete toast.dataset.phase;verdict=null;pickTime=0;pick=0;judgeStep=-1;uiKey='';panelKey='';chatKey='';
 }
 function begin(){
   if(!ready)return;
   count('start');
   nextRound();
   unlock();mode=reduce?'paused':'live';start=current();lastT=0;
   if(!reduce)playAudio(0,total);
   paint(0);
 }
 function reset(){
    stopAudio();round=1;entries=jury.initial();verdict=null;mode='idle';
    renderShelf();nextRound();start=current();base=start;shown=-1;paint(0);
 }
 // Pin the frame at finger-down. The actual submission still requires a click.
 actionBox.addEventListener('pointerdown',e=>{
   if(e.target.id==='do-send'&&mode==='live'&&e.isPrimary&&e.button===0)freeze(shown<0?194:shown);
 });
 function freeze(frame){
   if(!['live','paused','held'].includes(mode))return;
   stopAudio();mode='paused';lastT=frame/fps;
   paint(lastT);
 }
 function resume(){
   if(mode==='held'||lastT>=9.7)lastT=0;
   unlock();start=current()-lastT;mode='live';playAudio(lastT,total-lastT);paint(lastT);
 }
 seek.addEventListener('input',()=>freeze(+seek.value));
 seek.addEventListener('pointerdown',()=>freeze(+seek.value));
 $('restart').onclick=()=>{if(ready)reset()};
 $('library').onclick=()=>library();
 function act(id){
   if(id==='start'||id==='again')return begin();
   if(id==='library')return library();
   if(id==='save')return card();
   if(!['live','paused','held'].includes(mode))return;
   if(id==='pause')return mode==='live'?freeze(shown<0?194:shown):resume();
   if(id==='send'){
     // Latch the visible frame, never a later clock sample.
     pick=shown;pickTime=pick<0?9.7:pick/fps;shutterAt=current()-base;
     verdict=jury.evaluate(pick,entries);mode='judge';start=current();judgeStep=-1;
     stopAudio();unlock();tone([645,415]);paint(0);
   }
 }
 function showFrame(f,t){
    let dup=entries.findIndex(e=>jury.id(e.frame)===jury.id(f));
    const n=jury.name(f);
    seek.value=String(f<0?194:f);
    if(seek.getAttribute('aria-valuetext')===n&&toast.dataset.phase===mode&&toast.dataset.round===String(round)&&toast.dataset.first===String(t<.62))
       return $('systemText').textContent;
    toast.dataset.phase=mode;toast.dataset.round=String(round);toast.dataset.first=String(t<.62);seek.setAttribute('aria-valuetext',n);
    toast.textContent=n;toast.className=dup<0?'free':'known';
    const shoot=$('do-send');
    shoot.classList.toggle('fresh',dup<0);
    shoot.textContent='抓拍「'+n+'」送审';
    $('position').textContent='当前动作 · '+n;
    [...shelf.children].forEach((e,j)=>{
      e.className='tile'+(j===dup?' same':'');
      e.lastElementChild.textContent=jury.name(entries[j].frame);
    });
    const line=dup!==-1?['nai',round===1&&t<.62?'我先站好。你看他们有吗？':f<0?'站着都不行？拖回去再挑挑。':n+'他们都有？我换一个。']:['nai','房管，趁现在！'];
    chat('line'+line[1],[line]);
    return dup<0?'四人都没存过，快抓拍送审！':labels[entries[dup].who]+'有同款，换个动作。';
 }
 function playback(t){
    const active=mode==='live',f=t>=9.7?-1:Math.min(193,Math.round(t*fps));
    stage('play');
    panel(mode,'抓拍一个新动作，帮奶蛙上麦','sys','',[['send','抓拍送审'],['pause',active?'暂停挑帧':mode==='held'||f<0?'从头播放':'继续播放']]);
    if(!active&&$('do-pause').textContent!==(f<0?'从头播放':'继续播放'))$('do-pause').textContent=f<0?'从头播放':'继续播放';
    $('signal').textContent=timeLabel(t);$('online').textContent=active?'正在表演':'挑选动作';
    $('systemText').textContent=showFrame(f,t);
    $('seekHelp').textContent=active?'错过可暂停回拖':'左右拖动选动作';
    $('command').style.setProperty('--pct','0%');
    return f;
 }
 function judging(t){
    stage('judge');
    const step=Math.min(4,Math.floor(t/.245));
    if(step!==judgeStep){
      judgeStep=step;
      if(step)tone([520+step*52]);
      [...shelf.children].forEach((tile,j)=>{
        const m=entries[j],same=m===verdict.match,done=step>j;
        tile.className='tile'+(done?(same?' same':' checked'):'');
        tile.lastElementChild.textContent=done?(same?'有同款':'没存过'):'查找中';
      });
      chat('check'+pick,[['you','这张《'+verdict.action+'》谁有？']]);
      $('systemText').textContent='任意一人有同款就要重拍。';
      $('online').textContent='等待审核';
      panel('checking','四位观众正在查重','sys','“'+verdict.action+'”有人存过吗？',[],pick);
      $('signal').textContent=step+' / 4';
    }
    $('command').style.setProperty('--pct',Math.min(100,t/1.38*100)+'%');
 }
 function outcome(t){
    const {action,ok,speaker,evidence,frog,match}=verdict;
    stage('end');
    let f=pick;
    if(t>.06&&ok)f=t<2.4?Math.min(101,Math.floor(53+(t-.06)*20)):241;
    else if(!ok&&t>.5)f=Math.min(253,207+Math.floor((t-.5)*fps));
    if(reduce)f=pick;
    const hist=[['you','我截到了《'+action+'》。',pick]];
    hist.push([speaker,evidence,ok?pick:match.frame]);
    if(t>=1.08)hist.push(['nai',frog]);else hist.push(['sys',ok?'无人有同款，上麦成功。':'发现同款，申请被驳回。']);
    chat('verdict'+round+pick+(t>=1.08?'frog':''),hist);
    $('online').textContent=ok?'正在直播':'未能上麦';
    $('systemText').textContent=ok?'上麦成功！大肥鱼存下了这张新图。':'审核驳回。'+labels[speaker]+'有同款《'+action+'》。';
    $('command').style.setProperty('--pct','0%');
    panel('final'+pick,ok?'通过 · 下一轮会查这张图':'驳回 · 换个动作再来','nai',
      ok?'我刚证明完，你就存了？':'下次挑他们没有的动作！',
      ok?[['save','保存现场'],['again','下一轮']]:[['again','重新抓拍'],['save','保存现场']]);
    $('signal').textContent=ok?'0 人有同款':'1 人有同款';
    return f;
 }
 function paint(t){
    lastT=t;
    const now=current()-base;
    let f=-1,focus=0,flash=0;
    if(mode==='idle'){
      stage('idle');chat('in',opening);
      $('systemText').textContent='观众有同款就驳回，没人有就能上麦。';
      $('signal').textContent='你是房管';
      $('online').textContent='申请上麦';
      panel('idle','请证明你不是表情包','nai','抓拍一个观众没存过的动作，帮我上麦！',[['start','开始抓拍']]);
      $('command').style.setProperty('--pct','0%');
    }else if(mode==='judge'){
       if(t>=1.38){
         mode=verdict.ok?'pass':'sent';start=current();t=0;
         count(verdict.ok?'pass':'fail');
         tone(verdict.ok?[494,622,740]:[392,311]);f=outcome(t);
         if(verdict.ok&&!reduce)playAudio(2.65,2.25);
       }else{judging(t);f=pick;flash=1-clamp(t/.23);}
    }else if(mode==='sent'||mode==='pass'){
       f=outcome(t);
       focus=reduce?0:smooth((t-(verdict.ok?2.32:.6))/1.14)*(verdict.ok?.42:.86);
    }else f=playback(t);
    shown=f;
    cv.setAttribute('aria-label','奶蛙 · '+jury.name(f));
    const sec=Math.floor(now);
    $('clock').textContent='18:'+String(48+Math.floor(sec/60)%12)+':'+String(sec%60).padStart(2,'0');
    camera(g,f,mode==='judge'?shutterAt:now,focus,flash);
    bars.forEach((n,i)=>n.style.height=(reduce?50:(mode==='live'&&t>2.58&&t<4.98?30+Math.abs(68*Math.cos(t*14.75+i*.2)):16+Math.abs(45*Math.cos(t*6+i*2.24))))+'%');
    document.querySelector('.rec').style.opacity=(now%1.6<1.1||reduce)?'1':'.35';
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
   if(mode==='live')playAudio(lastT,Math.max(.03,total-lastT));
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
   camera(shot.getContext('2d'),f,shutterAt,0,0,true);
   a.drawImage(shot,27,110,906,680);
   for(let y=111;y<790;y+=5)box(27,y,906,1,'#17223616');
   a.save();a.shadowBlur=7;a.shadowColor='#101934';
   a.fillStyle='#ff4439';a.beginPath();a.arc(69,155,11,0,2*Math.PI);a.fill();
   write('REC',94,157,29,'#fff',700);
   write('18:48:'+String(Math.floor(pickTime)).padStart(2,'0'),749,157,32,'#fff',600);
   a.restore();
   // Static QR for https://dawn-mn.github.io/zhubonaiwa-zhongduyilai/live/?src=qr (same for every player).
   const modules=["111111101100000010111001001111111","100000101100101010100001101000001","101110100101011000011000101011101","101110101110111111001011001011101","101110100111000111010100101011101","100000100111100001011000101000001","111111101010101010101010101111111","000000001000101011001011100000000","101101110101001101001100001001011","001111010110000010111001101101101","110010111010111001101001000111011","011111010101110010110001110101000","010110110100000011110011010111000","000011001000111100010100100101110","001001110010010001110100001001000","101110001111001000101100011111100","001000100010100000111101011010100","101110011101100101001111111011011","010110111011110101000110011110110","001000010100101101100000110010000","101001100011000111010100000101101","110011000010000011011001001001101","001100110111011001000111111100111","010001010010010110101011110101011","100110101000001111011010111110011","000000001110001110010000100011000","111111101001101001111011101010000","100000101100111010000111100011111","101110100001110110111111111110110","101110101011001101100011000100001","101110101111111111001010101101100","100000100111101101101011110111001","111111101110000011000101011010100"];
   box(746,561,164,203,'#ffffff','#274b69');
   a.fillStyle='#10243a';
   modules.forEach((row,y)=>{for(let x=0;x<row.length;x++)if(row[x]==='1')a.fillRect(762+x*4,577+y*4,4,4)});
   box(746,725,164,39,'#254f85');
   write('你来当房管',764,745,25,'#ffffff',700);
   box(27,790,906,50,'#fff7ce','#bfa15e');
   write(approved?'审核通过 · 没人存过。大肥鱼当场存了一份。':'审核驳回 · '+labels[verdict.speaker]+'发出了同款《'+verdict.action+'》。',50,815,28,'#794510',700);
   box(27,848,906,303,'#fff','#8fa9c0');
   box(48,870,222,222,'#fff','#b9c8d6');
   if(approved){
     const zoom=canvas(928,696);camera(zoom.getContext('2d'),244,shutterAt+2,.95,0,true);
     a.drawImage(zoom,224,58,410,410,51,873,216,216);
   }else{
     a.save();a.translate(53,875);square(a,verdict.match.frame,212);a.restore();
   }
   write(approved?'两秒后':'观众存图',approved?114:96,1120,25,'#567190',500);
   function line(who,text,y,shade){
     write(who,297,y,28,shade,700);
     write(text,297,y+43,text.length>13?36:39,'#162e4d',700);
   }
   line('房管（我）','这张《'+verdict.action+'》谁有？',876,'#92510b');
   line(labels[verdict.speaker],verdict.evidence,974,colors[verdict.speaker]);
   line('奶蛙',verdict.frog,1072,'#975200');
   bar(27,1162,906,85,['#eff8ff','#d2e3f6','#bcd4f0']);
   write('《'+(approved?'新鲜出炉的':'祖传的')+verdict.action+'》',49,1205,36,'#194276',700);
   write('第 '+String(Math.round(pickTime*fps)).padStart(3,'0')+' 帧',717,1204,31,'#375881',500);
   return c;
 }
 function card(){
    showAlbum('card');
    const f=pick;
    $('cardPhoto').src=postcard(f,mode==='pass').toDataURL('image/png');
    count('preview');
    note.textContent='手机可长按保存。扫图上的码可以玩同一关。';
 }
 function download(href,file){
    const a=el('a');a.download=file;a.href=href;document.body.append(a);a.click();a.remove();
 }
 $('save').onclick=()=>{
   if(lastDialog==='card'){
     download($('cardPhoto').src,'奶蛙-'+(clipName(pick))+'-现场.png');
     count('save');
     return;
   }
   if(playing)togglePlay();
   const c=canvas(800,800);square(c.getContext('2d'),nowFrame,800);
   download(c.toDataURL('image/png'),'奶蛙-'+clipName(nowFrame)+'-'+nowFrame+'.png');
 };
 function loop(){
   let now=current();
   if(!document.hidden&&now-latest>=1/(mode==='live'?40:26)){
      latest=now;
      if(A.open){
         if(lastDialog==='motion')animateMini(now);
      }else{
         let t=now-start;
         if(mode==='live'&&t>=total)mode='held';
         if(mode==='paused')t=lastT;
         paint(mode==='held'?total:t);
      }
   }
   requestAnimationFrame(loop);
 }
 let hiddenAt=0;
 document.addEventListener('visibilitychange',()=>{
    if(A.open||!ready)return;
    if(document.hidden){hiddenAt=current();stopAudio()}
    else if(hiddenAt){
      const gap=current()-hiddenAt;start+=gap;base+=gap;hiddenAt=0;
      if(mode==='live'&&!mute())playAudio(lastT,Math.max(.03,total-lastT));
    }
 });
 camera(g,-1,0);
 chat('in',opening);
 await Promise.all(sheets.map(downloadAtlas));
 ready=true;
 window.readyForScreening=true;
 reset();loop()
})().catch(e=>{
 document.getElementById('systemText').textContent='没有载完。检查网络后可以重新载入。';
 const retry=document.querySelector('#actions button');if(retry){retry.disabled=false;retry.textContent='重新载入';retry.onclick=()=>location.reload()}
 console.error(e)
});
