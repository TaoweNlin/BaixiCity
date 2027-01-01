import {P,T,sin,cos,lerp,blend,spin,plus,sub,unit,cross,pearl,satin,leaf,tube,stone,white,bronze,membrane,clearPane} from './form.js'

const sailInk=[0xff6928,0xffb731,0xff8a32,0xff465c,0xff7336,0xffcd36,0xff9028,0xff6a79]

// One continuous roll follows all four edges of a wing. Each section is
// shared by both adjacent spans, including the tight turns at the tips.
function rolledEdge(g,warp,strips,ribs,sides){
 const path=[]
 const add=(u,v)=>path.push({p:warp(u,v,-.08),r:.114+.104*v})
 for(let i=0;i<strips;i++)add(i/strips,1)
 for(let i=ribs;i>0;i--)add(1,i/ribs)
 for(let i=strips;i>0;i--)add(i/strips,0)
 for(let i=0;i<ribs;i++)add(0,i/ribs)
 const n=path.length,offset=g.p.length/3
 for(let i=0;i<n;i++){
    const {p,r}=path[i]
    const left=unit(...sub(p,path[(i+n-1)%n].p))
    const right=unit(...sub(path[(i+1)%n].p,p))
    const dir=unit(...plus(left,right))
    const u=unit(...cross(dir,[0,1,0])),v=cross(dir,u)
    for(let j=0;j<sides;j++){
       const a=T*j/sides
       const normal=plus(u.map(q=>q*cos(a)),v,sin(a))
       g.vertex(plus(p,normal,r),normal,[i/n,j/sides],white)
    }
 }
 for(let i=0;i<n;i++){
    const a=offset+i*sides,c=offset+((i+1)%n)*sides
    for(let j=0;j<sides;j++){
       const k=(j+1)%sides
       g.idx.push(a+j,a+k,c+k,a+j,c+k,c+j)
    }
 }
}

// Flaring fabric in two curvatures. Joists follow the fabric exactly;
// twin stainless fins lean on a fork set back from the clear roof edge.
export function wing(m,x,z,heading,wide,deep,rootY,crestY,style=0){
 const lod=m.lod
 const rise=crestY-rootY
 const warp=(u,v,h=0)=>{
  const w=u*2-1
  const swell=1-w*w
  const a=wide*(w*.5+.085*(v-.5)*(style===1?-1:1))*(.752+.248*v)
  const b=deep*((.303+.702*swell)*v-.21+.048*w)
  const [xx,zz]=spin(x,z,heading,a,b)
  const pitch=.507+.202*v*v+.219*swell+.077*w*w*v+.052*w+.03*sin(w*P*1.12+v*.787)
  return [xx,rootY+pitch*rise+h,zz]
 }
 const strips=[16,8,4][lod],ribs=[4,2,1][lod]
 const lip=lod===2?.273:.131
 const sheet=m.page(membrane),cap=m.page(pearl)
 for(let j=0;j<strips;j++){
  const l=j/strips,r=(j+1)/strips
  for(let k=0;k<ribs;k++){
    const a=k/ribs,b=(k+1)/ribs
    const cell=lod===2?3*j:Math.floor((j+.5)*16/strips)
    const id=(cell+style*3+(k>=ribs*.5?1:0))%8
    const shade=sailInk[id],other=sailInk[(id+(k===1?5:1))%8]
    const panel=(x,z,v,w)=>{
      if((j+k)%2){
       sheet.tri(x,z,w,shade)
       sheet.tri(w,z,v,other)
      }else{
       sheet.tri(x,z,v,shade)
       sheet.tri(x,v,w,other)
      }
    }
    panel(warp(l,a),warp(l,b),warp(r,b),warp(r,a))
    panel(warp(l,a,-lip),warp(r,a,-lip),warp(r,b,-lip),warp(l,b,-lip))
    if(j===0)cap.quad(warp(l,a,-lip),warp(l,b,-lip),warp(l,b),warp(l,a),white)
    if(j===strips-1)cap.quad(warp(r,b,-lip),warp(r,a,-lip),warp(r,a),warp(r,b),white)
  }
  cap.quad(warp(l,1,-lip),warp(r,1,-lip),warp(r,1),warp(l,1),white)
  cap.quad(warp(r,0,-lip),warp(l,0,-lip),warp(l,0),warp(r,0),white)
 }
 const braces=[.252,.748]
 for(const u of braces){
   const head=warp(u,.132,-.24),toe=warp(u,0)
   const p=[toe[0],rootY,toe[2]]
   const q=blend(p,head,.61)
   if(lod===2)m.pipe(p,head,.211,white,pearl,4,.148)
   else{
    m.pipe(p,q,.321,white,pearl,8,.243)
    m.pipe(q,warp(u-.132,.025,-.122),.226,white,pearl,6,.092)
    m.pipe(q,warp(u+.132,.025,-.122),.226,white,pearl,6,.092)
    m.pipe(q,warp(u,.746,-.128),.229,white,pearl,6,.103)
    if(lod===0){
     m.pipe([p[0],rootY+.014,p[2]],[p[0],rootY+.49,p[2]],.318,bronze,satin,8,.283,true)
     m.pipe(warp(u,.122,-.176),warp(u,.957,-.15),.105,white,pearl,6,.058)
     for(const k of [-1,1]){
       const toe=blend(q,warp(u,.746,-.128),.426)
       m.pipe(toe,warp(u+k*.178,.861,-.132),.083,white,pearl,5,.042)
     }
    }
   }
 }
 if(lod===2)return
 rolledEdge(cap,warp,strips,ribs,lod?4:8)
 if(lod===0){
   for(let j=0;j<strips;j++){
     const a=j/strips,b=(j+1)/strips
     m.pipe(warp(a,1,-.286),warp(b,1,-.286),.048,0xffe69b,tube,5)
     m.pipe(warp(a,.154,-.178),warp(b,.154,-.178),.079,white,pearl,6)
     for(let k=0;k<ribs;k++){
      const u=k/ribs,v=(k+1)/ribs
      const radius=j%3===0?.067:.029
      m.pipe(warp(a,u,-.132),warp(a,v,-.132),radius,white,pearl,4,radius*.65)
      if(k%2===0)m.pipe(warp(a,u,-.145),warp(b,v,-.145),.027,white,pearl,4)
     }
   }
 }
}

