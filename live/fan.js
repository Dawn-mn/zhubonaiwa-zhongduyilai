/* The fan is a live prop: its cage projects 3D wire arcs, the shaft, base and cable stay still. */
function drawFan(g,t,angle) {
  g.save();
  g.translate(1100, 421);
  const tau=2*Math.PI, R=163, cs=Math.cos(angle), sn=Math.sin(angle), tilt=-.073;
  function project(x,y,z) {const d=z*cs-x*sn, f=1/(1-d/1770);return [(x*cs+z*sn)*f,(y+tilt*d)*f];}
  function stroke(points, color, width=1) {
    g.beginPath();g.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  const ellipse=(x,y,a,b,color,edge=null,w=1)=>{
    g.beginPath();g.ellipse(x,y,a,b,0,0,tau);
    if(color){g.fillStyle=color;g.fill();}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke();}
  };
  function gradient(x0,y0,x1,y1,colors) {
    const grad=g.createLinearGradient(x0,y0,x1,y1);
    colors.forEach((col,i)=>grad.addColorStop(i/(colors.length-1),col));
    return grad;
  }
  function rod(x,y,w,h,colors) {
    g.fillStyle=gradient(x,y,x+w,y,colors);
    g.fillRect(x,y,w,h);
  }
  function ring(r,z,color,width,fill=null){
    const pts=Array.from({length:73},(_,i)=>project(r*Math.cos(tau*i/72),r*Math.sin(tau*i/72),z));
    stroke(pts,color,width);
    if(fill){g.fillStyle=fill;g.fill();}
  }
  const ivory=['#716955','#a59776','#d7c6a4','#eadebf','#c6b998','#7c7968'];
  const green=['#364e4c','#648c82','#b7cfb4','#90b6a3','#66877e','#343f40'];
  const metal=['#252d34','#64615a','#d8ddcf','#7b8989','#3a3941','#aebfba','#282b30'];
  g.lineCap='round';g.lineJoin='round';
  const sh=g.createRadialGradient(0,0,2,0,0,1);
  sh.addColorStop(0,'rgba(20,12,17,.6)');sh.addColorStop(1,'rgba(30,21,22,0)');
  g.save();g.translate(8,452);g.scale(202,48);
  g.fillStyle=sh;g.fillRect(-1,-1,2,2);g.restore();
  g.beginPath();g.moveTo(-14,437);g.bezierCurveTo(-132,486,-160,425,-230,465);g.bezierCurveTo(-295,486,-310,432,-394,437);
  g.bezierCurveTo(-513,437,-591,520,-797,476);
  g.strokeStyle='#443c38';g.lineWidth=5;g.stroke();
  g.strokeStyle='#b5a186';g.lineWidth=2;g.stroke();
  ellipse(0,455,123,30,'#434039');
  ellipse(0,449,124,32,gradient(-120,435,120,470,green),'#4d5145',2);
  ellipse(0,441,121,28,gradient(-60,409,64,459,['#c7d6ba','#94b4a1','#55726c']),'#b5ccaf',2);
  ellipse(0,438,58,14,'#616f60');
  ellipse(0,434,56,14,'#9fb39f');
  rod(-17,144,34,291,metal);rod(-26,286,52,146,green);
  ellipse(0,432,26,6,gradient(-30,430,30,430,green));
  rod(-29,276,58,22,ivory);rod(-29,282,58,3,metal);
  rod(-26,153,52,108,green);
  g.fillStyle=gradient(-51,140,45,147,green);
  g.beginPath();g.roundRect(-47,154,94,112,13);g.fill();
  g.fillStyle='#545d54';g.fillRect(-33,173,66,76);
  g.fillStyle='#b6ad8c';g.fillRect(-31,175,62,72);
  for(let k=0;k<4;k++){
    const x=-27+k*14;
    g.fillStyle='#5b584c';g.fillRect(x,207,12,27);
    g.fillStyle=k===0?'#963e38':'#e5d6a8';g.fillRect(x,205+(k===1?4:0),12,24);
    g.fillStyle=k===0?'#d48762':'#fff6cb';g.fillRect(x,205+(k===1?4:0),12,4);
  }
  g.fillStyle='#726858';g.font='bold italic 13px serif';g.textAlign='center';g.fillText('Summer',0,195);
  rod(-21,68,42,115,green);
  const rear=project(0,0,-92),motor=project(0,0,-43);
  ellipse(rear[0],rear[1],74,71,gradient(rear[0]-65,-50,rear[0]+70,54,green),'#4a594e',2);
  for (let i=0;i<14;i++) {
    const [x,y]=project(0,0,-86+i*4);
    ellipse(x,y,65,66,gradient(-56,-60,50,53,green));
  }
  ellipse(motor[0],motor[1],60,64,gradient(-72,0,80,0,green),'#39413b',3);
  ring(R-6,-27,'#475551',4);
  for (let i=0;i<48;i++) {
    const a=i*tau/48, x=Math.cos(a), y=Math.sin(a);
    stroke([[21,-48],[83,-45],[R-8,-27],[R,0]].map(([r,z])=>project(r*x,r*y,z)),'#4e594f',1.9);
  }
  const blade=(a,opacity)=>{
    const pos=(r,v,z)=>project(r*Math.cos(a+v),r*Math.sin(a+v),z);
    g.save();g.globalAlpha=opacity;
    g.beginPath();g.moveTo(...pos(16,-.56,-6));
    g.bezierCurveTo(...pos(76,-.4,-14),...pos(141,-.43,-15),...pos(148,-.03,-8));
    g.bezierCurveTo(...pos(152,.29,4),...pos(130,.85,13),...pos(101,.86,13));
    g.bezierCurveTo(...pos(67,.76,14),...pos(64,.19,0),...pos(16,.66,0));
    g.closePath();g.fillStyle=gradient(...pos(44,0,0),...pos(144,.3,5),['#355756','#709497','#87ada7','#578381']);g.fill();g.restore();
  };
  for(let i=0;i<3;i++)for(let j=0;j<6;j++)blade(i*tau/3+t*tau*4.8+j*.156,.235);
  // Concentric brass wire grille; camera-facing spokes bow outward.
  for(let i=0;i<72;i++){
    const a=tau*i/72;
    const ps=[[26,53],[48,51],[98,46],[138,35],[157,22],[R,0]].map(([r,z])=>project(r*Math.cos(a+.08*r/R),r*Math.sin(a+.08*r/R),z));
    stroke(ps,'#454b42',2.3);stroke(ps.map(([x,y])=>[x-.45,y-.6]),'#bebba3',1.3);
  }
  for(const [r,z,w] of [[R,0,9],[158,23,4],[106,44,2],[58,50,2],[35,53,4]]){
    ring(r,z,'#393e36',w+1);ring(r-1,z,'#b6b899',w*.65);ring(r-1,z+1,'#e3e3c5',w*.23);
  }
  ring(34,54,'#5c5647',3,gradient(-28,-28,20,36,ivory));
  ring(27,55,'#a89a81',3,'#7fa59a');
  ring(21,56,'#4e675e',1.5,gradient(-13,-16,12,18,ivory));
  const cp=project(0,4,58);
  g.save();g.translate(...cp);g.scale(cs,1);g.fillStyle='#45564f';g.font='italic bold 11px Georgia';g.fillText('Wind',0,0);g.restore();
  g.restore();
}
