// A three-print exhibition of local views. Every line in the collection
// is drawn in the same offline canvas as the rest of the city signage.
import {drawOnce,decalText,seeded,PI,TAU} from '../../library/kit.js'
const {min,max,sin,cos,abs}=Math
const night='#122143',paper='#fff2d5',snow='#fff9f2',pearl='#f1ecda',gold='#ffba48',
   ink='#10375b',rust='#ba4237',aqua='#3af1de',verm='#fb5b39',mint='#a8ebcd'
export const prints=[
 {id:0,x:230,z:-420.433,label:'海风到站',sub:'THE NOON TRAIN',note:'云湾线穿过花树，正午的车窗映着海。'},
 {id:1,x:217.421,z:-420.433,label:'旧港余焰',sub:'THE LAST FURNACE',note:'最后一炉钢水冷却，桁架上的夕阳还未熄灭。'},
 {id:2,x:194.6,z:-420.433,label:'潮汐刻度',sub:'AFTER THE TIDE',note:'晚班船离岸，灯影在两道水纹之间合拢。'}
]
export function artwork(index){
 return drawOnce('estuary.museum.print.'+index,1280,744,(g,W,H)=>{
   const random=seeded(7228+index*287)
   g.lineJoin='round';g.lineCap='round'
   const box=(x,y,w,h,c,r=0)=>{
      g.fillStyle=c
      if(!r){g.fillRect(x,y,w,h);return}
      g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
   }
   const plane=(p,c)=>{
      g.fillStyle=c;g.beginPath();g.moveTo(...p[0])
      for(let j=1;j<p.length;j++)g.lineTo(...p[j])
      g.closePath();g.fill()
   }
   const stroke=(pts,c,r)=>{
      g.strokeStyle=c;g.lineWidth=r;g.beginPath()
      for(const v of pts)g.lineTo(...v)
      g.stroke()
   }
   const path=(d,c,r=0)=>{
      if(r===0){g.fillStyle=c;g.fill(new Path2D(d))}
      else{g.lineWidth=r;g.strokeStyle=c;g.stroke(new Path2D(d))}
   }
   const circle=(x,y,r,c)=>{
      g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
   }
   const up=(y,Y,...stops)=>{
      const p=g.createLinearGradient(0,y,0,Y)
      stops.forEach((s,j)=>p.addColorStop(j/(stops.length-1),s))
      return p
   }
   const peak=(y,h,c,phase)=>{
      const pts=[[-10,H+14]]
      for(let x=-10;x<1300;x+=21){
         const a=x*.004+phase,v=.5+.28*sin(a)+.112*sin(a*3.7)+.076*cos(9.45*a)+.021*sin(34*a)
         pts.push([x,y-v*h+2*random()])
      }
      pts.push([1310,H+14]);plane(pts,c)
   }
   const blocks=(start,end,y,range,face,wall,pane)=>{
      for(let x=start;x<end;){
         const w=16+44*random(),h=12+random()**2*range
         box(x,y-h,w,h,face);box(x+w*.64,y-h,w*.38,h,wall)
         if(h>85){box(x+5,y-h-7,w*.617,12,face);box(x+6,y-h-24,2,26,pane)}
         for(let u=4;u<w*.64-4;u+=8){
           for(let v=6;v<h-3;v+=9)if(random()<.564)box(x+u,y-h+v,4,5,pane)
         }
         x+=w+random()*7
      }
   }
   const reflection=(top,x,c,s)=>{
      for(let j=0;j<235;j++){
         const t=random(),w=2+random()*s*(.1+t)
         const X=x+(random()-.5)*(.27+t)*s*1.479
         box(X-w*.5,top+t*(H-top),w,1.24+random()*3.91,c)
      }
   }
   function seas(y,c,s){
     box(0,y,W,H-y,c)
     for(let i=0;i<452;i++){
        const x=random()*1326-10,k=random()
        box(x,y+(H-y)*k,6+random()*(18+41*k),.74+random()*3.21,s)
     }
   }
   if(index===0){
      box(0,0,W,H,up(0,538,'#0086d5','#55d5fa','#d9f7e2'))
      circle(844,169,120,paper)
      for(let i=0;i<14;i++){
         const x=random()*1340,y=33+random()*264,r=random()*51+21
         for(let j=0;j<10;j++)circle(x+j*r*.483,y+sin(j*.854)*r*.299,r*random()*.781,j%2?snow:pearl)
         box(x,y+3,r*4,r*.21,snow)
      }
      peak(519,203,'#709ac2',4.82);peak(506,142,'#4178a1',.54)
      blocks(-20,1280,494,161,'#a6c2bd','#446f89',paper)
      seas(481,up(492,H,'#2aaed4','#0a6992'),'#70efef91')
      reflection(487,824,'#f1f6c8d3',202)
      // Viaduct and train follow the same shallow tangent.
      g.save();g.translate(-8,455);g.rotate(-.064)
      for(let j=0;j<6;j++){
         const x=34+277*j
         plane([[x-61,38],[x+64,38],[x+24,109],[x+19,205],[x-19,205],[x-23,109]],paper)
         plane([[x+6,42],[x+55,44],[x+23,112],[x+19,205],[x+7,205]],ink)
      }
      box(-40,0,1460,35,ink);box(-40,-6,1460,8,mint);box(-40,12,1460,17,paper)
      for(let i=0;i<4;i++){
         const x=120+i*249
         box(x,-126,243,123,paper,23)
         box(x,-106,243,63,ink,14)
         box(x,-32,243,11,'#02bcb8')
         for(let j=0;j<6;j++){
           box(x+9+j*38,-97,33,45,j===1||j===4?'#647c9d':'#3fa9ce',6)
           box(x+9+j*38,-95,27,7,'#c1ffed')
           box(x+17+j*38,-80,15,20,ink,9)
           box(x+16+j*38,-68,18,17,ink,6)
         }
      }
      path('M1086 -125 Q1153 -127 1191 -49 L1175 -5 H1089Z',paper)
      path('M1087 -103 H1153 L1181 -49 H1085Z',night)
      box(1124,-34,44,7,verm)
      g.restore()
      // Branches arch from opposite corners of the print.
      for(let c=0;c<2;c++){
        g.save()
        if(c){g.translate(1280,0);g.scale(-.59,.77)}
        path('M-34 714Q20 306 165 174Q306 74 716 61Q323 52 185 124Q104 144 54 207L127 11H78Q-46 298 -51 418Z',ink)
        for(let k=0;k<19;k++){
           const x=random()*645,y=74+107*random()-x*.169,r=34+71*random()
           for(let j=0;j<32;j++){
              const a=random()*TAU,u=random()*r
              circle(x+u*cos(a),y+u*sin(a),random()*16+5,j%3===1?paper:j%2?'#f89fb8':'#f875a4')
           }
        }
        g.restore()
      }
      for(let j=0;j<143;j++){
         const x=random()*W,y=random()*H
         plane([[x,y],[x+11,y-7],[x+9,y],[x-3,y+3]],j%2?paper:'#ffb9c9')
      }
   }else if(index===1){
      box(0,0,W,H,up(0,602,'#9f2957',verm,'#ffaf46',paper))
      circle(640,322,244,'#ffce4a')
      circle(640,322,209,paper)
      peak(552,302,'#dd6758',1.06)
      peak(562,199,'#8a3d61',2.86)
      blocks(-26,1310,548,103,'#713456','#552c50','#f27b59')
      for(const x of [59,87,906,990,1219]){
         const y=115+165*random()
         plane([[x-29,512],[x-12,y],[x+14,y],[x+35,512]],rust)
         box(x-31,y,60,17,night)
         for(let j=0;j<8;j++)box(x-21,y+22+j*38,41,4,night)
         box(x+1,y+16,9,378,'#6f264a')
      }
      for(let i=0;i<2;i++){
        const c=i===1?night:'#4a2854'
        g.save()
        if(i===0){g.translate(1228,96);g.scale(-.842,.817)}
        const A=[144,490],B=[296,81],C=[771,255],D=[333,298]
        stroke([A,B,D,A],c,26)
        stroke([[176,479],[311,299],[443,503]],c,43)
        stroke([[68,219],B,C],c,9)
        stroke([[43,297],[817,246],[813,277],[46,336],[43,297]],c,11)
        for(let j=0;j<28;j++){
           const x=48+j*27,h=294-x*.065
           stroke([[x,h+36],[x+14,h],[x+27,h+31]],c,4)
        }
        box(115,212,198,108,c);box(247,227,39,37,paper)
        for(let j=0;j<2;j++)box(771+j*35,266,4,153,c)
        box(746,397,84,25,c)
        box(736,422,103,48,c)
        g.restore()
      }
      path('M-20 491 L546 464L898 493H1310V581H-20Z',night)
      seas(548,up(549,H,'#923d59','#28224b'),'#f3765a81')
      reflection(548,627,'#ffb448c4',176)
      for(let j=0;j<31;j++){
         const x=480+random()*644,y=random()*288
         stroke([[x,y],[x+13,y+7],[x+23,y-2]],night,2)
      }
   }else{
      box(0,0,W,H,up(0,502,'#090e37','#1d3d84','#ff9397'))
      for(let j=0;j<326;j++)circle(random()*W,random()*371,.617+random()*2.126,j%2?paper:mint)
      circle(493,177,105,'#ffeead')
      circle(441,155,104,'#203172')
      peak(471,192,'#34356b',1.89)
      blocks(0,890,472,88,'#2a3366',night,'#fbb97e')
      peak(514,73,night,4.871)
      seas(506,up(508,H,'#27589b','#10224e'),'#4be5fe78')
      reflection(502,492,'#ffdda794',153)
      // A revolving lens, cliff and the survey boat leaving the breakwater.
      plane([[968,464],[997,171],[1040,171],[1077,449]],paper)
      for(let i=0;i<3;i++)box(978-i*5,214+i*84,75+i*10,38,verm)
      box(967,158,103,33,night)
      box(984,119,69,38,paper)
      plane([[967,119],[1019,86],[1074,119]],night)
      plane([[968,133],[0,61],[0,264],[975,147]],'#fff2c53c')
      path('M1290 347Q1088 403 936 445L854 527L1280 568Z',night)
      path('M860 416H935V465L808 482H708L740 414Z',paper)
      path('M681 457L949 444L896 489H733Z',ink)
      box(765,419,157,18,night);box(814,384,12,42,paper)
      path('M956 439L1177 499L1161 544L744 491Z',night)
      for(let i=0;i<16;i++)box(192+i*24,530+i*3+random()*21,60+random()*145,4,aqua)
      for(let k=0;k<6;k++){
        const x=-32+k*48,y=221+k*47
        path('M'+x+' '+y+'q187 29 338 147t536 101',k%3?'#5cc6d8':'#fff4d7',3)
      }
   }
   // Registration marks and a light layer of screen-print grain.
   for(let i=0;i<3814;i++){
      const x=random()*W,y=random()*H
      box(x,y,.372+random()*4.3,1.325,i%3?'#ffffff37':'#23194738')
   }
   g.strokeStyle=paper;g.lineWidth=4;g.strokeRect(18,18,W-36,H-36)
   box(44,H-85,263,42,night)
   decalText(g,'BX     /    0'+(index+1)+'      WHITE  TIDE',174,H-61,18,paper,226,690,'Arial')
 },{bright:1.148})
}
