// Dense foreground planting. Folded leaflets grow along each stem;
// flower heads are attached to the tips instead of floating over a mesh.
import {DoubleSide} from 'three'
import {seeded} from '../../library/kit.js'
import {T,P,cos,sin,plus,blend,paint,leaf} from './form.js'
import {foliage} from './sail.js'

export const foliageMat=paint('Oleander and gardenia',.847,.013)
foliageMat.side=DoubleSide
const petals=[[0xff4872,0xff97ac,0xffe7e3],[0xffbe2c,0xff7c35,0xffe797],[0xfffef8,0xfff2cd,0xfff8f3]]
const greens=[0x276d55,0x36915c,0x62b64f,0x8cc652,0x45a54e]
function leafPair(g,a,q,side,shade){
 const c=blend(a,q,.537),tip=plus(c,[0,.063,0])
 const l=plus(c,side),r=plus(c,side,-1)
 g.tri(a,l,tip,greens[shade])
 g.tri(tip,l,q,greens[shade])
 g.tri(a,tip,r,greens[Math.max(0,shade-1)])
 g.tri(tip,q,r,greens[Math.max(0,shade-1)])
}
// The two palms of the moon garden are seen close to the glass. A
// curved trunk carries feathered leaves rather than the distant palm fan.
export function parlourPalm(m,root,h,angle){
 const g=m.page(foliageMat)
 const stem=t=>plus(root,[.068*h*t*t*cos(angle),h*t*.69,.093*h*t*sin(angle)])
 for(let j=0;j<8;j++){
    const a=j/8,t=(j+1)/8
    const r=q=>h*(.022-.007*q)
    m.pipe(stem(a),stem(t),r(a),j%3?0x956749:0xae8256,leaf,7,r(t))
    m.pipe(stem(t-.014),stem(t),r(t)+.009,0x7e5c45,leaf,7,r(t)+.007)
 }
 const base=stem(1)
 for(let i=0;i<12;i++){
    const a=angle+i*2.3998
    const span=h*(.43-.037*(i%5)),lift=h*(.294+.071*(i%5))
    const path=t=>plus(base,[span*t*cos(a),lift*t-.408*h*t*t,span*t*sin(a)])
    for(let j=0;j<8;j++){
       const t=j/8,u=(j+1)/8
       const l=path(t),r=path(u)
       m.pipe(l,r,.021-.014*t,0x437c34,leaf,3,.021-.014*u)
       if(j===0)continue
       for(const k of [-1,1]){
          const reach=.047*h*(.339+.683*sin(P*(t+u)*.5))
          const turn=k*(.861-.372*t)
          const end=plus(path(u),[reach*cos(a+turn),-reach*(.51+.241*t),reach*sin(a+turn)])
          const side=plus(path(t),[reach*cos(a+turn),-reach*.451,reach*sin(a+turn)])
          const shade=greens[1+(i+j+(k===1?1:0))%4]
          g.tri(l,r,end,shade)
          g.tri(l,end,side,i%3?shade:0x7cc549)
       }
    }
 }
}
function bloom(g,v,angle,r,id,seed){
 const n=5,color=petals[id%petals.length]
 const dx=cos(angle),dz=sin(angle)
 const p=(theta,k,y)=>plus(v,[cos(theta)*r*k, y*r+.266*r*k*cos(theta-angle), sin(theta)*r*k])
 for(let j=0;j<n;j++){
   const a=angle+T*j/n
   const u=p(a-.421,.772,.2),q=p(a,1,.157),s=p(a+.421,.773,.263)
   g.tri(v,s,u,color[(seed+j)%3===0?1:0])
   g.tri(s,q,u,color[(seed+j)%3===0?2:1])
   g.tri(p(a,.302,.158),v,p(a+T/n,.302,.158),0xffcc4f)
 }
}
export function garden(m,x,y,z,radius,height,seed,style=0,stems=12){
 const g=m.page(foliageMat)
 if(m.lod){
   foliage(m,x,y,z,radius*1.748,height*.841,seed)
   if(m.lod===1){
     for(let j=0;j<4;j++){
       const a=j*2.404+seed
       bloom(g,[x+.539*radius*cos(a),y+height*(.814+.12*cos(a)),z+.528*radius*sin(a)],a,.127,style,j)
     }
   }
   return
 }
 const rng=seeded(3117+seed*4321)
 for(let i=0;i<stems;i++){
    const a=i*2.397+seed*.895
    const r=.508+.178*rng()+.067*cos(i)
    const crown=height*(.684+.172*rng()+.163*cos(a*3+.91))
    const root=[x+.225*radius*cos(a),y,z+.225*radius*sin(a)]
    const tip=[x+r*radius*cos(a),y+crown,z+r*radius*sin(a)]
    const hub=blend(root,tip,.417)
    hub[1]+=.126
    m.pipe(root,hub,.014,0x397247,leaf,4,.011)
    m.pipe(hub,tip,.011,0x57934f,leaf,4,.007)
    const n=4+Math.floor(rng()*3)
    for(let j=0;j<n;j++){
       const t=(j+.668)/n
       const point=t<.417?blend(root,hub,t/.417):blend(hub,tip,(t-.417)/.583)
       const side=a+((i+j)%2?1.16:-1.062)+.432*rng()
       const length=radius*(.416+.278*rng())*(.982-.28*t)
       const width=length*(.212+.168*rng())
       const v=plus(point,[length*cos(side),(.252-.18*t+.318*rng())*height,length*sin(side)])
       leafPair(g,point,v,[width*sin(side),-.048,-width*cos(side)],Math.min(4,1+Math.floor(2.88*t+.762*rng())))
    }
    if(i%4!==2){
       bloom(g,tip,-a,.094+.061*rng(),i%4===0?2:style,seed+i)
       if(i%3===1){
          const end=plus(tip,[.109*sin(a),.061,.099*cos(a)])
          m.pipe(hub,end,.008,0x429652,leaf,3)
          bloom(g,end,a,.093,style,seed+i+1)
       }
    }
 }
}
