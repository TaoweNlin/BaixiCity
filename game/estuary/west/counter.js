// The ten canopies have permanent display cases, individually stocked on
// both aisles. For the middle distance only the product colour blocks survive.
import {CylinderGeometry,LatheGeometry,SphereGeometry,Vector2} from 'three'
import {pi,tau,signs,white,pale,porcelain,steel,ink,carbon,foam,blue,deep,honey,cedar,
 turquoise,orange,lemon,rose,pink} from './envelope.js'
import {board} from './art.js'

const round=new SphereGeometry(.5,7,4)
const tin=new CylinderGeometry(.5,.48,1,7)
const bottle=new LatheGeometry([[.065,.002],[.067,.188],[.031,.231],[.031,.29],[.0001,.29]].map(q=>new Vector2(...q)),7)
const ice=0xb4e4f1,nori=0x224438,celery=0x71b747,pastry=0xe68e38
const notes=[
 [0x258fbf,0x71b7c0,0x757aae],[0xaece19,0xff8b54,0x32dbbb],
 [0xff9522,0xf95e18,0xffbd96],[0xf7c197,0xffd784,0x383568],
 [0xc77639,0xf2a851,0xe1a85a],[0x608437,0x976e33,0xc3d266],
 [0xe43e67,0xff8ec5,0xffea98],[0xf3f4ef,0xffced4,0xfce3b6],
 [0xf887ab,0xffefda,0x94f5d7],[0x7187f0,0x69e4c9,0xef8576]
]
function enamel(b,x,y,z,w,d,edge,tone){
 b.box(x,y,z,w,.078,d,edge,'paint')
 b.box(x,y+.048,z,w-.045,.042,d-.05,tone,'coat')
 for(const s of signs)b.box(x+s*w*.48,y+.068,z,.022,.129,d-.01,edge,'paint')
}
function carafe(b,x,z,c,i){
 b.put(bottle,x,0,z,1,1,1,c,'glass')
 b.box(x,.127,z+.056,.098,.087,.027,pale,'paint')
 b.box(x,.127,z+.071,.066,.038,.014,c,'paint')
 b.put(tin,x,.287,z,.071,.035,.071,i%2?c:white,'coat')
}
function icedFish(a,m,c){
 for(let k=0;k<3;k++){
    const p=a.at(.227*(k-1),-.004,0,-.27)
    p.put(round,0,.076,0,.136,.111,.338,c,'coat')
    p.put('globe',0,.044,.017,.139,.105,.295,ice,'paint')
    for(const s of signs)p.put('globe',s*.042,.075,-.173,.086,.031,.142,c,'metal',0,-s*.427)
    p.put('globe',.032,.101,.087,.029,.021,.032,ink,'paint')
 }
}
function softDrink(a,m,c){
 for(const s of signs)for(let j=-1;j<=1;j++)carafe(a,.208*j,.104*s,c,m+j)
}
function peaches(a,m,c){
 for(const side of signs)for(let j=-1;j<=1;j++){
     const b=a.at(.192*j,.079,.101*side)
     b.put('globe',0,0,0,.219,.183,.204,c,'coat')
     b.put('globe',.022,.083,0,.11,.032,.048,celery,'green',-.1,j*.5,.31)
 }
 for(let i=0;i<2;i++)a.put('globe',(i-.5)*.194,.198,0,.207,.18,.19,c,'paint')
}
function scallops(a,m,c){
 for(let j=-1;j<=1;j++){
    const b=a.at(j*.209,.024,0,.17*j)
    for(const s of signs){
      b.put('globe',0,.064,.114*s,.184,.069,.212,c,'coat')
      b.put('globe',0,.122,.112*s,.173,.035,.178,m===2?0x6361b5:white,'coat',.56*s)
      b.put('globe',0,.146,.077*s,.089,.068,.083,0xff9152,'paint')
    }
 }
}
function bakery(a,m,c){
 for(let k=0;k<3;k++){
    const p=a.at((k-1)*.203,.066,0,.09)
    p.put(round,0,0,0,.165,.154,.394,c,'paint')
    for(let j=-1;j<=1;j++)p.put('globe',0,.068-.012*Math.abs(j),j*.091,.145,.036,.033,0xffdf97,'paint',0,-.31)
 }
}
function tins(a,m,c){
 for(const s of signs)for(let j=-1;j<=1;j++){
    const x=.21*j,z=.093*s
    a.put(tin,x,.09,z,.146,.177,.146,j?c:pale,'metal')
    a.box(x,.119,z+.062,.111,.048,.022,j?pale:c,'paint')
    a.put(tin,x,.184,z,.155,.034,.155,c,'coat')
 }
 a.put(tin,-.101,.281,0,.153,.172,.153,c,'paint')
 a.put(tin,-.101,.374,0,.159,.026,.159,lemon,'metal')
}
function flowers(a,m,c){
 for(const side of signs){
    const b=a.at(side*.168,0,0)
    b.put(tin,0,.108,0,.26,.217,.26,side===1?steel:pale,'coat')
    for(let k=0;k<6;k++){
       const x=.167*Math.cos(tau*k/6),z=.142*Math.sin(tau*k/6),h=.396+.036*(k%3)
       b.line([x*.26,.167,z*.26],[x,h,z],.008,celery,'green',true)
       b.put('globe',x*.724,.321,z*.671,.083,.18,.056,celery,'green',0,pi*k/3,-.714)
       b.put('globe',x,h,z,.153,.151,.136,k===2?white:c,'canvas')
       b.put('globe',x,h+.071,z,.059,.034,.058,lemon,'paint')
    }
    b.put('globe',0,.504,0,.203,.16,.189,c,'canvas')
 }
}
function rice(a,m,c){
 for(const s of signs)for(let j=-1;j<=1;j++){
    const b=a.at(.212*j,.072,.105*s)
    b.put('globe',0,0,0,.19,.167,.137,c,'concrete')
    b.box(0,-.014,0,.082,.093,.137,nori,'canvas')
    b.put('globe',0,.078,0,.059,.042,.069,m===1?rose:orange,'paint')
 }
}
function gelato(a,m,c){
 for(let j=0;j<3;j++){
    const x=.216*(j-1),z=(j-1)*.045
    a.put(tin,x,.078,z,.194,.152,.194,pale,'paint')
    a.box(x,.12,z+.092,.149,.042,.019,c,'coat')
    a.put(round,x,.17,z,.203,.18,.204,c,'paint')
    a.put('globe',x+.042,.257,z,.065,.065,.071,rose,'paint')
    a.box(x-.077,.276,z-.069,.021,.226,.04,honey,'wood',0,.21)
 }
}
function postcards(b,m,c){
 b.box(0,.121,-.06,.69,.283,.089,honey,'wood',0,0,-.27)
 for(let k=0;k<4;k++){
    const x=(k-1.5)*.164
    b.box(x,.144,-.003,.15,.248,.021,pale,'paper',0,0,-.27)
    b.box(x,.163,.002,.132,.179,.044,k%2?c:blue,'paint',0,0,-.27)
    b.put('globe',x,.17,.027,.081,.087,.022,k%2?pale:lemon,'paint')
 }
 b.box(0,.044,.066,.69,.073,.054,cedar,'wood')
}
const recipes=[icedFish,softDrink,peaches,scallops,bakery,tins,flowers,rice,gelato,postcards]

