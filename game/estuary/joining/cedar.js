// Coastal cedars. Stable trunk, branch lengths and growth direction at
// each tier. Branchlets and the tips of last year's growth add parallax.
import {DoubleSide,Color,BufferGeometry,Float32BufferAttribute} from 'three'
import {seeded,PI,TAU,drawOnce} from '../../library/kit.js'
const {cos,sin,sqrt,pow,max,abs}=Math
const mesh=new Map()
function needles(){
 const mat=drawOnce('浅坂 · 柳杉梢',512,512,(g,w,h)=>{
   g.lineCap='round';g.lineJoin='round'
   const rng=seeded(6676)
   const branch=(x,y,X,Y,d,fill)=>{
      g.strokeStyle=fill;g.lineWidth=d
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
   }
   branch(255,0,257,486,13,'#746645')
   // Fine off-axis side branches form scalloped gaps even on the perimeter.
   for(let i=0;i<27;i++){
     const v=i/27
     for(const j of [-1,1]){
       const z=v*h*.851+rng()*6
       const l=w*(.312+.151*rng())*(1-.7*v)
       const X=256+l*j,Y=z+33+l*(.256+.23*rng())
       const dark=rng.pick(['#8b9d91','#819f98','#bad1b6','#c6d2aa'])
       branch(256,z,X,Y,5,dark)
       for(let k=0;k<29;k++){
          const t=k/30,x=256+(X-256)*t,y=z+(Y-z)*t
          const s=(k%2?1:-1)*j,d=17+rng()*24
          const u=x+j*(13+11*rng())-s*d*.594
          const target=k%5===3?'#f0efba':k%5===1?'#f3fff7':'#cfdac0'
          branch(x,y,u,y+d*j*s+10,4.1+rng()*4,target)
          branch(x,y,x+(u-x)*.641,y+(d*j*s+10)*.68,5.7,dark)
       }
     }
   }
   for(let i=0;i<23;i++)branch(256,393+i*4,256+sin(i*3.5)*53,432+i*3.25,5,'#dbecc2')
 },{unlit:false})
 mat.side=DoubleSide;mat.vertexColors=true;mat.alphaTest=.387;mat.roughness=.856
 return mat
}
function sprig(lod,variant){
 const key=lod+variant*3
 if(mesh.has(key))return mesh.get(key)
 const rand=seeded(60621+variant*71),p=[],uv=[],c=[],ix=[]
 const base=new Color(0x326f45),tips=new Color(variant===0?0xb9d974:variant===1?0x8fd496:0x8bd177)
 const high=7.9+variant*.237,reach=2.24-.15*variant
 const count=[77,62,40][lod]
 for(let i=0;i<count;i++){
    // Sample a stable low-discrepancy sequence. Refinement interleaves
    // additional whorls instead of changing the silhouette of the tree.
    const s=((i*.61803398875+.043)%1)*.967,a=(i*.431422219%1)*TAU+rand()*.379
    const dx=cos(a),dz=sin(a),bend=rand()*.46-.23
    const Y=1.87+(high-1.86)*s
    const length=.247+reach*(.727+.453*rand())*pow(1-s,.68)
    const lift=.611*s-.92+.408*rand()
    const width=length*(.302+.176*rand())+.098
    const light=.938+rand()*.34
    const at=(t,l,h)=>{
       const r=length*t
       const x=l+bend*r*t
       return [dx*r+dz*x,Y+(lift*t+.611*t*t-.136*t*sin(PI*t))*length*.69+h,dz*r-dx*x]
    }
    function card(mid,tip,width,shade,roll){
       const n=lod===2?1:2
       for(let k=0;k<=n;k++){
          const t=k/n,pt=mid(t)
          const scale=width*(1-.27*t),q=p.length/3
          const color=base.clone().lerp(tips,.156+s*.474+.351*t)
          const radiance=light*shade*(.815+.369*t)
          for(const sign of [-1,1]){
             const l=sign*scale
             p.push(pt[0]+tip[0]*l,pt[1]+l*roll,pt[2]+tip[1]*l)
             uv.push((sign+1)*.5,t)
             c.push(color.r*radiance,color.g*radiance,color.b*radiance)
          }
          if(k)ix.push(q-2,q,q+1,q-2,q+1,q-1)
       }
    }
    card(t=>at(t,0,0),[dz,-dx],width,1,bend)
    if(lod===2)continue
    const n=lod?2:4
    for(let j=0;j<n;j++)for(const side of [-1,1]){
       const u=.093+.656*(j/n)+.037*side
       const w=width*(1-.56*u)*side
       const f=t=>at(u+t*.281,t*w,-abs(w)*(.67*t+.23*t*t)+.17*t)
       card(f,[.7*dz-.47*side*dx,-.7*dx-.47*side*dz],width*.579,.914+j*.067,-side*.281)
    }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setAttribute('color',new Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals()
 const result=[g,needles()];mesh.set(key,result);return result
}
export function pine(b,p,lod){
 const [g,m]=sprig(lod,p.flag%3),k=p.size
 b.put(g,p.x,p.y,p.z,k,k,k,p.tint,m,0,p.yaw)
 b.rod(p.x,p.y+3.5*k,p.z,.103*k,7.25*k,0x744d3c,'wood')
 b.rod(p.x,p.y+7.29*k,p.z,.037*k,(1.216+p.flag%3*.462)*k,0x805646,'wood')
 if(lod===2)return
 const a=b.at(p.x,p.y,p.z,p.yaw)
 a.rod(0,.97*k,0,.138*k,2.17*k,0x5d463a,'wood')
 if(!lod)for(let i=0;i<7;i++){
    const y=k*(1.732+.381*i),s=i*2.39996
    a.line([0,y,0],[cos(s)*.871*k,y-.143,sin(s)*.871*k],.031*k,0x5b4034,'wood')
 }
}
