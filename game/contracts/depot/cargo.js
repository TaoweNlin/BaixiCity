import {rng} from '@arcforge2/core'
import {both,PI,bolt,ink,iron,graphite,alloy,enamel,steel,orange,teal,gold,
  rubber} from '../craft/assembly.js'
const colors=[0x2e4056,0x527184,0xcd5521,0x3d546f,0xf68231,0x25495a,0xccb697,0x486268]
const papers=[0xd3aa72,0xbd864b,0xf0c780,0xc19763,0xe7c185]
function waybill(b,x,y,z,w,h,n){
 b.box(x,y,z,w,h,.012,0xf0e8cf,'label')
 b.box(x-w*.32,y+h*.271,z+.008,w*.233,h*.279,.006,n%2?orange:teal,'paint')
 for(let i=0;i<3;i++)b.box(x+w*.15,y+h*(.35-i*.151),z+.008,w*(.48-i*.043),h*.046,.006,ink,'rubber')
 for(let i=0;i<8;i++)b.box(x+w*(-.414+i*.108),y-h*.222,z+.008,w*(i%3===0?.061:.032),h*.27,.006,graphite,'paint')
}
function casework(b,x,y,z,w,h,d,k,close){
  const q=b.at(x,y,z,0)
  const c=colors[k%colors.length]
  q.box(0,h*.469,0,w,h*.863,d,c,'paint',.035)
  q.box(0,h*.914,0,w+.036,h*.134,d+.037,c,'metal',.027)
  q.box(0,h*.842,0,w+.009,.034,d+.01,ink,'rubber')
  q.box(0,.036,0,w+.008,.071,d+.008,iron,'rubber')
  const face=d*.5
  for(const s of both){
    // Aluminium strips and corner keepers.
    q.box(s*(w*.5-.052),h*.434,face+.021,.082,h*.799,.044,steel,'metal')
    for(const t of both){
      const yy=t>0?h-.05:.058
      q.box(s*(w*.5-.063),yy,face+.012,.193,.141,.081,alloy,'alloy')
      q.box(s*(w*.5+.003),yy,face-.067,.077,.141,.198,steel,'metal')
      q.box(s*(w*.5-.021),yy,face+.059,.055,.055,.025,graphite,'rubber')
    }
    q.box(s*.272*w,.821*h,face+.021,.134,.187,.077,ink,'metal',.0)
    q.box(s*.272*w,.811*h,face+.064,.086,.139,.028,alloy,'metal')
    q.box(s*.272*w,.812*h,face+.081,.067,.059,.017,graphite,'rubber')
    if(close){
      q.box(s*(w*.5+.013),h*.537,.04,.042,.21,d*.522,rubber,'rubber')
      q.box(s*(w*.5+.045),h*.547,.02,.071,.057,d*.39,slate,'metal',.012)
      for(const amount of [.22,.51,.715])bolt(q,s*(w*.5-.052),amount*h,face+.047,.017,iron,false)
    }
  }
  q.box(0,h*.496,face+.017,w*.551,h*.134,.037,0x253244,'rubber')
  q.box(0,h*.518,face+.044,w*.382,.057,.059,iron,'metal')
  for(const a of [-1,1])q.box(a*w*.337,.342*h,face+.028,w*.046,h*.397,.065,c,'paint')
  if(close||k%3===0)waybill(q,-w*.106,h*.242,face+.019,w*.261,h*.151,k)
  if(k%2===0)for(let j=0;j<3;j++)q.box(w*(.169+.042*j),h*.301,face+.037,w*.02,.108,.019,gold,'paint',0,[0,0,-.47])
}
const slate=0x65778b
function carton(b,x,y,z,w,h,d,k,close){
 const q=b.at(x,y,z,(k%3-1)*.027),paper=papers[k%5],edge=d*.5
 q.box(0,h/2,0,w,h,d,paper,'canvas',.039)
 const tie=k%5===0?0x16616b:k%2===0?0x394358:0xc8a671
 q.box(0,h*.498,edge+.009,w*.158,.993*h,.017,0xc5945f,'wood')
 q.box(0,h+.004,0,w*.157,.013,d,0xecd5a4,'paint')
 for(const s of both){
   if(close||k%3!==2){
     q.box(s*w*.314,h/2,0,.043,h+.018,d+.025,tie,'rubber')
     q.box(s*w*.314,.634*h,edge+.024,.051,.085,.034,0x626361,'metal')
   }
   q.box(s*w*.365,.882*h,edge+.012,w*.196,.022,.02,0x98663c,'wood',0,[0,0,s*.46])
 }
 if(k%3===0)q.box(0,h*.364,0,w+.019,.039,d+.028,tie,'rubber')
 if(close||k%3!==0)waybill(q,(k%2?-.129:.129)*w,h*.616,edge+.015,w*.24,h*.213,k)
 if(close){
    for(let i=0;i<2;i++)q.box(w*(.094+i*.036),h*.176,edge+.021,.011,.087,.008,0x68513e,'paint')
    q.box(.112*w,h*.106,edge+.022,.106,.014,.007,0x68513e,'paint')
 }
}
function skid(b,width,d){
 const w=width*.5
 for(let i=0;i<7;i++)b.box((i-3)*width/7,.154,0,width*.134,.052,d,0xbb8753,'wood')
 for(const k of [-1,0,1]){
   b.box(k*w*.877,.026,0,.195,.053,d,0x93683e,'wood')
   for(const s of [-1,0,1])b.box(k*w*.877,.085,s*(d*.501-.099),.186,.112,.157,0xbe8657,'wood')
 }
}
export function cargo(scene,b,solid){
 const R=rng(74503),next=()=>R.next()
 let key=41
 // Wall bays use staggered lengths and counts. Keep a clear working apron
 // in front of the three consoles and the opposite stair landing.
 for(const sign of both)for(let bay=0;bay<5;bay++){
   const elevated=sign===1&&bay===4
   if(elevated)continue
   const x=sign*10.491,z=-10.625+bay*4.692
   const rack=b.at(x,0,z,-sign*PI/2)
   const count=(sign===1?[2,1,2,2,0]:[1,1,2,1,2])[bay]
   const open=sign===-1&&bay<4
   const high=!open&&bay!==1
   solid(x,z,1.899,4.388,high?4.167:count*1.37+.13,'rack')
   if(high){
     for(const t of both)for(const s of both){
       rack.box(2.113*t,2.074,.742*s,.119,4.148,.135,0x33485d,'metal')
       for(let j=0;j<17;j++)rack.box(2.115*t,.254+j*.212,.82*s,.033,.08,.02,0x121e2c,'rubber')
       rack.box(2.115*t,.41,.739*s,.188,.824,.2,orange,'paint',.012)
     }
     for(let j=0;j<4;j++){
       rack.box(0,j*1.318+.137,0,4.345,.128,1.66,0x97451f,'paint')
       rack.box(0,j*1.318+.144,.827,4.346,.08,.045,0xff8524,'metal')
       rack.box(-1.264,j*1.318+.148,.855,.44,.062,.011,enamel,'label')
     }
   }else skid(rack,4.2,1.825)
   for(let j=0;j<(high?3:count);j++){
      const n=high?3:3+(bay%2)
      for(let l=0;l<n;l++){
        const width=4.03/n
        const localX=(l-(n-1)*.5)*width
        const k=key++
        const level=high?.221+1.318*j:.19+1.137*j
        const d=(high?1.259:1.483)+next()*.111
        if(!high&&j===1&&l===n-1||high&&j===2&&l===1&&bay%2===0)continue
        const h=high?.766+next()*.369:j?1.028:1.131
        const fn=(k+j)%5<2?carton:casework
        fn(rack,localX,level,(next()-.5)*.118,width-.119,h,d,k,!high&&l%2===0)
      }
   }
 }
 for(const [x,z,n,angle] of [[5.167,-10.867,1,.127],[-6.539,-10.56,2,-.13],[6.785,1.15,3,-.142],[-6.91,3.68,1,.071],[-6.727,8.941,3,-.19]]){
    // Include rotated corners and the upper tier in camera occlusion.
    const cs=Math.cos(angle),sn=Math.abs(Math.sin(angle))
    solid(x,z,2.28*cs+1.72*sn,1.72*cs+2.28*sn,n>2?2.406:n>1?1.898:1.18,'dispatch.pallet')
    const q=b.at(x,0,z,PI+angle)
    skid(q,2.255,1.684)
    for(let j=0;j<2;j++){
      const fn=(j+n)%2?carton:casework
      fn(q,.539-j*1.074,.199,0,.966,.902,1.406,n*3+j,true)
      if(n>2||n===2&&j===0)carton(q,.551-j*1.097,1.109,0,.943,.707,1.408,n+j,true)
    }
    if(n===3)casework(q,.193,1.821,.149,1.137,.507,.86,8,true)
 }
}
