import {drawOnce,decalText,PI,TAU,seeded} from '../../library/kit.js'
import {bench,bin,trafficLight} from '../../library/street.js'
import {flag} from '../pennant.js'
import {railLine} from '../track.js'
const dark=0x283b54,gun=0x5c7385,white=0xf1f5f4,alu=0xb6cad7,hot=0xffb749,red=0xfe5656
const hues={
 '浅坂郊野':[0x419877,3,0xffe9b4,'ASAKA'], '白鹭北岸':[0x217ad4,0,0xd4faff,'HERON'],
 '云港北岸':[0x138599,4,0xc9efff,'YUNGANG'], '白帆海岸':[0x168aa4,2,0xffdea3,'WHITE SAIL'],
 '霓湾':[0xff7b27,5,0xffdfad,'NEON BAY'], '东屿':[0xef5780,1,0xffe4c1,'EAST ISLE'],
 '旧港船坞':[0xe29233,2,0xffdb96,'OLD PORT']
}
const tags={1:'R 01',2:'R 02',3:'A 03',4:'A 04',5:'N 05',6:'S 05',7:'N 06',8:'S 06',9:'N 07',10:'S 07',11:'N 08',12:'S 08'}
export function palette(x,z){
 const area=z<-392?x< -288?'浅坂郊野':x<545?'白鹭北岸':'云港北岸':x< -236?'白帆海岸':x>576?'旧港船坞':x>210?'东屿':'霓湾'
 const [ink,theme,color,english]=hues[area]
 return {area,ink,theme,color,english}
}
function enamel(road,style){
 const no=Number(road.id?.slice(1)||1)
 return drawOnce('街名牌 · '+road.name,768,205,(c,w,h)=>{
    c.fillStyle='#193248';c.fillRect(0,0,w,h)
    c.fillStyle='#'+style.ink.toString(16).padStart(6,'0')
    c.fillRect(7,7,164,h-14);c.fillRect(170,h-17,w-177,10)
    c.lineCap='round'
    c.fillStyle='#fff'
    c.beginPath();c.arc(86,71,34,0,TAU);c.fill()
    c.fillStyle='#193248';c.beginPath();c.arc(86,71,23,0,TAU);c.fill()
    c.fillStyle='#fff'
    c.beginPath();c.moveTo(86,44);c.lineTo(77,82);c.lineTo(86,70);c.lineTo(96,83);c.fill()
    decalText(c,tags[no]||'B '+String(no).padStart(2,'0'),88,145,42,'#fff',136,920,'Arial')
    decalText(c,road.name,464,82,90,'#f7ffff',523,930)
    decalText(c,style.area+'     /     '+style.english,461,153,28,'#b9edff',501,740,'Arial')
 },{bright:1.141})
}
function routeSign(q,road,style,y=2.74,w=2.183){
 const p=q.at(0,y,0)
 p.box(0,0,0,w+.044,w*.292,.12,dark,'metal')
 const m=enamel(road,style)
 for(const j of [-1,1])p.plane(0,0,j*.068,w,w*.267,0xffffff,m,j>0?0:PI)
 for(const sign of [-1,1]){
    p.box(sign*w*.443,w*.157,0,.083,.039,.126,alu,'metal')
    p.box(sign*w*.443,-w*.157,0,.083,.039,.126,alu,'metal')
 }
}
function sign(b,model,lod){
 const {style,road}=model
 b.rod(0,1.601,0,.062,3.285,dark,'metal')
 b.rod(0,.271,0,.131,.542,gun,'metal')
 b.rod(0,3.211,0,.091,.131,alu,'metal')
 if(lod<2){
   routeSign(b.at(0,0,0),road,style)
   b.box(0,2.133,0,1.283,.306,.092,style.ink,'paint')
   for(const sign of [-1,1])b.box(.473,2.132+.05*sign,.047,.147,.042,.049,white,'lit',0,-.629*sign)
 }
}
function lamp(b,model,lod){
 const {style,seed,height:H,wide}=model,R=seeded(seed)
 const sea=style.area==='白帆海岸'||style.area==='霓湾',old=style.area==='旧港船坞'||style.area==='云港北岸'
 const reach=wide?2.462:1.427
 if(lod===2){
    b.box(0,H*.485,0,.142,H*.984,.142,gun,'metal')
    b.box(0,H-.082,reach*.57,.139,.118,reach*1.212,gun,'metal',0,0,-.147)
    b.box(0,H-.035,reach,.287,.082,1.032,style.color,'lit')
    return
 }
 b.rod(0,H*.473,0,.076,H*.973,dark,'metal')
 b.rod(0,1.061,0,.105,2.338,gun,'metal')
 b.rod(0,.361,0,.159,.732,dark,'coat')
 b.rod(0,.093,0,.227,.183,0x9cabb7,'stone')
 b.rod(0,.76,0,.151,.083,style.ink,'lit')
 b.rod(0,2.239,0,.113,.067,style.ink,'coat')
 const a=b.at(0,H-.436,0)
 if(old){
   a.line([0,-.714,0],[0,.097,1.318],.056,alu,'metal',true)
   a.box(0,.228,reach*.5,.135,.158,reach+.208,dark,'metal',0,0,-.136)
   a.box(0,.456,.18,.287,.281,.576,style.ink,'paint')
 }else{
   const m=sea?5:3
   for(let i=0;i<m;i++){
      const p=u=>[0,.4-.763*(1-u)**2,reach*u]
      a.line(p(i/m),p((i+1)/m),.061,gun,'metal')
   }
   a.rod(0,.022,0,.098,.573,style.ink,'coat')
 }
 a.put('ball',0,.378,reach,.497,.182,1.257,white,'coat')
 a.put('ball',0,.306,reach,.462,.119,1.156,style.color,'lit')
 if(seed%3===0&&H>5.4){
   const f=b.at(0,H-2.146,0,PI*.5)
   flag(f,.582,0,0,.884,2.097,style.theme)
   for(const s of [-1,1])f.box(.533,s*1.084,0,1.11,.045,.05,alu,'metal')
 }
 if(!lod){
   for(let i=0;i<4;i++)b.rod(.172*Math.sin(i*PI/2),.194,.172*Math.cos(i*PI/2),.023,.037,dark,'metal')
   for(let j=0;j<4;j++)a.box(0,.456,reach-.284+j*.139,.289,.029,.038,gun,'metal')
   const p=b.at(0,1.614,.098)
   p.box(0,0,0,.113,.269,.035,0xe1e9eb,'paint')
   p.box(0,0,.017,.065,.111,.017,0x152435,'metal')
   if(wide&&seed%3){
      const s=b.at(0,H-.53,0,PI)
      s.box(0,.153,.357,.063,.089,.887,gun,'metal',0,0,-.376)
      s.box(0,.247,.739,.219,.077,.61,style.color,'lit')
   }
 }
}
function bicycle(q,color,lod){
 for(const sign of [-1,1]){
    const x=sign*.534
    q.put('ring',x,.333,0,.663,.663,.919,dark,'rubber')
    q.put('ring',x,.333,0,.613,.613,.434,alu,'metal')
    if(lod===0){
       for(let j=0;j<8;j++)q.box(x,.333,0,.013,.586,.013,alu,'metal',0,j*PI/8)
       q.rod(x,.333,0,.043,.168,dark,'metal',PI*.5)
    }
 }
 const A=[-.538,.331,0],C=[-.064,.302,0],D=[-.176,.779,0],E=[.377,.722,0],F=[.535,.33,0]
 for(const [from,to]of [[A,C],[A,D],[C,D],[D,E],[E,C],[E,F]])q.line(from,to,.027,color,'paint')
 q.line(E,[.313,1.004,0],.025,gun,'metal')
 q.box(.311,1.009,0,.058,.052,.566,dark,'metal')
 q.box(-.167,.798,0,.309,.076,.171,dark,'rubber')
 q.box(-.532,.751,0,.422,.054,.233,gun,'metal')
 q.box(.517,.846,0,.234,.236,.331,color,'grate')
 if(!lod){
    q.rod(-.065,.302,0,.116,.071,gun,'metal',PI*.5)
    for(const s of [-1,1])q.box(-.059+.11*s,.302+.092*s,.107*s,.134,.037,.13,dark,'rubber')
    q.put('ball',.442,.686,0,.134,.117,.121,0xffe3a5,'lit')
    q.box(-.721,.661,0,.038,.112,.091,0xff4833,'lit')
 }
}
export function cycleRack(b,model,lod){
 if(lod===2){b.box(0,.371,0,1.927,.743,.528,0x2d4760,'grate');return}
 const r=seeded(model.seed)
 for(const x of [-.776,0,.776]){
   for(const d of [-.263,.263])b.rod(x,.341,d,.027,.685,alu,'metal')
   b.rod(x,.683,0,.027,.573,alu,'metal',PI*.5)
 }
 const paint=r.pick([0x1491d9,0xff7442,0x00d5bd,0xffcd37])
 bicycle(b.at(-.097,0,-.191,0),paint,lod)
 if(r()<.636)bicycle(b.at(.131,0,.271,PI),model.style.ink,lod)
}
function planter(b,model,lod){
 const {width,seed,style}=model
 const r=seeded(seed),base=seed%2?0xe6e7dc:0x7b8ba0
 b.box(0,.239,0,width,.485,.813,base,'stone')
 b.box(0,.439,0,width+.08,.124,.891,0xf7f0db,'stone')
 const n=Math.max(3,Math.round(width/.63))
 const L=width/n
 for(let j=0;j<n;j++){
    const x=L*(j+.5)-width*.5
    const tint=r.pick([0x629b43,0x418743,0x56965a,0x81b24e])
    b.put(lod===2?'globe':'frond',x,.632,0,L*1.528,.621+.212*r(),.896,tint,'green',0,r()*PI)
    if(lod)continue
    for(let k=0;k<5;k++){
       const X=x+(r()-.5)*L,Z=(r()-.5)*.661,dy=.861+.117*r()
       const pigment=r.pick([0xffb82e,0xf37965,0xff6e9a,0xffedd5,0xfff5d6])
       b.put('frond',X,dy,Z,.226,.123,.277,pigment,'coat',0,r()*PI,.35)
       b.put('globe',X,dy+.061,Z,.066,.044,.069,hot,'lit')
    }
 }
 if(!lod)b.box(0,.123,.421,width-.141,.045,.028,style.ink,'paint')
}
function cabinet(q,model,lod){
 q.box(0,.734,0,1.039,1.457,.563,0x62909c,'ribs')
 q.box(0,1.504,0,1.151,.117,.677,0x334d66,'metal')
 if(lod===2)return
 for(const side of [-1,1]){
    q.box(side*.239,.781,.296,.446,1.285,.041,0x98b4bb,'metal')
    q.box(side*.065,.815,.333,.032,.21,.044,dark,'metal')
    for(let i=0;i<5;i++)q.box(side*.241,.264+.045*i,.329,.351,.016,.029,gun,'metal')
 }
 q.box(.231,1.115,.332,.269,.164,.058,0xfaba26,'paint')
 q.box(.223,1.122,.366,.042,.121,.016,dark,'metal',0,-.461)
}
export function fixture(b,m,lod){
 const q=b.at(m.x,m.y,m.z,m.yaw)
 switch(m.kind){
   case 'light':return lamp(q,m,lod)
   case 'sign':return sign(q,m,lod)
   case 'signal':{
      if(lod===2){
         q.box(0,2.311,0,.166,4.755,.163,dark,'metal')
         q.box(1.791,4.531,.082,2.039,.458,.226,dark,'metal')
         return
      }
      trafficLight(q,{axis:m.axis})
      if(!lod){
         routeSign(q.at(3.903,0,.097),m.road,m.style,4.598,1.906)
         q.box(2.644,4.473,0,4.147,.086,.146,gun,'metal')
         q.box(0,2.813,.111,.164,.512,.078,hot,'paint')
      }
      return
   }
   case 'bench':{
     if(lod===2)return q.box(0,.387,0,2.041,.544,.542,m.seed%2?0xc37e47:0x9f684b,'wood')
     return bench(q,{shade:m.seed%3,interact:false})
   }
   case 'cabinet':return cabinet(q,m,lod)
   case 'bin':return lod===2?q.box(0,.51,0,.578,.893,.527,gun,'metal'):bin(q)
   case 'rack':return cycleRack(q,m,lod)
   case 'hedge':case 'pot':return planter(q,m,lod)
 }
}