export function frontCase(p,i,lod,base,trim,night=false){
 p.box(0,.514,1.143,3.106,.835,.826,base,'paint')
 p.box(0,.978,1.151,3.241,.132,.945,honey,'wood')
 if(lod===2)return
 p.box(0,.186,1.511,3.18,.179,.168,ink,'metal')
 p.box(0,.714,1.564,3.032,.051,.041,trim,'paint')
 p.box(0,.871,1.583,3.046,.046,.032,pale,'lit')
 for(const s of signs)p.box(s*1.486,.571,1.564,.092,.654,.088,pale,'metal')
 if(!lod){
   for(let j=-5;j<=5;j++)p.box(j*.239,.471,1.562,.103,.361,.042,j%2?trim:base,'paint')
   p.box(0,.492,1.613,1.765,.352,.054,white,'paint')
   board(p,'k'+i,0,.492,1.648,1.702,.321)
   for(let k=0;k<3;k++){
      const n=night?2-k:k
      const tray=p.at((k-1)*.764,1.081,1.236)
      enamel(tray,0,0,0,.724,.561,i===4?cedar:steel,i===0||i===3?ice:pale)
      if(night&&k===1){
         if(i%2===0)softDrink(tray.at(0,.068,0),n,notes[i][0])
         else tins(tray.at(0,.068,0),n,notes[i][1])
      }else recipes[i](tray.at(0,.068,0),n,notes[i][n])
      tray.box(.173,.123,.247,.181,.076,.019,pale,'paint',0,0,-.174)
      tray.box(.168,.129,.258,.111,.023,.012,base,'paint')
   }
   const pad=p.at(1.375,1.043,1.313,-.21)
   pad.box(0,.056,0,.236,.112,.277,carbon,'paint')
   pad.box(0,.211,0,.226,.209,.047,ink,'rubber',0,0,-.44)
   pad.box(0,.216,.031,.189,.136,.018,foam,'lit',0,0,-.44)
   pad.box(0,.224,.043,.116,.027,.011,blue,'paint',0,0,-.44)
   p.box(-1.306,1.163,1.112,.217,.249,.255,porcelain,'paint')
   for(let t=0;t<5;t++)p.box(-1.386+.036*t,1.364,1.114,.015,.247,.022,t%2?lemon:base,'paint',0,.057*t-.101)
 }else{
   for(let t=0;t<3;t++)p.box((t-1)*.761,1.186,1.178,.686,.272,.441,notes[i][t],'paint')
 }
}
