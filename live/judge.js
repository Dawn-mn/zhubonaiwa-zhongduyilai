/* The same named action is a duplicate even if the exact frames differ. */
const jury = (() => {
  const people=['dou','qian','fish','gpt'];
  const names={dou:'豆包',fish:'大肥鱼',gpt:'GPT',qian:'千问大小姐'};
  const keys=['站着','托腮','大笑','亮掌','转头','憋笑','弯腰','下蹲','起跳','举手'];
  const example=[-1,33,63,127,20,53,81,108,115,155];
  // Compare visible silhouettes, including the two transitions around each jump.
  const spans=[[13,0],[24,4],[47,1],[55,5],[75,2],[88,6],[99,2],[104,5],[111,7],[118,8],[149,3],[161,9],[165,7],[172,8],[195,0]];
  function id(f){return spans.find(([last])=>f<=last)?.[1]??4}
  function name(f){return keys[id(f)]}
  function initial(){return people.map((who,i)=>({who,frame:example[i]}))}
  function evaluate(pick,entries){
    const match=entries.find(e=>id(e.frame)===id(pick));
    const speaker=match?.who||'fish';
    const evidence=match?{
      dou:'这张我有。还设成了壁纸。',
      qian:'本小姐上周就拿它回过甲方。',
      fish:'我干饭群的群头像。',gpt:'找到了，文件名是「最终版7」。'
    }[speaker]:'刚刚没有，现在有了。';
    const frog=match?[
      '我都没动，你怎么还有。','我想一下也算表情？','你们笑的时候也这样啊。','这招是我自创的啊。',
      '头是我自己转的吧？','我都憋住了。','我捡个东西都有人存？','系鞋带也算？我没穿鞋。',
      '我还没落地你就有了？','我投降。这个也有？'
    ][id(pick)]:[
      '站着就能赢？早说啊。','谢谢，我再想想。','先别笑，我在上班。','谢谢，手可以放下了吧。',
      '怎么转个头就出道了？','谢谢。没笑，真的。','这一鞠躬，献给房管。','蹲到了，真蹲到了。','落地之前我还是张图。','谢谢，我是想投降的。'
    ][id(pick)];
    return {ok:!match,speaker,evidence,frog,match,action:name(pick)};
  }
  function next(old,frame,round){
    const updated=old.map(v=>({...v}));
    // The fish saves the winning shot. A second viewer trades their old sticker.
    updated[2].frame=frame;
    const other=[3,1,0][round%3];
    const choices=example.filter(f=>!updated.some(e=>id(e.frame)===id(f)));
    updated[other].frame=choices[(round*3+1)%choices.length];
    return updated;
  }
  return {people,names,keys,id,name,initial,evaluate,next};
})();
if(typeof module==='object')module.exports=jury;
