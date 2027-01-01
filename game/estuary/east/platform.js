// Passenger transfer. The fins of the two ticket pavilions echo the
// cadence of the main terminal's east facade across the drop-off court.
import {TorusGeometry} from 'three'
import {PI,turn,Pad,seq,steel,blue,azure,mist,ink,light,sun,coral,sea,frost,
        pane,shell,boundary,offset,streetEdge,entryEdge,measure,reduceLoop,pipe} from './skin.js'
import {portal,roofPlant} from './lobby.js'
import {sign} from './livery.js'

function bench(b,lod,x,z,w){
 const p=b.at(x,0,z)
 p.solid(0,-.047,w+.047,.59,.918,0,'stand.seat')
 p.box(0,.425,0,w,.116,.513,steel,'metal')
 for(const k of [-1,1])p.box(w*.373*k,.214,0,.146,.422,.367,blue,'metal')
 if(lod===2)return
 p.box(0,.768,-.237,w,.393,.124,steel,'metal',0,0,-.145)
 for(let j=0;j<4;j++){
   p.box(0,.492,(j-1.5)*.121,w+.061,.041,.098,0xe2a268,'wood')
   p.box(0,.643+j*.081,-.146-j*.013,w+.061,.067,.043,0xe2a268,'wood',0,0,-.14)
 }
 for(const k of [-1,0,1]){
    p.box(k*w*.498,.655,0,.074,.331,.054,mist,'metal')
    p.box(k*w*.498,.814,-.024,.075,.075,.422,mist,'metal')
    p.box(k*w*.498,.562,-.221,.087,.391,.076,blue,'metal')
 }
}
export function shelter(b,item,lod){
 const south=item.name==='南候车亭'
 const [w,d]=measure(item)
 const p=b.at(item.x,0,item.z,south?0:PI)
 const bays=south?4:3,a=w/bays
 const pad=new Pad(),r=d/2
 const n=lod===2?bays*2:bays*5
 const cap=(k,dy=0)=>seq(n,t=>{
    const y=3.353+.243*Math.cos(t*turn*bays)+.287*k
    return [w*(t-.5),y+dy,k*r]
 })
 const colour=south?azure:sea
 for(const h of [0,-.164])pad.strip(cap(-1,h),cap(1,h),h?mist:frost,'coat',!h)
 for(const k of [-1,1]){
   pad.strip(cap(k,-.184),cap(k),colour,'paint',k<0)
   if(!lod)pipe(p,cap(k,-.177),.042,light,'lit',true)
 }
 for(const i of [0,n])pad.grid([[cap(-1,-.167)[i],cap(1,-.167)[i]],
        [cap(-1)[i],cap(1)[i]]],colour,'paint',{flip:i===n})
 pad.commit(p)
 for(let i=0;i<bays;i++){
    const x=(i+.5-bays/2)*a
    const stem=p.at(x,0,-r+.369)
    stem.solid(0,0,.317,.281,3.078,0,'stand.post')
    stem.box(0,1.463,0,.218,2.932,.173,blue,'metal')
    if(lod<2){
      stem.box(0,.187,0,.436,.374,.412,mist,'stone')
      for(const s of [-1,1]){
          stem.line([0,2.083,0],[a*.319*s,3.403,d-.62],.076,steel,'metal',true)
          stem.line([0,2.48,0],[a*.209*s,2.977,.244],.055,frost,'metal',true)
      }
    }
    if(i===0){
      stem.solid(0,.199,1.83,.216,2.797,0,'stand.stop')
      stem.box(0,1.54,.175,1.772,2.425,.174,blue,'paint')
      sign(stem,south?'air':'bus',0,2.341,.275,1.639,.42)
      sign(stem,'sky',0,1.756,.275,1.637,.425)
      stem.box(0,.963,.273,1.623,.984,.03,mist,'metal')
      if(!lod){
        for(let q=-2;q<=2;q++){
         stem.box(q*.28,.996,.296,.008,.772,.024,steel,'paint')
         for(let k of[-1,1])stem.box(q*.28,1.041+.296*k,.312,.111,.069,.044,k>0?azure:sea,'paint')
        }
      }
    }else bench(p,lod,x,-.41,a-.771)
    if(lod!==2&&i>0){
      stem.box(0,2.736,.453,2.282,.583,.137,blue,'metal')
      sign(stem,south?'express':i===1?'uptown':'east',0,2.734,.533,2.21,.544)
    }
 }
 if(!lod){
    for(let i=0;i<=bays;i++){
       const x=(i-bays/2)*a
       p.box(x,3.414,0,.096,.097,d*.939,mist,'metal',0,0,-.183)
    }
    for(let j=0;j<bays;j++){
       p.box((j+.5-bays/2)*a,3.063,.845,a*.39,.072,.149,light,'lit')
    }
 }
}
export function ticketScreen(b,item,lod){
 const p=b.at(item.x,0,item.z)
 p.solid(0,0,5.038,1.23,3.738,0,'stand.kiosk')
 p.solid(0,0,4.526,3.749,.569,0,'stand.kiosk')
 p.rod(0,.198,0,2.967,.376,steel,'stone',0,0,lod!==2)
 p.rod(0,.396,0,2.844,.091,light,'lit',0,0,lod!==2)
 p.rod(0,.502,0,2.895,.128,0xede2d1,'concrete',0,0,lod!==2)
 p.box(0,2.046,0,4.782,3.071,.555,blue,'paint')
 p.box(0,3.624,0,4.994,.146,.712,frost,'metal')
 for(const k of [-1,1]){
   p.box(k*2.476,2.047,0,.159,3.178,.682,sea,'metal')
   const q=p.at(0,0,0,k>0?0:PI)
   sign(q,k>0?'terminal':'tickets',0,2.901,.311,4.65,1.129)
   if(lod<2){
     for(const t of [-1,1]){
       q.box(t*1.13,1.431,.317,1.955,1.443,.18,mist,'metal')
       sign(q,t>0?'pierB':'pierA',1.133*t,1.784,.415,1.779,.468)
       q.box(1.133*t,1.263,.493,1.319,.186,.431,ink,'metal',0,0,.258)
       q.box(1.133*t,1.396,.583,1.13,.034,.284,0x45eefd,'lit',0,0,.258)
       q.box(1.133*t,1.006,.431,.6,.053,.056,blue,'rubber')
     }
   }
 }
}
let rim
function bicycle(b,x,z,c){
 rim??=new TorusGeometry(.47,.033,5,21)
 const p=b.at(x,0,z,-PI/2-.04)
 for(const k of[-1,1]){
    p.put(rim,k*.472,.328,0,.642,.642,.612,ink,'rubber')
    p.put(rim,k*.472,.328,0,.572,.572,.412,mist,'metal')
    for(let j=0;j<4;j++){
       const a=j*PI*.25,dx=.269*Math.cos(a),dy=.269*Math.sin(a)
       p.line([k*.472+dx,.328+dy,0],[k*.472-dx,.328-dy,0],.006,steel,'metal',true)
    }
    p.rod(k*.472,.328,0,.084,.149,steel,'metal',PI/2)
    p.line([-.09,.753,0],[k*.472,.328,0],.033,c,'paint')
    p.line([-.046,.393,0],[k*.472,.328,0],.029,c,'paint')
 }
 p.line([-.046,.395,0],[-.144,.87,0],.032,c,'paint')
 p.line([.476,.33,0],[.323,.948,0],.037,steel,'metal')
 p.rod(.32,.971,0,.026,.459,blue,'rubber',PI/2)
 p.box(-.145,.879,0,.236,.072,.137,blue,'rubber')
}
export function annex(b,h,lod,outline){
 const loop=reduceLoop(outline,lod===2?.15:.0)
 const pad=new Pad(),bike=h.name.includes('自行车')
 const top=h.h,base=bike?3.55:4.11
 pad.glazed(loop,0,top-.415,pane,bike?1.62:2.119,bike)
 pad.slab(loop,top-.44,.219,mist,'metal')
 pad.ledge(loop,top-.65,.553,.47,frost,'coat')
 pad.ledge(loop,.089,.377,.162,steel,'stone')
 pad.ledge(loop,base,.441,.739,bike?sea:azure)
 if(!lod){
   pad.ledge(loop,base-.13,.105,.645,light,'lit')
   pad.ledge(loop,top-.912,.157,.226,blue,'metal')
 }
 const {q,yaw}=entryEdge(h,loop)
 const opening=b.at(q[0],0,q[1],yaw)
 portal(opening,lod,bike?3.6:5.174,bike?'ride':'tickets',bike?sea:azure,{h:2.9,canopy:1.06})
 const signY=bike?4.797:7.219,wd=bike?5.869:10.15
 opening.box(0,signY,.347,wd+.239,wd*.239+.129,.742,blue,'metal')
 sign(opening,bike?'ride':'tickets',0,signY,.728,wd,wd*.237)
 if(lod<2){
   for(const {a,c,l}of boundary(loop)){
      const [v]=streetEdge(b,a,c)
      const count=Math.max(1,Math.ceil(l/2.721))
      if(l<1.3)continue
      for(let j=0;j<count;j++){
        const x=l*((j+.5)/count-.5)
        if(Math.hypot((a[0]+c[0])*.5-q[0]+x,(a[1]+c[1])*.5-q[1])<3.27)continue
        v.box(x,top*.5,.075,.14,top-.224,.257,frost,'paint')
        if(!bike)v.box(x,7.245,.206,.214,4.843,.622,mist,'metal',.419)
      }
   }
   if(bike){
     for(const k of[-1,1]){
       const q=opening.at(k*5.296,0,1.324)
       q.box(0,.189,.321,3.996,.348,.233,steel,'metal')
       for(let i=-2;i<=2;i++){
         q.box(i*.74,.466,.321,.12,.462,.227,frost,'coat')
         if(!lod)bicycle(q,i*.74,-.049,k<0?azure:sea)
       }
     }
   }else{
     const rear=b.at(0,0,-10.55,PI)
     rear.box(0,6.372,.285,18.721,4.877,.714,blue,'metal')
     sign(rear,'sky',0,6.389,.655,18.54,4.603)
   }
 }
 pad.commit(b)
}
