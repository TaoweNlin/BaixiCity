// Re-use nursery meshes, not hundreds of individual render objects. Blades
// arc about a midrib; flowers have a five petal corolla and a pollen cup.
import {BufferGeometry,Float32BufferAttribute,Color,DoubleSide,MeshStandardMaterial} from 'three'
import {seeded,TAU,PI} from '../../library/kit.js'
const material=new MeshStandardMaterial({roughness:.819,vertexColors:true,side:DoubleSide})
material.name='湾道 · 灌木和海滨小花'
export {material as shrubMaterial}
const {sin,cos,pow,max,min}=Math
const cache=new Map()
const flower=[0xff4662,0xffca44,0xe6e7ff,0xff7bbb,0x95ccff,0xffb852]
const tones=[[0x296335,0x95b446],[0x155d4c,0x57b682],[0x225b35,0xc0d84f],[0x136b42,0x7ab94d]]
function make(j,lod){
 const key=j+8*lod
 if(cache.has(key))return cache.get(key)
 const r=seeded(61785+398*j),p=[],c=[],indices=[]
 const [u,v]=tones[j%4].map(k=>new Color(k))
 const corolla=new Color(flower[j]),pollen=new Color(0xffdc58)
 function add(x,y,z,t,l=1){
   p.push(x,y,z);c.push(t.r*l,t.g*l,t.b*l);return p.length/3-1
 }
 // The dark base stays identical while the tips acquire their own contours.
 const oval=(l,a,w,h,col)=>{
   const P=add(l,.026,a,col,.707)
   let k=P
   for(let m=0;m<=5;m++){
      const y=m/5,rim=w*pow(sin(PI*y),.699)
      for(let i=0;i<8;i++){
         const s=TAU*i/8,W=rim*(1+.127*sin(4.418*i+m*1.5))
         const q=add(l+W*cos(s),y*h-.044,a+W*.831*sin(s),col,.471+y*.889)
         if(m>0){const t=i===7?q-7:q+1;indices.push(q-8,t-8,q,q,t-8,t)}
      }
   }
 }
 oval(-.281,0,.642,.917+j*.052,u)
 oval(.342,.033,.548,.783,v.clone().lerp(u,.59))
 if(lod<2){
   const n=lod?44:128
   for(let i=0;i<n;i++){
      const t=i/n,q=2.399*i,jitter=r()*.15
      const h=.31+.78*t+.193*jitter
      const a=.66*cos(q)*Math.sqrt(1-t),d=.47*sin(q)*Math.sqrt(1-t)
      const color=u.clone().lerp(v,.167+.38*t+.427*r())
      const width=.094+.144*r(),L=.217+.215*r()
      const knots=lod?2:4
      for(let k=0;k<=knots;k++){
        const b=k/knots,x=a+b*L*cos(q),z=d+b*L*sin(q)
        const y=h+.132*sin(b*PI)+(.16+t*.158-jitter)*b
        const W=width*pow(sin(PI*b),.741)
        const m=add(x-W*sin(q),y-.28*W,z+W*cos(q),color,.674+.425*b)
        add(x,y+.026*W,z,color,.762+.596*b)
        add(x+W*sin(q),y-.34*W,z-W*cos(q),color,.63+.394*b)
        if(k>0)for(let l=m;l<=m+1;l++)indices.push(l-3,l,l+1,l-3,l+1,l-2)
      }
   }
 }
 const flowers=j===1?2:j===4?7:13
 for(let k=0;k<flowers;k++){
    const a=TAU*r(),rad=.218+.487*r(),d=.068+.072*r()
    const x=rad*1.124*cos(a),z=rad*.765*sin(a)
    const y=1.258-.634*rad*rad+.184*r()-(x>.37?.21:0)
    const ang=r()*PI
    const count=lod===2?1:lod?3:5
    const middle=add(x,y,z,pollen,1.33)
    if(lod===2){
       for(let i=0;i<4;i++)add(x+d*cos(i*PI*.5),y+.038+.061*sin(i*PI*.5),z+d*sin(i*PI*.5),corolla,1.31)
       for(let k=0;k<4;k++)indices.push(middle,middle+1+k,middle+1+(k+1)%4)
    }else for(let i=0;i<count;i++){
       const u=ang+TAU*i/count,v=u+.689
       const f=add(x+.76*d*cos(u),y+.33*d+.205*d*cos(a-u),z+.76*d*sin(u),corolla)
       add(x+d*cos(v),y+.612*d+.309*d*cos(a-v),z+d*sin(v),corolla,1.455)
       add(x+.638*d*cos(v+.578),y+.211*d,z+.638*d*sin(v+.578),corolla,1.17)
       indices.push(middle,f,f+1,middle,f+1,f+2)
    }
 }
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(p,3))
 geo.setAttribute('color',new Float32BufferAttribute(c,3))
 geo.setAttribute('uv',new Float32BufferAttribute(new Float32Array(p.length/3*2),2))
 geo.setIndex(indices);geo.computeVertexNormals()
 cache.set(key,geo)
 return geo
}
export function shrub(b,x,y,z,seed,lod,size=1){
 const r=seeded(seed),h=.462+.491*r()
 const k=seed%6
 b.put(make(k,lod),x,y,z,(1.11+r()*.49)*size,h*size,(.813+r()*.382)*size,0xffffff,material,0,r()*TAU)
}
