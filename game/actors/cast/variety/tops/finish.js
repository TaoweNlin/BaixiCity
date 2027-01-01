import {pi,tint,grid,ring,mix,bell,clamp,stroke,signs} from '../../tops/cut.js'

export const bone=0xfff3df,gold=0xffcb78,ink=0x313347
export function finish(d){
 const {F,size,lod,piece,surface,sample,top}=d
 const pins=piece('hardware',0,'metal')
 const line=lod<2&&d.index!==2?piece('stitching',0,'detail'):null
 function face(b,nu,nv,pattern,c,reverse=false,seat=null){
    const start=b.count
    grid(b,nu,nv,(u,v,i,j)=>{
       const [x,y,lift=1,k=1]=pattern(u,v,i,j)
       const [p,w,q]=surface(x,y,lift)
       return [p,tint(typeof c==='function'?c(u,v,i,j):c,clamp(k*(.44+.56*q),.23,1.34)),w,.13]
    },reverse)
    if(seat===null)return
    // A returned perimeter embeds the edges of a flap or a stud into
    // its support, so the side camera sees material instead of a gap.
    const path=[]
    const add=(i,j)=>path.push(start+j*(nu+1)+i)
    for(let i=0;i<nu;i++)add(i,0)
    for(let j=0;j<nv;j++)add(nu,j)
    for(let i=nu;i>0;i--)add(i,nv)
    for(let j=nv;j>0;j--)add(0,j)
    if(reverse)path.reverse()
    const inner=path.map(i=>{
       const p=i*3,x=b.points[p],y=b.points[p+1],z=b.points[p+2]
       const support=surface(x,y,seat)[0][2]
       const dye=b.colors.slice(p,p+3).map(x=>x*.57)
       return b.v(x,y,Math.min(z-.27,support),dye,b.weights[i],{edge:.24})
    })
    for(let i=0;i<path.length;i++){
       const j=(i+1)%path.length
       b.q(path[i],path[j],inner[j],inner[i])
    }
 }
 function trace(b,n,path,c,width,flip=false){
   stroke(b,n,(t,u)=>{
      const [x,y,z=1]=path(t,u*width)
      return surface(x,y,z)
   },c,flip)
 }
 function button(x,y,r,z=2,colour=gold){
   const n=size(6,4,2)
   face(pins,n,n,(u,v)=>{
     const i=u*2-1,j=v*2-1,s=Math.max(Math.abs(i),Math.abs(j))
     const X=i*Math.sqrt(1-.48*j*j),Y=j*Math.sqrt(1-.48*i*i)
     return [x+r*X,y+r*Y,z+.43+r*.36*(1-s*s),.85-.27*j+.33*bell((X+.33)/.26)]
   },(u,v)=>u===0||v===0||u===1||v===1?0x775044:colour,false,-.12)
   if(!lod&&r>2.3)trace(pins,3,(t,u)=>[x+r*(-.37+t*.42),y-r*.36+u,z+r*.36+.83],0xfff1cf,.68)
 }
 function band(b,tone,height,facing=0){
    const rails=lod?[[0,.1],[.1,1.24],[.97,.78],[1,.14]]:
       [[0,.16],[.024,.69],[.078,1.28],[.18,.96],[.79,.94],[.94,1.22],[1,.09]]
    ring(b,size(54,32,18),rails.length-1,(a,v,i,j)=>{
       const [t,dz]=rails[j]
       const y=mix(top-height+Math.cos(a)*facing,top+1.95,t)
       const [p,w]=sample(a,y,dz)
       const k=(j===0||j===rails.length-1?.53:.88)+.14*Math.cos(a)
       return [p,tint(tone,k),w]
    })
 }
 function shirtCollar(b,tone,scale=1){
    for(const side of signs){
       const coords=(u,v)=>{
          const t=Math.sin(pi*v),left=mix(2,15*scale,v),right=mix(F?18.5:24,22*scale,v)+7.5*t
          const h=mix(.98+3.8*u,31.8*scale-u*4.57,v)
          return [side*mix(left,right,u),top+h]
       }
       face(b,size(8,5,3),size(11,7,4),(u,v)=>{
         const [x,y]=coords(u,v)
         return [x,y,3.2+2.73*Math.sin(pi*u)+1.32*Math.sin(pi*v),.83+.27*u-.24*v]
       },tone,side<0,-.07)
       if(lod<2)for(const rail of [.081,.915]){
          trace(line,size(11,7,4),(v,z)=>{
            const [x,y]=coords(rail+z/18,v)
            return [x,y,4.02+2.73*Math.sin(pi*rail)+1.32*Math.sin(pi*v)]
          },0xc19c88,.55,side<0)
       }
    }
 }
 function welt(b,x,y,W,H,side,tone,z=1.34,round=0){
    function panel(u,v,raise=0){
       const flap=round*v*v*(1-2*Math.abs(u-.5))
       return [side*(x+W*(u-.5)),y+H*v+flap,z+1.37*Math.sin(u*pi)*Math.sin(pi*v)+raise]
    }
    face(b,size(8,5,3),size(8,4,2),(u,v)=>{
       const [x,y,l]=panel(u,v)
       return [x,y,l,u===0||u===1||v===1?.45:.98-.26*bell((v-.164)/.074)]
    },tone,side<0,-.02)
    if(lod<2){
       for(const a of [.085,.913])trace(line,7,(v,u)=>panel(a+u/W,.16+v*.78,.57),0xbaac9f,.58,side<0)
       trace(line,9,(t,u)=>panel(t,.92+u/H,.79),0xbaac9f,.61,side>0)
    }
 }
 return {pins,line,face,trace,button,band,shirtCollar,welt}
}
