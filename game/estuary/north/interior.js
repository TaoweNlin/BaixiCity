import {drawOnce,decalText,seeded,PI,TAU} from '../../library/kit.js'
import {Mill,Walk,pearl,white,bronze,navy,aqua,stone,satin,lit,clearPane} from '../heart/form.js'
import {bench} from '../civic/arcade.js'
import {vessel} from './fireclay.js'
import {prints,artwork} from './prints.js'
import {waypanel} from '../civic/stationery.js'
import {pipe} from './loft.js'
import {sheet,ellipse,radiusRect} from '../civic/stencil.js'
const brass=0xcb9549,warm=0xffe5b4,night=0x1f2f43,blue=0x215378,plaster=0xfff1da,ink=0x12213a,terracotta=0xbf6a3c,teal=0x2a908c
const {sin,cos,abs}=Math
const vases=[[-1.386,.33,.62,1.671,0,0x0f7988],[0,.37,.59,1.144,2,0xd97841],[1.336,.387,.51,1.877,1,0xd3efeb]]
const benches=[[229,-413.592],[216.633,-413.449],[194.611,-413.867]]
export function printSill(q,info,lod){
 const {id}=info
 q.box(0,2.662,0,8.729,5.364,.201,plaster,'stucco')
 q.box(0,.172,.066,8.774,.281,.167,ink,'metal')
 q.box(0,5.121,.137,8.756,.181,.205,cream,'lit')
 q.box(0,2.701,.191,6.774,4.166,.261,night,'metal')
 q.box(0,2.701,.342,6.652,4.045,.084,0xd5ab65,'brass')
 q.box(0,2.701,.389,6.487,3.865,.028,white,'paint')
 const art=typeof document!=='undefined'||q.root?.afWorld
 if(art)q.plane(0,2.701,.416,6.225,3.626,0xffffff,artwork(id))
 q.box(3.832,1.696,.201,.783,.594,.075,navy,'metal')
 if(!lod&&art)q.plane(3.832,1.696,.246,.749,.559,0xffffff,printCaption(info))
 for(const s of [-1,0,1]){
    const x=s*2.174
    q.rod(x,5.334,1.214,.096,.318,ink,'metal',.571,0,true)
    q.rod(x,5.223,1.109,.089,.093,0xffe3aa,'lit',.571,0,true)
 }
}
export function printCaption({id,label,sub}){
 return drawOnce('estuary.wall.art.'+id,308,216,(g,w,h)=>{
    g.fillStyle='#162339';g.fillRect(0,0,w,h)
    decalText(g,label,w*.5,45,43,'#ffefce',255)
    decalText(g,sub,w*.5,91,19,'#ffc85d',267)
    g.fillStyle='#aa9574';g.fillRect(31,119,247,3)
    decalText(g,'炉光美术馆   /   藏品   0'+(id+1),w*.5,165,22,'#ffedc8',274)
 })
}
const cream=0xffedd4
function sculpture(m){
 const {b,lod}=m,x=222.631,z=-409.22
 const q=b.at(x,0,z)
 q.rod(0,.191,0,2.344,.328,ink,'stone',0,0,true)
 q.rod(0,.39,0,2.143,.102,bronze,'brass',0,0,true)
 q.rod(0,.491,0,2.098,.089,plaster,'stone',0,0,true)
 const p=new Mill(q,m.h,lod),skin=p.page(pearl)
 for(let j=0;j<3;j++){
    const phase=TAU*j/3
    const strand=(t,k=0)=>{
      const a=6.793*t+phase+k*.31*sin(t*PI)
      const R=.502+1.131*sin(t*PI)**1.331
      return [R*sin(a),.48+4.016*t+.316*k*sin(PI*t),R*cos(a)]
    }
    const sub=lod===0?42:21
    for(let i=0;i<sub;i++){
       const u=i/sub,v=(i+1)/sub,A=strand(u,-1),B=strand(v,-1),C=strand(v,1),D=strand(u,1)
       skin.quad(A,B,C,D,[teal,brass,terracotta][j]);skin.quad(D,C,B,A,[teal,brass,terracotta][j])
    }
    pipe(p,u=>strand(u,1),.04,0xffce8a,lit,sub)
    pipe(p,u=>strand(u,-1),.053,night,satin,sub)
 }
 q.put('ball',0,2.668,0,.94,.94,.94,0xffc56f,'lit')
 q.rod(0,1.456,0,.023,2.146,bronze,'metal')
 p.put()
}
function hang(m){
 const {b,lod}=m
 const cool=m.page(satin),glow=m.page(lit)
 for(let i=0;i<13;i++){
    const x=188.06+i*4.331
    const Z= x<201?-412+(x-184)*8/17:x<233?-404:-404-(x-233)*.4
    const L=Z+420.12
    const q=b.at(x,0,-420.12)
    q.box(0,5.39,L*.5,.137,.126,L,night,'metal')
    q.box(0,5.529,L*.5,.054,.262,L,ink,'metal')
    q.box(0,5.676,L*.5,.171,.066,L,night,'metal')
    for(const sign of [-1,1]){
       q.line([0,5.381,L*.5],[0,6.022,L*(.5+sign*.48)],.047,bronze,'metal',true)
       if(lod===0)for(let j=0;j<6;j++){
          q.line([0,5.447,L*(.5+sign*j*.08)],[0,6.032,L*(.5+sign*(j+.5)*.08)],.019,night,'coat')
       }
    }
    const u=q.at(0,5.229,L*.684)
    u.box(0,0,0,.086,.101,L*.457,0xffe4b8,'lit')
    u.box(0,.088,0,.164,.093,L*.482,brass,'metal')
 }
 for(const s of [-1,1]){
    b.rod(212,5.097,-413.152+s*1.01,.109,48.91,s===1?terracotta:ink,'metal',0,PI*.5,true)
    for(let i=0;i<14;i++){
       b.rod(189.6+i*3.297,5.097,-413.152+s*1.01,.149,.116,bronze,'brass',0,PI*.5,true)
    }
 }
 b.box(212.48,5.604,-418.761,54.71,.141,.147,navy,'metal')
}
function counter(m){
 const {b,lod}=m
 const greet=b.at(238.88,0,-412.875,-PI*.5)
 greet.box(0,.572,0,6.321,1.105,1.204,navy,'metal')
 greet.box(0,1.139,.031,6.543,.112,1.403,0xe2b488,'wood')
 greet.box(0,.995,.666,6.3,.05,.066,0xffd18a,'lit')
 for(let i=0;i<26;i++)greet.box((i-12.5)*.236,.525,.602,.075,.91,.089,oak,'wood')
 const cl=typeof document!=='undefined'
 for(const sign of [-1,1]){
    const p=greet.at(sign*1.521,1.203,.166,-.217*sign)
    p.box(0,.037,0,.481,.057,.43,0x253043,'metal')
    p.box(0,.198,0,.099,.323,.078,ink,'metal')
    p.box(0,.449,0,1.039,.687,.12,navy,'metal',0,0,-.175)
    p.box(0,.441,.061,.941,.579,.03,0x259a9d,'glass',0,0,-.175)
    if(lod===0)for(let i=0;i<3;i++){
       p.box(0,.434+.091*i,.127,.574-i*.054,.035,.016,white,'lit',0,0,-.175)
       p.box(.884,.027+i*.032,.081,.435,.032,.585,i%2?bronze:plaster,'paint',.068*i)
    }
 }
 const label=greet.at(0,3.309,-2.157)
 label.box(0,0,0,5.788,1.424,.243,night,'metal')
 waypanel(label,'炉光美术馆','ART    /    INFORMATION',5.5,1.201,0,.132,1,'i')
 const plinth=b.at(202.779,0,-410.287)
 plinth.box(0,.381,0,4.608,.683,2.326,silver,'stone')
 plinth.box(0,.764,0,4.394,.069,2.116,ink,'metal')
 plinth.box(0,.532,0,4.656,.052,2.368,0xffd5a3,'lit')
 for(const [x,z,r,H,id,c]of vases)vessel(m,202.779+x,.796,-410.287+z,H,r,id,c)
}
const oak=0xb47956,silver=0xd7d5ce
function enamelWall(m){
 const {b,lod}=m
 const p=b.at(211.244,0,-404.76,PI)
 p.box(0,2.667,0,13.229,4.681,.386,ink,'metal')
 const n=lod===0?48:25
 for(let i=0;i<n;i++){
    const t=i/n,u=12.441*(t-.5)
    const h=1.938+1.566*sin(t*16.282)**2
    const tone=[0xc4552f,0xdc9655,0xf2c56a,0x5eb8b1,0x196c87][Math.floor(t*5)%5]
    p.box(u,2.517,.293,11.41/n,h,.362,tone,'coat',.71*cos(t*12.165))
    p.box(u,2.577-h*.5,.393,10.61/n,.074,.221,0xffefbc,'lit',.67*cos(t*12.16))
 }
}
export function exhibition(m){
 const {b,h,lod}=m
 const w=new Walk(h.outline)
 // The lower hall stays open as one cell; the ceiling hides the sealed
 // archives and accommodates the accessible route on both street faces.
 m.cap(w.loop,.03,0xd8cbb7,stone)
 m.cap(w.loop,6.014,0xbfa48b,pearl,true)
 const g=sheet(b)
 g.block(211.561,-414.893,51.231,2.845,0xc5a07c,.041,'wood')
 for(const side of [-1,1])g.block(211.561,-414.893+side*1.431,51.166,.071,night,.058)
 g.block(231.089,-409.907,3.148,11.372,0xb88564,.048,'wood')
 g.block(204.364,-418.157,3.777,5.582,0xc29573,.048,'wood')
 for(const {x}of prints){
   g.block(x,-416.468,1.882,.696,0x33556c,.049)
   for(let k=-1;k<=1;k++)g.block(x+k*.297,-416.477,.052,.394,0xf5bf67,.061)
 }
 g.flush()
 hang(m);counter(m);sculpture(m);enamelWall(m)
 for(const info of prints)printSill(b.at(info.x,0,info.z),info,lod)
 for(const [x,z]of benches)bench(b.at(x,.036,z,PI),3.528,lod,0x186071,'坐下看展',false,false)
}
export function insideContacts(t){
 const block=(x,z,w,d,h,id='exhibit')=>t.contacts.push({x,y:0,z,w,d,h,id,yaw:0})
 const lamp=(x,z,y=4.826,power=9.577,reach=6.8,color=0xffda9b)=>t.anchors.push({x,y,z,name:'light',fixture:'canopy',color,power,reach})
 for(const info of prints){
    const {x,z}=info
    block(x,z+.131,8.728,.587,5.413)
    t.anchors.push({name:'display',x,y:0,z:-416.426,yaw:PI,action:'study',title:'欣赏《'+info.label+'》',art:info})
    for(const s of [-1,1])lamp(x+1.471*s,-418.281,4.651,18.417,5.28,0xffedcb)
 }
 for(const [x,z]of benches){
    block(x,z,3.532,.555,.464,'bench')
    t.anchors.push({x,y:0,z,yaw:PI,name:'bench',title:'坐下看展',seatHeight:.485,action:'sit'})
 }
 block(222.631,-409.22,3.69,3.794,4.782)
 block(202.779,-410.287,4.659,2.369,2.727)
 block(238.88,-412.875,1.407,6.517,1.955)
 block(211.244,-404.963,13.27,.655,5.279)
 lamp(237.9,-412.88,3.211,18.123)
 lamp(223.17,-410.19,3.982,13.96,6.04,0x59dace)
 lamp(202.37,-409.16,3.726,22.17)
 lamp(231.079,-403.543,4.179,14.333)
 lamp(204.318,-421.001,4.116,12.28)
 for(let i=0;i<6;i++)lamp(189+i*8,-414,4.861,12.1,7.541)
}