export function foliage(m,x,y,z,span,h=1.7,seed=1){
 const radius=span*.5
 const g=m.page(leaf)
 const sides=m.lod===0?7:5
 const top=[x+.061*h*sin(seed),y+h,z+.073*h*cos(seed)]
 const base=[x,y,z]
 const q=(t,e)=>{
   const side=(e?.713:1)*radius*(.98+.112*sin(seed+3*t))
   return [x+side*sin(t+seed),y+h*((e?.805:.392)+.123*sin(3*t+seed+.6*e)),z+side*.812*cos(t+seed)]
 }
 for(let j=0;j<sides;j++){
   const a=T*j/sides,b=T*(j+1)/sides
   const col=[0x409453,0x62b158,0x84c85b,0x47a964,0x86c85d][(seed+j)%5]
   const l=q(a,0),r=q(b,0)
   if(m.lod)g.tri(l,r,top,col)
   else{
      const v=q(a,1),u=q(b,1)
      g.tri(r,l,base,0x34724e)
      g.tri(l,r,v,col)
      g.tri(v,r,u,j%2?0x549754:col)
      g.tri(v,u,top,j%3?0x94c85a:0x7dc259)
   }
 }
}
export function terracePalm(m,x,y,z,h=3.6,angle=0){
 const tip=[x+.133*h*cos(angle),y+h*.708,z+.133*h*sin(angle)]
 const g=m.page(leaf)
 m.pipe([x,y,z],tip,h*.036,0xb38560,stone,m.lod?4:6,h*.022)
 if(!m.lod)m.pipe(blend([x,y,z],tip,.84),tip,h*.027,0x96805b,stone,6,h*.057)
 const blade=(a,b,c,col)=>{
   g.tri(a,b,c,col)
   g.tri(b,a,c,col)
 }
 const colors=[0x218249,0x60b33e,0x369c52,0x9dd83b,0x7ccf4c]
 for(let j=0;j<(m.lod?7:13);j++){
   const a=angle+j*2.4,k=j%5
   const r=h*(.552-.033*k)
   const q=(u,v)=>{
     const t=u*r,w=sin(u*P)*r*.221*v
     const height=tip[1]+h*((.32+k*.057)*u-(.551-k*.036)*u*u)-abs(v)*.055*h*sin(P*u)
     return [tip[0]+cos(a)*t-sin(a)*w,height,tip[2]+sin(a)*t+cos(a)*w]
   }
   if(m.lod){
     const u=q(.44,-1),v=q(.44,1)
     blade(tip,u,v,colors[k])
     blade(v,u,q(1,0),colors[k])
     continue
   }
   for(const v of [-1,1]){
     const mid=q(.507,0),left=q(.315,v*.873),right=q(.674,v*.898),end=q(1,0)
     const color=colors[v===1?k:Math.max(k-1,0)]
     blade(tip,mid,left,color)
     blade(mid,right,left,color)
     blade(mid,end,right,color)
     if(j%2===0){
       const f=q(.825,v*.548)
       blade(right,q(.537,.267*v),f,color)
     }
   }
 }
}
const abs=Math.abs
export function guard(m,w,a,b,base,d=0,tall=1.12){
 const g=m.page(m.lod?satin:clearPane),height=base+tall
 w.panel(g,d,base+.074,tall-.164,0x79c3d1,a,b,{smooth:true})
 w.profile(m.page(),[[d-.055,height-.122],[d+.05,height-.122,white],[d+.05,height,white],[d-.077,height,white]],a,b)
 if(m.lod)return
 const n=Math.max(1,Math.ceil((b-a)/1.87))
 for(let j=0;j<n;j++){
  const u=lerp(a,b,j/n)
  const f=w.base(m.b,u,d+.041,base)
  f.box(0,tall*.5-.039,0,.049,tall-.078,.072,0x9abac9,'metal')
 }
}

