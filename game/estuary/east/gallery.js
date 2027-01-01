// Shallow, closed concourse behind the terminal's public-facing windows.
// The insulated curtain continues above the ticket level. At street height
// the native shop glass reveals a continuous room, with real parallax.
import {DoubleSide} from 'three'
import {NativeSurface} from '../../library/native-surface.js'
import {PI,ink,blue,shell,frost,steel,mist,azure,sea,coral,light,sun} from './skin.js'
import {sign} from './livery.js'
export const sheet=new NativeSurface({name:'街屋 / 橱窗玻璃',transparent:true,depthWrite:false,side:DoubleSide})
const ash=0xe8b976,roof=0xecf2f3,aqua=0x09a0bb,lemon=0xf5b428
const inBay=({a,c})=>(a[1]+c[1]<-8&&Math.abs(a[0]+c[0])>23.26)

// Shared street-facing room for the harbour office, the yacht club and
// customs. Its outer edge remains exactly on the surveyed contact line.
export function windowBay(pad,{a,c},A,C,wall,floor=.223,top=4.251){
 const at=([x,z],y)=>[x,y,z]
 pad.face(at(a,floor),at(c,floor),at(c,top),at(a,top),0xffffff,sheet)
 pad.face(at(a,floor),at(c,floor),at(C,floor),at(A,floor),0xfff1d4,'tile')
 pad.face(at(A,top),at(C,top),at(c,top),at(a,top),0xf5f1e6,'paint')
 pad.face(at(A,floor),at(C,floor),at(C,top),at(A,top),wall,'sign')
 pad.face(at(a,floor),at(A,floor),at(A,top),at(a,top),0xfff1d4,'paint')
 pad.face(at(C,floor),at(c,floor),at(c,top),at(C,top),0xfff1d4,'paint')
}

export function seat(p,lod,accent,style){
 const colors=[accent,aqua,steel,lemon]
 const c=colors[style%4]
 p.box(0,.59,-1.552,2.87,.133,.202,blue,'metal')
 if(lod){
    p.box(0,.701,-1.57,2.64,.094,.581,c,'paint')
    p.box(0,.986,-1.837,2.63,.582,.113,c,'paint',0,0,-.109)
    return
 }
 for(const side of [-1,1]){
    p.box(side*1.059,.439,-1.553,.146,.391,.176,steel,'metal')
    p.box(side*1.059,.272,-1.549,.341,.056,.498,mist,'metal')
 }
 for(let i=0;i<4;i++){
    const x=(i-1.5)*.673
    p.box(x,.711,-1.54,.633,.114,.557,c,'paint')
    p.box(x,1.019,-1.823,.635,.637,.129,c,'paint',0,0,-.146)
    p.box(x,1.274,-1.819,.331,.066,.072,blue,'rubber')
 }
 for(let i=-2;i<=2;i++){
    const x=i*.674
    p.box(x,.803,-1.574,.05,.441,.06,steel,'metal')
    p.box(x,1.025,-1.499,.067,.073,.41,frost,'metal')
 }
}
export function counter(p,lod,accent,west,desk){
 p.box(0,.726,-1.666,3.405,1.102,.747,steel,'metal')
 p.box(0,.744,-1.277,3.278,1.042,.123,accent,'coat')
 p.box(0,1.313,-1.598,3.596,.146,.993,shell,'stone')
 sign(p,desk?'tickets':west?'pierA':'pierB',0,.89,-1.19,1.94,.485)
 if(lod)return
 for(const s of [-1,1]){
    const q=p.at(s*.823,0,-1.61,s*.083)
    q.box(0,1.51,0,.086,.299,.09,ink,'metal')
    q.box(0,1.698,.076,.728,.455,.097,blue,'metal',0,0,-.157)
    q.box(0,1.698,.127,.639,.391,.044,steel,'glass',0,0,-.157)
    q.box(0,1.723,.157,.421,.061,.024,light,'lit')
    q.box(0,1.133,-.931,.479,.671,.137,ink,'rubber')
    q.box(0,.879,-.716,.461,.122,.501,blue,'rubber')
    q.rod(0,.533,-.716,.066,.676,steel,'metal')
    q.rod(0,.298,-.716,.283,.093,blue,'metal')
 }
 for(let i=-6;i<=6;i++)p.box(i*.241,.423,-1.222,.061,.271,.074,ash,'wood')
}
export function vending(p,lod,accent,west){
 for(const s of [-1,1]){
    const q=p.at(s*.717,0,-2.404)
    q.box(0,1.59,0,1.291,2.699,.851,blue,'metal')
    q.box(0,1.541,.447,1.202,2.477,.083,accent,'paint')
    q.box(0,1.884,.514,1.072,1.584,.061,ink,'glass')
    sign(q,west?'seal':'logo',0,1.93,.557,.987,.544)
    if(lod)continue
    q.box(0,2.824,.382,1.172,.093,.328,light,'lit')
    q.box(0,.834,.566,.854,.132,.143,ink,'rubber')
    q.box(.352,1.08,.583,.121,.071,.091,sun,'lit')
    for(let j=-2;j<=2;j++)q.box(.145*j,1.421,.581,.093,.155,.061,j%2===0?frost:sea,'lit')
 }
}
export function schedule(p,lod,accent,west){
 p.box(0,2.791,-2.926,2.688,1.256,.162,ink,'metal')
 sign(p,west?'tickets':'terminal',0,3.061,-2.827,2.417,.581)
 for(let i=0;i<3;i++){
   p.box(-.376,2.653-i*.173,-2.829,1.586,.077,.036,i%2?frost:mist,'lit')
   p.box(.879,2.651-i*.173,-2.828,.491,.091,.034,i===1?sun:accent,'lit')
 }
}

