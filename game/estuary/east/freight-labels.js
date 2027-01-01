// A single half-megapixel label sheet serves the north cross-dock, customs
// bays, specialist vehicles and the service gate at the south quay.
import {BufferGeometry,BufferAttribute} from 'three'
import {drawOnce} from '../../library/kit.js'
const night='#10274c',white='#fbfdff',aqua='#69f2dd',gold='#ffcd37',red='#fa6045',green='#0a9b91',blue='#046adb'
const plates=[
 ['cross','港机零担中转库','CROSS   DOCK    /    NORTH',night,gold],
 ['parcel','同城快运分拣中心','YUN   CITY   EXPRESS',blue,aqua],
 ['cell','北埠电池周转库','BATTERY   EXCHANGE',green,white],
 ['scan','快检一线库','RAPID   CUSTOMS',night,aqua],
 ['custom','海关数字查验中心','DIGITAL    INSPECTION',night,gold],
 ['tower','塔架试验井','OFFSHORE    TEST    RIG',blue,gold],
 ['gate','出货登记厅','WHARF   RELEASE',blue,white],
 ['shop','云港应急检修库','EMERGENCY    SERVICE',night,red],
 ['dock','东屿修船所','DONGYU    MARINE    WORKS',green,aqua],
 ['cold','冷链交接区','COLD    CHAIN',blue,aqua],
 ['run','货车专道','FREIGHT   ONLY',night,gold],
 ['exit','货车出口','TRUCK    EXIT',green,white],
 ['entry','货车入口','TRUCK    ENTRY',blue,gold],
 ['sound','声呐实验室','MARINE    ACOUSTICS',night,aqua],
 ['control','调度中心','FIELD   CONTROL',night,red]
]
const regions={}
for(let i=0;i<plates.length;i++)regions[plates[i][0]]=[i%3*341,Math.floor(i/3)*82,341,82]
for(let i=1;i<=10;i++)regions[i]=[(i-1)*102,410,102,102]
function draw(g){
 function block(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function label(x,y,text,size,span,fill=white,weight=800){
    g.font=weight+' '+size+'px "Segoe UI", "Microsoft YaHei", sans-serif'
    g.fillStyle=fill;g.textAlign='left';g.textBaseline='middle'
    g.fillText(text,x,y,span)
 }
 function poly(c,...pts){
    g.fillStyle=c;g.beginPath();g.moveTo(...pts[0])
    for(const p of pts.slice(1))g.lineTo(...p)
    g.closePath();g.fill()
 }
 for(const [id,cn,en,body,mark]of plates){
   const [x,y]=regions[id]
   g.save();g.translate(x,y)
   block(body,0,0,341,82)
   if(id==='parcel'||id==='entry'||id==='exit'){
     for(let i=0;i<3;i++){
       const x=14+i*14
       poly(i===1?white:mark,[x,20],[x+10,20],[x+26,41],[x+10,62],[x,62],[x+16,41])
     }
   }else if(id==='cell'){
     block(mark,21,16,42,50);block(mark,33,10,18,10)
     poly(body,[45,20],[26,45],[39,45],[34,60],[58,35],[44,35])
   }else if(id==='scan'||id==='custom'||id==='sound'){
     for(const i of [1,-1])for(const j of [-1,1]){
       block(mark,42+25*i,41+25*j,-17*i,-5*j)
       block(mark,42+25*i,41+25*j,-5*i,-17*j)
     }
     for(let i=0;i<3;i++)block(white,25,29+i*10,34,5)
   }else{
     poly(mark,[17,28],[42,14],[67,28],[42,42])
     poly(white,[17,32],[40,45],[40,68],[17,55])
     poly(mark,[44,45],[67,32],[67,55],[44,68])
     block(body,27,48,3,12)
   }
   block(mark,79,15,2,52)
   label(95,32,cn,Math.min(34,226/cn.length),231)
   label(96,60,en,13,233,mark,700)
   g.restore()
 }
 for(let i=1;i<=10;i++){
    const [x,y]=regions[i]
    g.save();g.translate(x,y)
    block(night,0,0,102,102);block(i%2?gold:aqua,8,9,86,7)
    label(13,54,String(i).padStart(2,'0'),65,78,white,900)
    g.restore()
 }
}
let paper
const cache=new Map()
export function freightAtlas(){
 if(!paper){
    paper=drawOnce('ESTUARY / NORTH QUAY',1024,512,draw)
    paper.userData.cityAds=true
 }
 return paper
}
export function freightTag(b,id,x,y,z,w,h,a=0,tint=0xececec){
 freightAtlas()
 let geo=cache.get(id)
 if(!geo){
    const [u,v,l,d]=regions[id],lo=(u+4)/1024,hi=(u+l-4)/1024,bot=1-(v+d-4)/512,top=1-(v+4)/512
    geo=new BufferGeometry()
    geo.setAttribute('position',new BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3))
    geo.setAttribute('uv',new BufferAttribute(new Float32Array([lo,bot,hi,bot,hi,top,lo,top]),2))
    geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals()
    cache.set(id,geo)
 }
 b.put(geo,x,y,z,w,h,1,tint,paper,0,a,0)
}