// Low beds with a continuous coping. Leave the roof doors and service
// clearances open by delimiting each run instead of wrapping the roof.
export function planters(m,w,from,to,y,d,seed,tropical=false,flowering=null){
 const stoneEdge=m.page(stone)
 const dark=m.page(leaf)
 w.profile(stoneEdge,[[d,y],[d,y+.63,0xe2e5db],[d-.91,y+.63,white],[d-.91,y,0xf7e8ce]],from,to)
 w.band(dark,d-.82,y+.64,d-.08,y+.64,0x3a6d3b,from,to)
 for(const i of [from,to]){
   const l=w.pos(i,d,y),r=w.pos(i,d-.91,y),top=[0,.63,0]
   if(i===from)stoneEdge.quad(r,l,plus(l,top),plus(r,top),white)
   else stoneEdge.quad(l,r,plus(r,top),plus(l,top),white)
 }
 const n=Math.ceil((to-from)/(m.lod?3.65:1.21))
 for(let j=0;j<n;j++){
   const p=w.pos(lerp(from,to,(j+.5)/n),d-.42,y+.55)
   const size=.843+.274*sin(j*2.062+seed)+(tropical?.247:0)
   if(!m.lod&&flowering){
      flowering(m,...p,.732,size*.863,seed+j,j%5===0?0:j%3===0?1:2,8)
      continue
   }
   foliage(m,...p,m.lod?3.76:1.676,size,j+seed)
   if(!tropical&&!m.lod&&j%10===4)terracePalm(m,...p,3.16+.519*cos(j*2+seed),j*.746)
   if(tropical&&!m.lod&&j%4===0){
     const c=plus(p,[.27*sin(j),size*.61,.27*cos(j)])
     const tint=sin(j+seed)>.12?0xff4c86:0xff9442
     for(let i=0;i<6;i++){
       const a=P*i/3,b=P*(i+1)/3
       const petal=t=>plus(c,[.38*cos(t),.146*sin(2*t+seed)+.148,.326*sin(t)])
       dark.tri(petal(b),petal(a),plus(c,[0,.38,0]),tint)
       dark.tri(petal(a),petal(b),plus(c,[0,-.173,0]),tint)
     }
   }
 }
}