export function gallery(s,p,runs,inner,i,lod){
 if(lod===2||!inBay(runs[i]))return false
 const {a,c,l}=runs[i],n=runs.length
 const L=inner[i],R=inner[(i+1)%n]
 const A=(q,y)=>[q[0],y,q[1]],top=4.474,floor=.232
 const west=a[0]<0
 const accent=west?aqua:lemon
 const q=p.at(l*.5,0,0)
 s.face(A(a,floor),A(c,floor),A(c,top),A(a,top),0xffffff,sheet)
 s.face(A(a,floor),A(c,floor),A(R,floor),A(L,floor),0xd9d7ca,'tile')
 s.face(A(L,top),A(R,top),A(c,top),A(a,top),roof,'paint')
 s.face(A(L,floor),A(R,floor),A(R,top),A(L,top),west?0xc1e0e0:0xf5e7ce,'sign')
 if(!inBay(runs[(i+n-1)%n]))s.face(A(a,floor),A(L,floor),A(L,top),A(a,top),frost,'paint')
 if(!inBay(runs[(i+1)%n]))s.face(A(R,floor),A(c,floor),A(c,top),A(R,top),frost,'paint')
 q.box(0,3.938,-2.931,l-.152,.237,.41,accent,'paint')
 q.box(0,3.797,-2.739,l-.134,.072,.154,0xfff1ba,'lit')
 q.box(0,4.189,-.587,l-.076,.182,.255,0xffeac1,'lit')
 q.box(0,.527,-.121,l-.134,.057,.042,sea,'lit')
 if(lod===0){
    q.box(0,4.404,-1.729,l*.656,.116,.279,0xfff6e3,'lit')
    q.box(0,.471,-3.035,l-.205,.498,.199,ash,'wood')
    p.box(.213,2.336,-2.833,.174,4.223,.52,frost,'stone')
    for(const x of [-1,1])q.box(x*l*.342,4.331,-1.768,.079,.174,1.766,mist,'metal')
 }
 // Ordering starts at the water entrance, following the exact surveyed
 // bays from east to west so no furniture straddles a closed end panel.
 if(i===10||i===31){
    vending(q,lod,accent,west)
 }else if(i===16||i===25||i===26){
    counter(q,lod,i===26?azure:accent,west,i===26)
    if(i===26){
       q.box(0,2.667,-2.989,3.155,1.073,.147,blue,'metal')
       sign(q,'sky',0,2.67,-2.899,3.086,.962)
    }else schedule(q,lod,accent,west)
 }else{
    seat(q,lod,accent,i)
    if(i===14||i===28||i===11||i===30){
       q.box(0,2.636,-2.999,3.001,1.169,.132,blue,'metal')
       sign(q,i%2?'sky':west?'pierA':'pierB',0,2.629,-2.916,2.876,.935)
    }else if(!lod){
       for(let j=-5;j<=5;j++){
         const x=j*.276,y=2.708+.44*Math.sin(i*1.718+j*.433)
         q.box(x,y,-3.054,.171,1.09,.134,j%3?ash:accent,'wood')
       }
    }
 }
 return true
}
