/* Resolution-independent covers. The same source paints the empty shot illustrations. */
window.StoryArt20=(()=>{
 'use strict';
 const hues=[
  ['#09182a','#206578','#f8ae74','#ffecaf','#081925'],
  ['#37192e','#9f4957','#ffb8a2','#ffdec6','#271726'],
  ['#082035','#106684','#49cebe','#bdffe6','#061c2f'],
  ['#140c32','#5a36b0','#ef46ad','#ffb6ec','#17082a'],
  ['#482523','#e15839','#ffbc38','#ffefa3','#45182a'],
  ['#0b2126','#257956','#dbfc49','#fcffd7','#071923'],
  ['#0d1836','#234c95','#5bb4fe','#d1ebff','#11152a'],
  ['#452036','#98405e','#fcaba5','#ffe5ca','#321025'],
  ['#0b2431','#16798a','#6ed2c1','#f3ffe9','#042131'],
  ['#151535','#493b8c','#af8fff','#ffe3da','#12122a']
 ];
 function draw(canvas,e,index=0){
  const g=canvas.getContext('2d'),ratio=canvas.width/canvas.height,unit=600/Math.min(canvas.width,canvas.height);
  const w=canvas.width*unit,h=canvas.height*unit,tau=2*Math.PI;
  const {sin,cos}=Math;
  let seed=9217+e.i*373+e.j*153+index*239;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const [a,b,c,d,ink]=hues[[e.i,(e.i+2)%10,9,4,5,6,3,1][e.j]];
  const x=w*(ratio<1?.5:.62+.14*sin(e.j+index*1.7)),y=h*(.4+.065*cos(e.j*1.2+index));
  g.save();g.setTransform(1/unit,0,0,1/unit,0,0);
  function gradient(x1,y1,x2,y2,...colors){
   const v=g.createLinearGradient(x1,y1,x2,y2);
   colors.forEach((col,i)=>v.addColorStop(i/(colors.length-1),col));return v
  }
  const fill=(color,alpha=1)=>{g.globalAlpha=alpha;g.fillStyle=color;g.fill();g.globalAlpha=1};
  function rect(x,y,w,h,color,alpha=1,round=0){
   g.beginPath();if(round)g.roundRect(x,y,w,h,round);else g.rect(x,y,w,h);fill(color,alpha)
  }
  function circle(x,y,size,color,opacity=1){
   g.beginPath();g.arc(x,y,size,0,tau);fill(color,opacity)
  }
  function line(path,color,width=1,alpha=1){
   g.lineWidth=width;g.globalAlpha=alpha;g.strokeStyle=color;g.stroke(path);g.globalAlpha=1
  }
  function ring(x,y,rx,ry,stroke,alpha=1,ang=0,size=2){
   const p=new Path2D();p.ellipse(x,y,rx,ry,ang,0,tau);line(p,stroke,size,alpha)
  }
  function glow(x,y,size,color,alpha=1){
   const v=g.createRadialGradient(x,y,0,x,y,size);v.addColorStop(0,color);v.addColorStop(1,color+'00');circle(x,y,size,v,alpha)
  }
  function place(x,y,r,s,draw){
   g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);draw();g.restore()
  }
  const stars=()=>{
   for(let i=0;i<180;i++)circle(r()*w,r()*h,r()*1.7+.3,d,.25+r()*.72)
  };
  rect(0,0,w,h,gradient(0,0,w*.6,h,a,b,ink));
  glow(x,y,560,c,.59);
  if(e.i===0){
   rect(0,0,w,h,gradient(0,-80,0,h,a,b,c,d,ink));stars();
   glow(x,y,240,d,.88);circle(x,y,66+index%3*12,gradient(0,y-70,0,y+70,'#fffae0',d,c));
   for(let n=0;n<5;n++){
    g.beginPath();g.moveTo(-8,h);
    for(let i=-8;i<w+14;i+=8){
     const u=i/w,crest=.25+.11*n+.15*Math.abs(sin(u*3.4+index*.24))+.054*sin(u*12+n+e.j)+.018*sin(i*.09)+r()*.02;
     g.lineTo(i,h*crest+36)
    }
    g.lineTo(w+8,h);fill(gradient(0,h*(n*.12),0,h,n===4?ink:b,n<2?c:a),.55+n*.1)
   }
   for(let i=0;i<5;i++)place(x-153+i*32,y-48+sin(i*2)*19,-.2,.6+r()*.45,()=>line(new Path2D('M-13 -6Q-4 -5 0 2Q4 -6 14 -6'),ink,2.8))
  }else if(e.i===1){
   const sx=w*.59;
   circle(sx,y+24,247,gradient(0,10,0,500,c,d));ring(sx,y,268,268,d,.52,0,1.7);
   place(sx,y+.12*h,0,1,()=>{
    if(index%2)g.scale(-1,1);
    const shape=new Path2D('M-26 -230C91 -242 124 -165 120 -114Q118 -91 148 -58Q163 -40 130 -36Q128 -25 137 -18Q134 -13 124 -10Q141 -4 124 6Q127 52 71 43Q51 41 39 53Q22 92 110 129Q217 170 237 360H-330Q-322 168 -130 128Q-35 92 -93 46C-241 -88 -163 -212 -26 -230Z');
    g.fillStyle=gradient(60,-178,-100,159,b,ink);g.fill(shape);
    circle(-117,-64,114,ink);circle(-177,63,74,ink);
    line(new Path2D('M69 -108Q94 -120 112 -108M82 -96Q98 -87 112 -101M41 -40Q23 -70 11 -38Q10 -8 37 5'),d,3.4,.68);
    ring(32,30,19,32,d,.95,.25,6);circle(38,0,7,d)
   })
  }else if(e.i===2){
   for(let i=0;i<w;i+=42)rect(i,0,1,h,d,.14);
   for(let j=0;j<h;j+=42)rect(0,j,w,1,d,.14);
   place(x,y+.1*h,.15*(index%3-1),1,()=>{
    for(let i=2;i>=0;i--){
     const p=new Path2D('M0 -175L235 -56L0 62L-235 -56Z');
     g.save();g.translate(0,i*87);g.fillStyle=gradient(-215,0,179,0,i===0?d:b,i===0?c:ink);g.fill(p);line(p,d,3,.72);g.restore()
    }
    circle(0,-55,43,ink);line(new Path2D('M-11 -73L16 -55L-11 -37Z'),d,5)
   })
  }else if(e.i===3){
   circle(x,y,143,gradient(0,y-150,0,y+100,d,c,b));
   for(let i=0;i<11;i++)rect(x-150,y+i*14,300,2+i*.58,b);
   for(let i=0;i<w;){
    const width=18+r()*66,top=h*(.13+r()*.32)+156*Math.max(0,1-Math.abs(i-x)/280);
    rect(i,top,width,h,gradient(i,top,i+width,top,ink,a));
    rect(i,top,3,h,c,.62);
    for(let k=top+14;k<h;k+=22)if(r()>.29)rect(i+7,k,width*.55,5,r()<.5?d:c,.6);
    i+=width-2
   }
   rect(0,h*.69,w,h,ink);
   for(let i=-12;i<=12;i++)line(new Path2D('M'+x+' '+h*.69+'L'+(x+i*145)+' '+h),c,2,.66);
   for(let i=0;i<12;i++)rect(0,h*.69+i*i*1.7,w,1.6,c,.55);
   glow(x,h*.69,160,c,.69)
  }else if(e.i===4){
   for(let i=0;i<12;i++)place(r()*w,r()*h,r()*tau,.7+r()*.8,()=>{
    g.beginPath();g.ellipse(0,0,64,20,0,0,tau);fill('#54955c');rect(-60,-1,118,2,d,.67)
   });
   for(const [ux,uy,size] of [[x-156,y+153,110],[x+150,y-110,86],[x,y,176],[x+210,y+110,65]]){
    circle(ux+8,uy+20,size,ink,.58);circle(ux,uy,size,c);circle(ux,uy,size-9,'#ffedbd');
    for(let i=0;i<9;i++){
     const u=i*tau/9+index;g.beginPath();g.moveTo(ux,uy);g.arc(ux,uy,size-16,u+.025,u+tau/9-.025);fill(gradient(ux,uy,ux+size,uy+size,i%2?'#fba02d':'#ffbf4a','#fd6330'))
    }
    circle(ux,uy,7,'#fff2cc')
   }
  }else if(e.i===5){
   place(x-80,y+384,-.42,1,()=>{
    for(let i=0;i<8;i++)ring(0,0,320+i*52,320+i*52,i===2||i===5?c:a,1,0,49);
    for(let i=0;i<8;i++)ring(0,0,294+i*52,294+i*52,d,.79,0,2)
   });
   for(let i=0;i<8;i++)place(i*107,y+60-i*26,-.25,1,()=>{
    line(new Path2D('M-50 -63L0 0L-50 63'),i%3?d:c,20,.91)
   })
  }else if(e.i===6){
   for(let i=0;i<w;i+=14){const z=28+176*Math.abs(sin(i*.02))*(.16+r());rect(i,y-z/2,5,z,c,.55,2)}
   place(x,y+.035*h,.15*sin(index)-.31,1,()=>{
    rect(-18,101,36,340,ink,1,16);rect(-4,112,7,319,c,.54);
    const p=new Path2D('M-115 -53V9A115 115 0 0 0 115 9V-53');
    line(p,ink,28);line(p,d,8);
    rect(-86,-199,172,290,gradient(-85,0,86,0,ink,b,a,ink),1,86);
    for(let i=0;i<10;i++){const width=54+sin(Math.PI*i/9)*21;rect(-width,-156+i*18,width*2,5,d,.81,4)}
    circle(0,47,11,c)
   })
  }else if(e.i===7){
   ring(w*.5,h*.47,242,242,d,.85,0,3);ring(w*.5,h*.47,231,231,d,.42,0,1);
   for(let i=0;i<32;i++)place(r()*w,r()*h,r()*tau,.5+r()*.8,()=>{
    g.beginPath();g.ellipse(0,0,26,8,0,0,tau);fill(d,.41)
   });
   for(const [u,v,s] of [[.2,.21,.95],[.74,.76,1.1],[.86,.37,.46],[.28,.73,.59]]){
    place(w*u,h*v,r()*tau,s,()=>{
     for(let j=0;j<11;j++){
      g.rotate(tau/11);g.beginPath();g.ellipse(54,0,56,18,.06,0,tau);fill(gradient(0,0,113,0,c,d),.91)
     }
     circle(0,0,23,'#ffca67');ring(0,0,28,28,ink,.55)
    })
   }
  }else if(e.i===8){
   place(x,y+.1*h,.22*sin(e.j+index),1,()=>{
    glow(0,36,350,d,.6);
    rect(-45,-180,90,66,gradient(-45,0,45,0,b,d,ink),1,9);
    rect(-103,-122,206,273,gradient(-103,0,103,0,ink,b,c,d,b,ink),1,35);
    rect(-102,-40,204,117,a,.87);circle(0,17,37,d,.82);
    line(new Path2D('M-18 1H16L-16 32H18'),ink,8)
   })
  }else{
   stars();glow(x,y,246,c,.71);
   circle(x,y,151,gradient(x-107,y-105,x+100,y+110,d,c,b,a,ink));
   ring(x,y,274,49,d,.81,-.33,11);ring(x,y,325,64,c,.62,-.33,2);
   circle(x+124,y-182,20,d);circle(x-253,y+161,8,c)
  }
  rect(0,0,w,h,gradient(0,0,0,h,ink+'14',ink+'04',ink+'a5'));
  if(e.j===3)for(let j=0;j<1300;j++)circle(r()*w,r()*h,.5+r()*1.6,d,.29);
  g.restore();return canvas
 }
 return {draw}
})();
