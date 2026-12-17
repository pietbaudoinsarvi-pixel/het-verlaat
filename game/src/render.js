import {TAU,clamp,random,wheel,mirror,basin,lever,lamp,key,meters,bottle,clocks,bank,places,distance} from './state.js'
import {gesture,ropePoint} from './acts.js'
import {meterAt} from './sim.js'

const ink='#1B2128', paper='#F3EDE0', ivory='#FAF6EC', brass='#9b5b2f', gold='#D8B86A',
  leaf='#2F6653', blue='#274C63', light='#ffe9a1', dark='#122f38'
const {cos,sin,PI}=Math
let c, linen, stone, wash, metal, night, border, weather, lastOpacity, lastWall, lastFrame
let rand=random(104)
const faces=new Map()
const stamps=new Map()
// Vaste gravures eenmalig rasteren, ook bij het verwisselen van de wacht.
function stamp(id,x,y,width,height,draw) {
  if(!stamps.has(id)) {
    const prev=c
    stamps.set(id,buffer(width,height))
    c.translate(-x,-y)
    draw()
    c=prev
  }
  c.drawImage(stamps.get(id),x,y)
}
function buffer(width=1280,height=720) {
  const b=document.createElement('canvas')
  b.width=width;b.height=height
  c=b.getContext('2d')
  return b
}
function line(x,y,x2,y2,color=ink,width=1) {
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function finish(fill,stroke,width=1) {
  if(fill) {c.fillStyle=fill;c.fill()}
  if(stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function poly(pts,fill,stroke,width=1,close=true) {
  c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  if(close)c.closePath()
  finish(fill,stroke,width)
}
function oval(x,y,r,fill,stroke,width=1,ry=r,angle=0) {
  c.beginPath();c.ellipse(x,y,r,ry,angle,0,TAU);finish(fill,stroke,width)
}
function arc(x,y,r,a,b,color,width=1) {
  c.beginPath();c.arc(x,y,r,a,b);finish(null,color,width)
}
function rect(x,y,w,h,fill,stroke,width=1) {
  if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.strokeRect(x,y,w,h)}
}
function label(str,x,y,size,color=ink,font='Georgia') {
  c.font=size+'px '+font+', "Times New Roman",serif'
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
  c.fillText(str,x,y)
}
function glow(x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  rect(x-r,y-r,2*r,2*r,g)
}
function spoke(x,y,a,r1,r2,color,width=1) {
  line(x+r1*cos(a),y+r1*sin(a),x+r2*cos(a),y+r2*sin(a),color,width)
}
function at(p,angle=0) {c.save();c.translate(p.x,p.y);c.rotate(angle)}
function ticks(x,y,r,n,col,depth=6) {
  for(let j=0;j<n;j++)spoke(x,y,j*TAU/n,r,r-(j%5?depth*.45:depth),col,j%5?.7:1.35)
}
function rose(x,y,r,n=8) {
  oval(x,y,r*.79,null,brass,.8);oval(x,y,r*.72,null,brass,.6)
  ticks(x,y,r*.78,80,brass)
  for(let j=0;j<n;j++){
    c.save();c.translate(x,y);c.rotate(j*TAU/n)
    const length=j%2?r*.62:r
    poly([0,0,-r*.09,-r*.16,0,-length],j%2?brass:blue,ink,.65)
    poly([0,0,r*.09,-r*.16,0,-length],paper,ink,.65)
    c.restore()
  }
  oval(x,y,r*.095,gold,ink)
}
function edge(y,side) {
  const up=clamp(1-y/204), down=clamp((y-516)/204)
  return 626+up*up*125-down*down*166+side*(64+up*up*207+down*down*221
    +16*(up+down)*sin(.049*y+side*2))
}
function river(pad=0) {
  c.beginPath()
  for(let y=0;y<=720;y+=3)c.lineTo(edge(y,-1)-pad,y)
  for(let y=720;y>=0;y-=3)c.lineTo(edge(y,1)+pad,y)
  c.closePath()
}
function landscape() {
  linen=buffer()
  rect(0,0,1280,720,paper)
  // Vlekken en een gekruiste linnenbinding blijven op de kaart liggen.
  for(let i=0;i<220;i++)glow(rand()*1280,rand()*720,35+rand()*133,
    ['#bf7b3613','#52847516','#fffef751'][i%3])
  for(let i=0;i<1600;i++)line(i,0,i-18,720,'#92643c0b',.5)
  for(let j=0;j<720;j+=2)line(0,j,1280,j+2,'#7652250c',.5)
  for(let i=0;i<44000;i++)rect(rand()*1280,rand()*720,rand()*2,.8,'#51280017')
  // Polderkavels, dijkwegen en droogtecontouren.
  for(let side of [-1,1]) {
    c.save()
    c.translate(side===1?1280:0,0);c.scale(-side,1)
    for(let i=0;i<26;i++){
      const x=rand()*560,y=rand()*720
      c.save();c.translate(x,y);c.rotate(rand()*1.5-.75)
      const w=30+rand()*140,h=18+rand()*64
      rect(0,0,w,h,i%2?'#5379640c':'#bf823809','#73603c3d',.75)
      for(let j=3;j<h;j+=3.8)line(2,j,w-2,j,'#65563b21',.65)
      c.restore()
    }
    for(let j=0;j<44;j++){
      c.beginPath()
      for(let y=0;y<=720;y+=4) {
        const x=40+j*12+sin(y*.018+j*.12)*28+sin(y*.035+j*.21)*9
        c.lineTo(x,y)
      }
      finish(null,j%6?'#63735627':'#63735647',.55)
    }
    c.restore()
  }
  for(const [x,y] of places) {
    const sign=x<626?-1:1
    for(let j=-1;j<2;j++) {
      c.beginPath();c.moveTo(x+sign*350,y+180*j+sin(y)*46)
      c.bezierCurveTo(x+sign*129,y+20+j*122,x+sign*157,y-43,x,y)
      c.lineTo(626,y+13*j)
      finish(null,'#64503299',j?5:12)
      finish(null,j?'#f7ecd5':'#83a699',j?3.5:10)
      if(!j)finish(null,'#bed2c7',6)
    }
  }
  for(let j=32;j>=0;j-=4) {
    river(j);finish(null,j===12?brass:'#7b603a80',j===12?1.5:.66)
  }
  for(let y=0;y<720;y+=2)for(const side of [-1,1]){
    const x=edge(y,side)
    line(x,y,x+side*(14+rand()*23),y-6-rand()*12,'#4943309c',.62)
  }
  river()
  const g=c.createLinearGradient(0,0,0,720)
  ;['#bfc9aa','#408483','#214758','#225469','#143f50','#326d72','#7da391'].forEach((col,i)=>g.addColorStop(i/6,col))
  finish(g,dark,2)
  c.save();c.clip()
  for(let i=0;i<130;i++)glow(310+rand()*680,rand()*720,rand()*104+18,i%2?'#03233925':'#eef4bf22')
  glow(700,20,190,'#ffecada3')
  for(let i=0;i<6700;i++) {
    const y=rand()*720,x=edge(y,-1)+rand()*(edge(y,1)-edge(y,-1))
    line(x,y,x+rand()*26,y-rand()*1.5,[dark+'52',ivory+'55',light+'45'][i%3],.3+rand()*.63)
  }
  for(let j=3;j<65;j+=4){
    river(-j);finish(null,j%3?'#d8dfc04a':'#d8dfc086',.68)
  }
  c.restore()
  for(let j=0;j<3;j++) {
    const x=[126,1051,335][j],y=[329,202,622][j]
    line(x-178,y,x+178,y,'#75402844',.7)
    line(x,y-147,x,y+147,'#75402844',.7)
    oval(x,y,94,null,'#75402852',.8)
    rose(x,y,j?27:74)
  }
  cartouche()
}
function cartouche() {
  c.save();c.translate(230,85)
  glow(0,0,204,'#fff7e6ed')
  for(let s of [-1,1]){
    c.save();c.scale(s,1)
    poly([142,-30,185,-39,173,-9,187,19,143,25], '#dabd8e',brass)
    for(let j=0;j<15;j++)line(147,-26+j*3,173,-31+j*3,brass,.57)
    c.restore()
  }
  for(const h of [45,41,37]) {
    c.beginPath()
    c.moveTo(-145,-h+8)
    c.quadraticCurveTo(0,-h-9,145,-h+8)
    c.bezierCurveTo(164,-13,137,19,151,h-4)
    c.quadraticCurveTo(0,h-14,-151,h-4)
    c.bezierCurveTo(-137,19,-164,-13,-145,-h+8)
    finish(h===45?'#fbf2da':null,h===41?brass:ink,h===45?1.5:.7)
  }
  label('Het Verlaat',0,-2,49)
  for(const y of [-42,34]) {
    for(let i=-1;i<=1;i++)oval(16*i,y,7,brass,null,1,1.9,i*.32)
    oval(0,y,5,gold,brass)
    for(const s of [-1,1])line(28*s,y,s*74,y,brass,.7)
  }
  c.restore()
}
function house(x,y,k,tower=false) {
  c.save();c.translate(x,y);c.scale(k,k)
  const h=tower?56:10+rand()*12
  const shade=rand()>.42?'#925033':'#344950'
  poly([-12,1,16,-7,31,-1,4,6],'#49392450')
  rect(-9,-h,17,h,'#e7d4ad',ink,.85)
  poly([8,-h,21,-h-4,21,-4,8,0],'#ac9774',ink,.78)
  for(let j=10;j<21;j+=1.9)line(j,-h,j,-5,ink,.54)
  poly([-11,-h,0,-h-13,11,-h],paper,ink,.94)
  poly([0,-h-13,14,-h-17,24,-h-4,10,-h],shade,ink,.97)
  for(let j=2;j<14;j+=2)line(j,-h-13-j*.27,j+10,-h-j*.27,'#f9d79c',.52)
  rect(-3,-8,5,8,ink)
  for(let j=11;j<h;j+=8)for(let i=-6;i<7;i+=5)rect(i,-j,2.4,4,ink)
  oval(0,-h-4,1.6,ink)
  if(tower) {
    rect(-7,-h-17,14,16,paper,ink)
    poly([-9,-h-17,0,-h-54,9,-h-17],blue,ink)
    line(0,-h-59,0,-h-16,gold)
    oval(0,-h-54,2,gold,ink)
    oval(0,-h-9,5,blue,brass)
    line(-2,-h-11,2,-h-8,ivory)
  }
  c.restore()
}
function town() {
  stone=buffer()
  for(let i=0;i<440;i++) {
    const y=rand()*710,x=rand()*1270
    if(x>edge(y,-1)-45 && x<edge(y,1)+45 || x<430&&y<160 || Math.hypot(x-126,y-329)<87)continue
    line(x,y,x,y-14,ink,1)
    for(let j=0;j<8;j++){
      const dx=rand()*9,dy=rand()*8
      oval(x+dx-4,y-8-dy,2+rand()*3,j%3?'#a2ad80':'#537360',dark,.6)
    }
  }
  for(const [x,y] of places) {
    for(let j=0;j<3;j++)oval(x,y,83+j*4,j?null:'#eadcc1b0',brass,.6,68+j*4)
    for(let j=0;j<38;j++) {
      const a=j*2.399,r=77+rand()*52,px=x+cos(a)*r,py=y+sin(a)*r*.69
      if(px>edge(py,-1)-47 && px<edge(py,1)+47 || py<150&&px<420)continue
      house(px,py,.42+rand()*.55)
    }
  }
  house(443,231,1.23,true)
  house(210,449,.91,true)
  house(945,278,.86,true)
  for(const x of [541,692]){
    rect(x,194,19,324,'#c7ab80',ink,2)
    for(let j=0;j<324;j+=9) {
      rect(x,194+j,18,8,j%2?'#ffe9bc55':'#5a443733',ink,.68)
      line(x+6+j%7,194+j,x+6+j%7,202+j,ink,.65)
    }
    for(let j=0;j<4;j++)line(x+j*3,193,x+j*3,517,ink,.65)
    for(let y of [187,515]){
      rect(x-7,y-12,32,28,'#ccb691',ink,1.6)
      rect(x-5,y-10,28,24,null,ink)
      oval(x+9,y+2,9,brass,ink)
      oval(x+9,y+2,5,gold,ink)
    }
  }
  house(759,475,1.29)
  house(984,310,1.57)
  // Molen met vier opengewerkte roeden.
  c.save();c.translate(115,536)
  poly([-23,55,-12,-12,12,-12,23,55],'#c6af84',ink,1.5)
  for(let i=0;i<19;i++)line(-11-i*.5,i*2.8,14+i*.45,i*2.8,ink,.54)
  poly([-18,-10,0,-29,18,-10],blue,ink)
  for(let j=0;j<4;j++) {
    c.rotate(j?PI/2:.56)
    rect(-12,-70,12,53,'#faedccca',ink)
    for(let i=0;i<10;i++)line(-12,-70+i*5,0,-70+i*5,ink,.64)
    line(0,-74,0,0,ink,2.3)
  }
  oval(0,0,5,gold,ink);c.restore()
}
function makeWheel() {
  metal=buffer(224,224)
  c.translate(112,112)
  const g=c.createLinearGradient(-68,-88,60,90)
  ;['#572b1a','#cb8042','#ffe8a3','#9e4e23','#e4ab58','#542c1c'].forEach((s,i)=>g.addColorStop(i/5,s))
  oval(0,0,74,'#17353cee',ink,2)
  for(let i=0;i<10;i++){
    c.save();c.rotate(i*TAU/10)
    poly([-7,0,-4,-57,-7,-74,-4,-85,4,-85,7,-74,4,-57,7,0],g,ink,1.7)
    oval(0,-87,6,g,ink,1.5,12)
    line(-2,-82,-2,-18,light,1.35)
    c.restore()
  }
  for(const [r,col,width] of [[68,ink,19],[68,g,15],[72,light,1],[64,brass,1.7],[59,ink,1]])
    oval(0,0,r,null,col,width)
  for(let i=0;i<10;i++){
    const a=TAU*i/10
    oval(cos(a)*68,sin(a)*68,3.8,gold,ink,1.4)
  }
  ticks(0,0,73,100,'#562e21',4)
  oval(0,0,26,g,ink,2);oval(0,0,21,null,ink)
  rose(0,0,19)
  poly([-6,-77,0,-95,6,-77],light,ink)
}
function setup() {
  landscape();town();makeWheel()
  border=buffer()
  frame({dissolved:{}})
  weather=buffer()
  night=buffer()
  rect(0,0,1280,720,'#092538ae')
  wash=buffer()
}

function water(w,t) {
  const z=w.level
  rect(562,190,127,324,'rgba(118,210,177,'+z*.32+')')
  c.save()
  c.beginPath();c.rect(562,190,127,324);c.clip()
  glow(623,405-z*174,152,'#ffec9e55')
  c.restore()
  if(w.clock===2) {
    for(let i=0;i<56;i++)oval(364+(i*193)%540,10+(i*131)%700,1.3+.6*sin(i+t),ivory)
  }
  c.beginPath()
  for(let i=0;i<142;i++) {
    const y=(i*67+t*(5+Math.abs(w.flow)*65))%720
    const l=edge(y,-1), x=l+(edge(y,1)-l)*((i*37)%109)/109
    c.moveTo(x,y)
    c.quadraticCurveTo(x+7,y+sin(t+i)*4,x+14+i%17,y)
  }
  finish(null,'#f9efcb83',.85)
  for(let i=0;i<11;i++) {
    const y=438-z*206+i*4
    line(552,y-w.bridge.offset*50,700,y+w.bridge.offset*50,'#fff5b56b',1.2)
  }
  if(w.act===4 && !w.dissolved.toll) {
    rect(470,75,351,57,'#152633af')
    for(let j=0;j<20;j++)line(490+15*j,76,487+j*15,134,ink,3)
  }
  if(!w.dissolved.wall) for(let j=0;j<5;j++) {
    const d=w.districts[j],y=j===4?560:436-206*d.threshold
    const x=j<3?552:700
    line(x-10,y,x+10,y,ink,10)
    line(x-9,y,x+9,y,d.gate>.4?leaf:brass,6)
    if(d.gate && (j===4?w.flow<0:z>d.threshold)) {
      for(let i=0;i<6;i++)oval(x+(j<3?-1:1)*((t*42+i*6)%36),y+sin(t*3+i)*3,1.9,light)
    }
  }
  for(const s of [-1,1]) {
    const y=s===-1?188:514,a=(s===-1?w.top:w.bottom)*1.31
    for(const dir of [-1,1]) {
      c.save();c.translate(626+dir*68,y);c.rotate(-s*dir*(a+.11));c.scale(-dir,1)
      rect(0,-6,69,12,'#96572f',ink,2)
      line(0,-4,69,-4,gold,2)
      for(let j=3;j<69;j+=9)rect(j,-6,3,12,ink)
      c.restore()
    }
  }
}
function ship(x,y,k,a,t,variant,mutate=false) {
  c.save();c.translate(x,y);c.rotate(a);c.scale(k,k)
  for(let r=1;r<5;r++)oval(0,39,13+r*7,null,'#fffbeaa1',.84,3+r*2)
  poly([-43,13,-21,23,41,12,26,34,-23,34],dark,ink,2)
  for(let j=0;j<3;j++)line(-34+j*4,20+j*4,36-j*3,17+j*4,gold,1)
  line(-4,-58,-4,25,ink,3)
  line(-4,-52,-39,18,ink);line(-4,-52,39,16,ink)
  const sail=mutate?'#f4b770':ivory
  c.beginPath();c.moveTo(0,-48)
  c.quadraticCurveTo(32+sin(t)*4,-16,34,10);c.lineTo(0,18)
  c.quadraticCurveTo(8,-16,0,-48)
  finish(sail,ink,1.4)
  poly([-8,-39,-9,16,-32,10],paper,ink,1.2)
  for(let i=0;i<5;i++)line(-9,-32+9*i,-10-4*i,-27+9*i,brass,.55)
  if(mutate)rose(15,0,9,6+Math.floor(variant*5))
  else oval(15,0,6,null,brass,1)
  poly([-4,-57,-30,-54,-4,-48],mutate?leaf:'#ae4627',ink)
  glow(-33,13,22+8*sin(4*t),'#ffbd33ea')
  oval(-33,13,4,light,brass)
  c.restore()
}
function fleet(w,t) {
  const s=w.ship
  const p=s.travel*s.travel*(3-2*s.travel)
  const y=352+s.from*(s.inside?p*258:(p-1)*240)
  const drift=w.passages||!w.dredge.progress?0:Math.max(0,1-w.age/9)
  ship((edge(y,-1)+edge(y,1))/2+cos(s.entry)*87*drift,y+sin(t)*2+sin(s.entry)*156*drift,.96,
    sin(t*2)*(.038+w.pressure*.26)+w.bridge.offset*.28,t,s.variant,w.free)
  if(w.act===2 && !w.key.mercy)ship(666,616,.68,-.08,t,.2)
  if(w.act===2 && !w.key.mercy) {
    const d=w.districts[w.poor]
    c.save();c.setLineDash([2,5]);line(d.x,d.y,666,615,brass,1.3);c.restore()
    oval(699,598,7,gold,ink)
  }
  if(w.shadow.sailed)ship(598,775-(t*26)%864,.63,.1,t,.6,true)
  if(w.free)for(let i=0;i<4;i++)ship(120+((t*28+i*389)%1340),671-i*197+sin(t+i)*12,.76,.07,t,(s.variant+i*.27)%1,true)
}
function bridge(w,t) {
  const b=w.bridge
  c.save();c.translate(624,546);c.rotate(b.offset*.085)
  stamp('deck',-139,-13,278,26,()=>{
  rect(-131,-10,262,20,'#a16c43',ink,1.5)
  for(let j=-128;j<130;j+=7) {
    rect(j,-9,6,18,'#d9b685',ink,.65)
    if(j%3===0)oval(j+2,7,1.2,ink)
  }
  line(-137,5,137,5,ink,2)
  })
  if(b.rivet)oval(48,4+40*Math.abs(sin(t*4)),3,gold,ink)
  if(b.active || w.act>=3) {
    for(let j=0;j<b.people.length;j++) {
      const x=-114+10*j,y=b.active?-10-cos(b.people[j])*6:-10
      poly([x-4,y+11,x,y-6,x+4,y+11],j%4?ink:brass,ink,.7)
      oval(x,y-7,3.8,j%3?ink:gold,ink)
    }
    if(b.active)oval(0,0,109+13*cos(b.phase),null,light,2,20)
  }
  c.restore()
}
function aperture(x,y,r,phase,cramp,n,color,free=false) {
  if(cramp<=.04 && !free && r!==50) {
    if(!faces.has(color)) {
      const prev=c
      faces.set(color,buffer(108,108))
      aperture(54,54,50,0,0,0,color)
      c=prev
    }
    c.save();c.translate(x,y);c.rotate(phase*.24);c.scale(r/50,r/50)
    c.drawImage(faces.get(color),-54,-54)
    c.restore()
    return
  }
  c.save();c.translate(x,y)
  const a=phase*.24
  if(cramp>.04){
    const count=Math.max(3,n)
    c.beginPath()
    for(let i=0;i<count*8;i++){
      const u=i*TAU/(8*count),m=1-cramp*(1-cos(PI/count)/cos((i%8-4)*PI/(count*4)))
      c.lineTo(r*m*cos(u+a),r*m*sin(u+a))
    }
    c.closePath();finish(ink,ink,2)
    c.clip()
  } else oval(0,0,r,ivory,ink,1.5)
  c.globalAlpha*=1-cramp*.94
  oval(0,0,r*.91,color,brass,1.3)
  for(let j=0;j<2;j++) {
    c.beginPath();c.arc(0,0,r*.8,a+j*PI,a+(j+1)*PI);finish(j?gold:paper)
  }
  for(let j=0;j<6;j++){
    const u=j*PI/3+a
    oval(cos(u)*r*.34,sin(u)*r*.34,r*.48,j%2?'#fff4c35c':'#1f69513c',ink,1,r*.258,u)
  }
  oval(0,0,r*.45,null,paper,1.4)
  oval(0,0,r*.29,color,ink)
  oval(0,0,r*.15,light,brass)
  if(free) {
    c.beginPath()
    for(let j=0;j<86;j++) c.lineTo(cos(j*.18+a)*j*.71,sin(j*.18+a)*j*.71)
    finish(null,brass,1.9)
  }
  c.restore()
}
function districts(w,t) {
  if(w.act===1 && !w.night) return
  const night=w.act===1
  for(let i=0;i<5;i++) {
    const d=w.districts[i],{x,y}=d, lord=w.act===4 && i===w.lord&&!w.released
    const r=44+5*d.breath-8*d.cramp
    if(d.cramp>.32&&!lord) {
      const other=w.districts[i===3?2:(i+1)%5],a=Math.atan2(other.y-y,other.x-x)
      at(d,a)
      for(let j=-1;j<=1;j++)poly([23,0,38,j*23+10,(125+sin(5*t)*21)*d.cramp,j*34],ink)
      c.restore()
    }
    if(!d.lens && night) {
      glow(x,y,89,'#152336fa')
      for(let j=0;j<9;j++)oval(x+21*sin(j),y+18*cos(j),23+sin(t+j)*8,'#162b3697')
      arc(x,y,48,-PI/2,-PI/2+TAU*d.dwell/1.2,w.lens==='gold'?light:'#8eedff',4)
    } else {
      glow(x,y,83,lord?'#ffcd56ff':'#fff4c5ee')
      if(lord) {
        oval(x,y,51,gold,brass,2);ticks(x,y,48,70,brass)
        oval(x,y,37,'#e7bb55',light,1.4)
        oval(x,y,29,null,brass)
      } else {
        aperture(x,y,r,d.phase,d.cramp,d.corners,d.lens==='gold'?'#b56836':leaf,d.free)
        if(d.scar && !w.seams.some(s=>s.x===x && s.y===y))crack(x-23,y-13,1.2)
      }
      if(w.act>1 && !w.free) {
        const ax=x+51
        rect(ax-3,y-29,6,58,ink,brass)
        rect(ax-10,y+23-d.gate*51,20,7,gold,ink,1.5)
      }
      if(d.wound) {
        line(x-29,y+27,x+27,y-29,ink,7)
        line(x-29,y+27,x+27,y-29,gold,1.5)
      }
    }
    if(w.bridge.active && i===w.poor)oval(x,y,52+12*d.breath,null,light,3)
    const len=26+d.name.length*9
    poly([x-len/2-7,y+64,x-len/2,y+52,x+len/2,y+52,x+len/2+7,y+64,x+len/2,y+76,x-len/2,y+76],paper,brass)
    label(d.name,x,y+65,17)
  }
}
function crack(x,y,a=0) {
  c.save();c.translate(x,y);c.rotate(a)
  const pts=[-27,-9,-18,0,-6,-4,2,5,8,2,19,12,26,10]
  poly(pts,null,'#904b22',3,false)
  poly(pts,null,light,1.8,false)
  poly([2,5,2,14,12,18],null,gold,1.7,false)
  c.restore()
}
function frame(w) {
  const fade=w.dissolved.frame?0:1
  if(!fade) {
    for(let j=0;j<14;j++)crack(65+90*j,j%2?697:21,sin(j)*.34)
    return
  }
  for(const [x,width] of [[15,1],[19,2],[25,.8],[30,.7]])rect(x,x,1280-x*2,720-x*2,null,brass,width)
  for(let i=0;i<2;i++) {
    for(let j=1;j<61;j++)rect(27+j*20,20+675*i,10,5,j%2?brass:paper)
    for(let j=1;j<33;j++)rect(20+i*1235,28+20*j,5,10,j%2?brass:paper)
    for(let j=0;j<2;j++){
      const x=31+i*1218,y=31+j*658
      oval(x,y,15,paper,brass)
      rose(x,y,16)
    }
  }
}

function instruments(w,t) {
  const b=w.bridge
  if(!w.dissolved.gauge) {
    stamp('gauge',693,233,30,218,()=>{
    rect(696,236,23,211,paper,ink,1.5)
    for(let i=0;i<41;i++)line(698,439-i*4.9,i%5?705:715,439-i*4.9,ink,1)
    })
    const y=439-w.level*196+b.offset*46
    poly([690,y,725,y-7,725,y+7],gold,ink)
  }
  if(!w.dissolved.bell) {
    at(meters.bell,w.pressure*sin(t*31)*.5)
    oval(0,10,5,ink)
    oval(0,-18,4,null,ink,2)
    c.beginPath();c.moveTo(-17,9);c.bezierCurveTo(-9,2,-14,-16,0,-16)
    c.bezierCurveTo(14,-16,9,2,17,9);c.closePath();finish(gold,ink,1.6)
    for(let j=0;j<4;j++)line(4+j,-8,6+j*2,8,brass)
    line(-18,10,18,10,ink,2);c.restore()
  }
  if(!w.dissolved.toll && (w.act>1||w.passages>0)) {
    stamp('tol'+Math.min(w.coins,10),507,31,255,45,()=>{
    rect(510,34,248,39,'#e8c98e',ink,2)
    rect(514,38,240,31,'#493525',light)
    for(let j=0;j<10;j++) {
      const x=526+j*24
      oval(x,53,10,j<w.coins?gold:ink,brass,1.3)
      if(j<w.coins) {oval(x,53,7,null,light);rose(x,53,6,4)}
    }
    })
  }
  if(w.acid>0) {
    const p=meters[w.erased]
    for(let j=0;j<16;j++) {
      const x=p.x+(j-8)*(w.erased==='toll'?14:3)
      const y=p.y+(2-w.acid)*(86+42*cos(j))
      line(x,p.y,x,y,'#1B21285a',1)
      oval(x,y,2,ink,null,1,6)
    }
  }
  if(!w.dissolved.clocks && w.act>=2) clocks.forEach((p,i)=>{
    const on=i===w.clock
    at(p)
    stamp('clock'+i+on,-31,-31,62,62,()=>{
    oval(0,0,29,paper,ink,1.2)
    oval(0,0,25,on?blue:paper,brass,1.5)
    ticks(0,0,23,40,on?gold:ink)
    if(i===2) rose(0,0,15)
    else oval(0,0,12,null,brass,.8,i?6:12)
    })
    spoke(0,0,t*[1.2,.15,.025][i]-PI/2,-6,19,on?ivory:ink,1.7)
    oval(0,0,3,gold,ink)
    c.restore()
  })
  if(w.act<5) {
    const blueFlame=w.lens==='water'||(w.night&&w.nightAge<1.6&&w.nightAge>.32)
    const col=blueFlame?'#72d5ff':'#ffb934'
    at(lamp)
    glow(0,0,49+6*sin(3*t),col+'bf')
    oval(0,-21,9,null,ink,2)
    poly([-18,22,-14,-15,14,-15,18,22],blue,ink,2)
    rect(-12,-13,24,31,col,brass)
    oval(0,6,5,ivory,null,1,11)
    poly([-21,-14,0,-29,21,-14],brass,ink)
    for(const x of [-9,9])line(x,-13,x,18,ink)
    rect(-20,19,40,5,brass,ink)
    c.restore()
  }
}
function station(w,t) {
  const s=w.shadow, a=w.wheel
  if(w.act>=2 && !w.free) {
    at(basin)
    oval(0,0,49,brass,ink,1.8,31)
    oval(0,-4,45,paper,ink,1,28)
    oval(0,-3+(1-w.reserve)*10,43,blue,leaf,1,10+w.reserve*16)
    for(let i=0;i<4;i++)arc(0,-7,15+i*6,.27,2.1,'#a1cbbf',.68)
    if(w.stage==='silent') {
      poly([-13,-12,-13,-5,13,-5,13,-12],null,ink,2.4,false)
      arc(0,-11,6,PI+.44,TAU-.44,ink,1.2)
    }
    c.restore()
    if(w.act===3) {
      at(lever,w.recoil*sin(t*60))
      rect(-6,-12,12,91,ink,brass)
      line(0,1,0,w.house*76,'#70ccda',5)
      rect(-17,-5+w.house*76,34,10,gold,ink,1.4)
      c.restore()
    }
  }
  if(!s.sailed) {
    const x=mirror.x,y=mirror.y
    oval(x,y,50,brass,ink,1.7)
    oval(x,y,46,dark,gold,2)
    aperture(x,y,33+2*sin(t*2),t*.4,Math.min(.94,w.corners*.22),w.corners+2,blue)
    if(w.act===3 && s.awake) {
      const rise=clamp(s.wait/2+.24*s.strikes)
      oval(x,y-rise*59,14,'#121d24c9')
      poly([x-21,y+7,x-16,y-rise*44,x+13,y-rise*44,x+25,y+9],'#121d24cd')
      line(x,y-rise*37,s.strikes<2?wheel.x-55:lever.x,y+(s.strikes<2?60:-53+39*s.hand),'#121d24ad',9)
      if(s.strikes>=2 && w.house<1)glow(391,359,68,'#ffe58f9c')
    }
  }
  if(w.act===2 && !w.key.broken) {
    c.save();c.globalAlpha=1-w.key.turn;glow(984,298,58,'#ffc346cc');c.restore()
    at(key,w.key.turn*TAU+sin(t*52)*w.key.resist*.08)
    oval(0,0,26,blue,ink,2);ticks(0,0,25,32,gold)
    rect(-4,-59,8,65,gold,ink,1.5)
    rect(-4,-55,19,9,gold,ink,1.5)
    oval(0,0,13,gold,ink,2);oval(0,0,6,ink)
    c.restore()
  }
  const x=wheel.x,y=wheel.y
  stamp('rim',x-154,y-154,308,308,()=>{
  glow(x,y,153,'#f1bd62c2')
  oval(x,y+5,91,'#2f211ae0')
  oval(x,y,89,'#dfb975',ink,2)
  ticks(x,y,87,100,ink,9)
  })
  if(w.clock===1 || w.act===2)for(let j=0;j<4;j++)
    arc(x,y,101+j*3,-1.78+w.groove*1.6,-1.37+w.groove*1.6,ink,1.7)
  const angle=a.angle*1.39
  at(wheel,angle)
  c.drawImage(metal,-112,-112)
  c.restore()
  arc(x,y,104,-PI/2,-PI/2+a.D*TAU,brass,2)
  if(w.act===1&&!w.night) {
    const side=w.stage==='empty'?1:-1
    glow(x+side*79,y,45+10*cos(t*3),'#fff4b1f1')
    poly([x+side*71,y-7,x+side*83,y,x+side*71,y+7],null,ink,2.6,false)
  }
}
function tools(w,t) {
  if(w.act<4 && !w.dredge.progress) return
  const g=w.drag,s=w.dredge
  if(w.act===4 && w.openGift) {
    const p=g?.kind==='acid'?w.pointer:bottle
    at(p,-.31)
    rect(-7,-27,14,24,ivory,ink)
    rect(-9,-32,18,8,brass,ink)
    oval(0,9,20,w.drop?'#bbca8d':paper,ink,1.7,23)
    oval(0,13,16,w.drop?leaf:paper,brass,1,13)
    oval(-9,5,3,ivory,null,1,7)
    c.restore()
    if(g?.kind==='acid') {
      const id=meterAt(w.pointer)
      if(id)glow(p.x,p.y,67,'#ffec8099')
    }
  }
  if(w.clock===2 || w.act>=4) {
    c.save()
    c.setLineDash([6,5])
    c.beginPath();c.moveTo(692,37);c.bezierCurveTo(764,17,829,127,967,56)
    finish(null,blue,2);c.restore()
    for(let j=0;j<20;j++) {
      const x=750+j*11
      line(x,84-20*cos(j*.33),x+2,78-20*cos(j*.33),brass,1.8)
    }
    const length=s.progress*216
    line(750,64,750+length,64+length*.28,leaf,6)
    if(s.drop>0) {
      const p=1-s.drop/3
      oval(750+p*length,64+p*length*.28,4,light,blue)
    }
    if(w.free||w.stage==='dig'||s.progress) {
      const digging=g?.kind==='dig'
      const x=digging?g.x+g.dx:s.x,y=digging?g.y+g.dy:s.y
      if(w.free)glow(x,y,63+9*sin(t*2),'#ffdf67f2')
      c.save();c.translate(x,y);c.rotate(digging?Math.atan2(g.dy,g.dx):s.angle)
      rect(-12,-3,58,6,'#ad6831',ink,1.5)
      poly([-9,-13,-31,-10,-42,0,-31,10,-9,13],blue,ink,1.4)
      line(-38,0,-9,0,paper)
      oval(47,0,7,null,ink,4,10)
      c.restore()
    }
  }
}
function lines(w,t) {
  if(w.free)return
  const final=w.act===5
  for(let i=0;i<8;i++) {
    const r=w.ropes[i]
    if(r.cut || !(final||w.quiet||w.districts[i]?.tied)) continue
    const a=ropePoint(r,.12), b=ropePoint(r,.62)
    const on=w.selected===i||i===7&&w.stage==='last'
    const dx=r.x-a.x,dy=r.y-a.y,len=Math.hypot(dx,dy)
    const x=-dy/len,y=dx/len
    line(a.x,a.y,r.x,r.y,'#fff5d5a3',on?10:6)
    for(let j=0;j<9;j++) {
      const shift=(j-4)*(on?1:.52),color=j%2?on?gold:brass:ink
      const broken=r.progress*9>j+1
      const kx=b.x+x*shift,ky=b.y+y*shift
      const tremor=broken?sin(t*7+j)*6:0
      line(a.x+x*shift,a.y+y*shift,kx+(broken?13*y+x*tremor:0),ky-(broken?13*x-y*tremor:0),color,.92)
      line(r.x+x*shift,r.y+y*shift,kx-(broken?13*y:0),ky+(broken?13*x:0),color,.92)
    }
    if(final && !w.ropes.some(o=>o.cut) && (on || (i===0 && w.selected<0))) {
      oval(b.x,b.y,13,paper,brass)
      label('X',b.x,b.y+1,17)
    }
  }
}
function guide(w,t) {
  if(w.free)return
  const {a,b,tap,t:u}=gesture(w)
  if(!a)return
  if(tap && w.stage!=='shadow') {
    const pulse=.5+.5*sin(t*3)
    const r=w.stage==='bridge'?32:w.stage==='etch'?54:w.stage==='fill'||w.stage==='empty'?108:36
    arc(a.x,a.y,r+pulse*5,0,TAU,'#fff3b1dc',2)
    arc(a.x,a.y,r+2+pulse*5,0,TAU,brass,.94)
    if(b && w.idle>2 && !w.drag && w.act!==1) {
      const v=(t*.49)%1
      for(let j=0;j<7;j++){
        const f=Math.max(0,v-j*.039)
        oval(a.x+f*(b.x-a.x),a.y+f*(b.y-a.y),4-.42*j,light,brass,.7)
      }
    }
  }
  if(w.help>0) {
    const p=b||a
    c.save();c.globalAlpha=.6
    c.translate(a.x+u*(p.x-a.x),a.y+u*(p.y-a.y))
    c.rotate(-.43)
    poly([0,5,0,32,-10,21,-15,24,-3,50,17,56,30,40,31,21,24,18,21,27,19,13,12,12,9,23,7,3,3,0],ink,ivory,2)
    c.restore()
  }
}
function inkLayer(w) {
  const final=c
  const opacity=Math.round(48*clamp(1-.68*w.level-.48*w.silt)) / 48
  if(lastOpacity!==opacity || lastWall!==w.dissolved.wall || lastFrame!==w.dissolved.frame) {
    lastOpacity=opacity
    lastWall=w.dissolved.wall
    lastFrame=w.dissolved.frame
    c=wash.getContext('2d')
    c.drawImage(linen,0,0)
    c.globalAlpha=opacity
    c.drawImage(stone,0,0)
    c.globalAlpha=1
    if(lastWall) {
      for(const x of [541,692])c.drawImage(linen,x,206,19,294,x,206,19,294)
    }
    if(!lastFrame)c.drawImage(border,0,0)
    c=final
  }
  c.drawImage(wash,0,0)
}
function weatherLayer(w) {
  if(!(w.pressure||w.silt||w.flood))return
  const final=c
  c=weather.getContext('2d')
  c.clearRect(0,0,1280,720)
  if(w.pressure>0)for(let i=0;i<64;i++){
    const r=96+(1-w.pressure)*(20+i*3)
    oval(wheel.x+cos(i*59)*r,wheel.y+sin(i*59)*r,(1+i%6)*w.pressure,ink)
  }
  if(w.silt>0) {
    c.globalAlpha=w.silt*.85
    rect(0,0,1280,720,'#888378')
    for(let i=0;i<93;i++) {
      const x=i*83%1275,y=i*173%720
      poly([x,y,x+31,y-13,x+55,y,x+122,y-35],null,'#433c35',1,false)
    }
    c.globalAlpha=1
  }
  if(w.flood) {
    c.globalCompositeOperation='destination-out'
    c.globalAlpha=w.flood
    rect(0,0,1280,720,ink)
    c.globalCompositeOperation='source-over'
    c.globalAlpha=1
  }
  c=final
  c.drawImage(weather,0,0)
}
function lens(w,t) {
  if(w.act!==1||!w.night)return
  const p=w.pointer
  c.save()
  const a=Math.atan2(p.y-lamp.y,p.x-lamp.x),r=distance(p,lamp)+100
  const beam=.145+clamp(p.speed/80)*.54
  c.beginPath();c.rect(0,0,1280,720)
  c.moveTo(lamp.x,lamp.y);c.arc(lamp.x,lamp.y,r,a-beam,a+beam);c.closePath()
  c.clip('evenodd')
  c.globalAlpha=clamp(w.nightAge)
  c.drawImage(night,0,0)
  c.restore()
  c.save()
  c.beginPath();c.moveTo(lamp.x,lamp.y);c.arc(lamp.x,lamp.y,r,a-beam,a+beam);c.closePath()
  c.clip()
  c.globalCompositeOperation=w.lens==='gold'?'screen':'difference'
  rect(0,0,1280,720,w.lens==='gold'?'#ffbf476e':'#d7f0fae0')
  c.restore()
  glow(p.x,p.y,85+4*sin(t*4),w.lens==='gold'?'#ffd14dac':'#a6e2fcaf')
}
export function render(ctx,w,alpha=0) {
  if(!linen)setup()
  c=ctx
  const t=w.elapsed+alpha/60
  inkLayer(w)
  water(w,t)
  weatherLayer(w)
  bridge(w,t)
  fleet(w,t)
  lens(w,t)
  if(w.quiet)rect(0,0,1280,720,'#152c4169')
  districts(w,t)
  if(!w.free)instruments(w,t)
  station(w,t)
  tools(w,t)
  if(w.dissolved.frame) {
    if(w.free && w.freedom<4) {
      c.globalAlpha=1-w.freedom/4
      c.drawImage(border,0,0)
      c.globalAlpha=w.freedom/4
    }
    frame(w)
    c.globalAlpha=1
  }
  for(const s of w.seams)crack(s.x,s.y,s.x*.02)
  lines(w,t)
  if(w.drag?.kind==='gift'&&!w.quiet)line(basin.x,basin.y,w.pointer.x,w.pointer.y,blue,4)
  guide(w,t)
  if(w.flood>0) {
    c.globalAlpha=w.flood
    rect(0,0,1280,720,'#ffefbc')
    glow(635,(1-w.flood)*820,475,'#fffef7ff')
    c.globalAlpha=1
  }
}
