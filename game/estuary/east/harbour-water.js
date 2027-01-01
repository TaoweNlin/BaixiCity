// Both water courts use the native refraction and caustics pass. Their
// survey rings are convex. A centre fan lets the wet rim be interpolated
// independently of each side's arclength.
import {PI,turn,Pad,seq,add,norm,cross,blue,steel,ink,mist,frost,light,sea,sun} from './skin.js'
import {waterMaterial} from '../../shops/research/fountain/material.js'
export function skinWater(b,loop,level){
 const pad=new Pad()
 for(const [name,y]of [['bed',.039],['pool',level]]){
   const m=pad.bucket(0xffffff,waterMaterial(name))
   m.color=[]
   for(const [i,[x,z]]of [[0,0],...loop].entries()){
      m.p.push(x,y,z)
      m.uv.push(x,z)
      m.color.push(0,i===0?0:1,0)
      if(i)m.ix.push(0,i,1+i%loop.length)
   }
 }
 pad.commit(b)
}

// Local transported frames for hoses, inflatable collars and curved rails.
export function tube(pad,path,radius,tint,kind='metal',sides=7,up=[0,1,0]){
 const rings=path.map((p,i)=>{
   const a=path[Math.max(0,i-1)],c=path[Math.min(path.length-1,i+1)]
   const T=norm(add(c,a,-1)),raw=cross(up,T)
   const N=norm(Math.hypot(...raw)<1e-6?cross([1,0,0],T):raw),B=cross(T,N)
   const r=typeof radius==='number'?radius:radius(i/(path.length-1))
   return seq(sides,t=>add(add(p,N,r*Math.cos(t*turn)),B,r*Math.sin(t*turn)))
 })
 pad.grid(rings,tint,kind,{wrap:true})
}

export function shoreStep(b,pad,lod,x,z,height,angle){
 const p=b.at(x,0,z,angle)
 for(const s of [-1,1]){
    const leg=seq(lod?5:9,t=>[-.344*s,height+.521+.314*Math.sin(t*PI),.27+.318*Math.cos(t*PI)])
    const pts=[[-.344*s,height,.588],...leg,[-.344*s,.146,-.048]]
    const q=new Pad()
    tube(q,pts,.042,mist,'metal',lod?5:9,[1,0,0]);q.commit(p)
    if(!lod)p.rod(-.344*s,height+.033,.59,.09,.082,steel,'metal')
 }
 for(const y of [.28,.551])p.rod(0,y,-.048,.071,.773,steel,'metal',0,PI/2)
}
export function lifesaver(p,lod){
 p.box(0,1.179,0,.893,1.099,.132,blue,'metal')
 p.box(0,1.615,.068,.765,.094,.041,frost,'paint')
 p.box(0,.564,0,.147,1.067,.118,steel,'metal')
 if(lod===2){
   p.box(0,1.127,.098,.644,.651,.097,0xfe6634,'paint')
   return
 }
 const pad=new Pad()
 for(let j=0;j<4;j++){
    for(const alert of [false,true]){
       const a=(j*.5+(alert?0:.095))*PI,b=(j*.5+(alert?.095:.5))*PI
       const arc=seq(alert?3:lod?4:9,t=>{
          const u=a+(b-a)*t
          return [.318*Math.cos(u),1.117+.318*Math.sin(u),.164]
       })
       tube(pad,arc,alert?.082:.079,alert?frost:0xff5529,'rubber',lod?5:8,[0,0,1])
    }
 }
 pad.commit(p)
 if(!lod){
    p.box(0,.081,0,.391,.166,.317,mist,'metal')
    p.box(0,.682,.114,.732,.074,.073,light,'lit')
    for(const s of [-1,1])p.rod(s*.301,.853,.127,.052,.232,sun,'metal',PI/2)
 }
}
export function bollard(b,x,z,h,lod){
 const q=b.at(x,h,z)
 q.box(0,.075,0,.468,.141,.356,steel,'metal')
 q.rod(0,.221,0,.118,.298,blue,'metal')
 q.rod(0,.378,0,.182,.101,sun,'paint')
 if(!lod)for(const s of [-1,1])q.rod(s*.168,.152,0,.031,.038,mist,'metal')
}
