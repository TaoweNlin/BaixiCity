import {coutureDetails} from './couture.js'
import {neckline} from './collar.js'
import {BufferGeometry,BufferAttribute,Vector3,Color} from 'three'
import {surface,strapY,gaiterY} from './legs.js'
const V=(...v)=>new Vector3(...v)
const TAU=Math.PI*2
const colours=new Map()
function linear(col){
 if(!colours.has(col))colours.set(col,new Color(col).toArray())
 return colours.get(col)
}
class Pattern{
 constructor(){this.p=[];this.c=[];this.j=[];this.w=[];this.f=[];this.zone=[];this.index=[]}
 vertex(pt,col,layer='woven'){
  this.p.push(pt.x*.001,pt.y*.001,pt.z*.001)
  this.c.push(...linear(col))
  this.j.push(this.bone,0,0,0);this.w.push(255,0,0,0)
  this.f.push(...(layer==='metal'?[23,223,238,7]:layer==='glass'?[6,154,187,0]:[166,93,33,6]))
  this.zone.push(3)
 }
 patch(m,n,point,reverse=false,wrap=true){
   const start=this.p.length/3,width=m+Number(!wrap)
   for(let j=0;j<=n;j++)for(let i=0;i<width;i++){
     const a=start+j*width+i,b=start+j*width+(i+1)%width
     point(i/m,j/n,j)
     if(j<n&&i<m){
       if(reverse)this.index.push(a,a+width,b,b,a+width,b+width)
       else this.index.push(a,b,a+width,b,b+width,a+width)
     }
   }
 }
 band(side,base,rows){
   this.patch(72,rows.length-1,(u,v,j)=>{
     const theta=TAU*u,[offset,r,col]=rows[j],y=base(theta)+offset
     this.vertex(V(...surface(side,y,theta,r)),col)
   },side<0)
 }
 plate(mid,u,v,w,h,d,r,tone,edge,finish='glass'){
   // Keep the bevel and both caps on a shared rim. A ring collapsed onto
   // the centre will lose triangles after conversion to float positions.
   const n=u.clone().cross(v).normalize()
   const nx=w>h?10:6,ny=w>h?6:10
   const perimeter=[]
   for(let x=0;x<nx;x++)perimeter.push([x,0])
   for(let y=0;y<ny;y++)perimeter.push([nx,y])
   for(let x=nx;x>0;x--)perimeter.push([x,ny])
   for(let y=ny;y>0;y--)perimeter.push([0,y])
   const rows=perimeter.length
   const at=this.p.length/3
   const inset=Math.min(.88,r*.43,d*.62)
   const rings=[[-d,inset],[-.65*d,.1*inset],[.48*d,0],[d*.92,.55*inset],[d+.01,inset]]
   const coord=(a,b,nb,extent,radius)=>{
     const i=Math.min(a,nb-a),s=a*2<nb?-1:1
     if(i>=2)return (extent-radius)*(2*(a-2)/(nb-4)-1)
     const sector=Math.min(b,2)
     const k=i===0?Math.cos((2-sector)*Math.PI/8):Math.sin(Math.PI/8)
     return s*(extent-radius+radius*k)
   }
   const point=(i,j,k)=>{
     const [z,s]=rings[k],radius=r-s
     const x=coord(i,Math.min(j,ny-j),nx,w/2-s,radius)
     const y=coord(j,Math.min(i,nx-i),ny,h/2-s,radius)
     const p=mid.clone().addScaledVector(u,x).addScaledVector(v,y).addScaledVector(n,z)
     this.vertex(p,k<=2?edge:tone,finish)
   }
   const quad=(a,b,c,d)=>this.index.push(a,b,c,a,c,d)
   for(let k=0;k<rings.length;k++){
      for(let m=0;m<rows;m++){
        const [i,j]=perimeter[m]
        point(i,j,k)
        const a=at+rows*k+m,b=at+rows*k+(m+1)%rows
        if(k)quad(a-rows,b-rows,b,a)
      }
   }
   for(const k of [0,rings.length-1]){
     const id=(x,y)=>y*(nx+1)+x
     const grid=new Int32Array((nx+1)*(ny+1))
     perimeter.forEach(([x,y],q)=>grid[id(x,y)]=at+k*rows+q)
     for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){
        grid[id(i,j)]=this.p.length/3
        point(i,j,k)
     }
     for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const a=grid[id(i,j)],b=grid[id(i+1,j)],c=grid[id(i+1,j+1)],d=grid[id(i,j+1)]
        if(k)quad(a,b,c,d)
        else quad(a,d,c,b)
     }
   }
 }
 slash(p,u,v,w,h,col){
   const n=u.clone().cross(v).normalize()
   this.patch(1,1,(i,j)=>this.vertex(p.clone().addScaledVector(u,(i-.5)*w+(j-.5)*h*.45)
     .addScaledVector(v,(j-.5)*h).addScaledVector(n,.45),col,'glass'),false,false)
 }
 tube(path,steps,rx,ry,col){
   this.patch(12,steps,(u,t)=>{
     const p=path(t),dir=path(Math.min(1,t+.002)).sub(path(Math.max(0,t-.002))).normalize()
     const a=V(0,0,1).cross(dir).normalize(),b=dir.clone().cross(a)
     this.vertex(p.addScaledVector(a,rx*Math.cos(u*TAU)).addScaledVector(b,ry*Math.sin(u*TAU)),col)
   })
 }
 geometry(){
   const g=new BufferGeometry()
   g.name='Qinglan.03 / utility strap, zip and gaiters'
   for(const [id,list,type,size,norm] of [
     ['position',this.p,Float32Array,3,false],['color',this.c,Float32Array,3,false],
     ['skinIndex',this.j,Uint8Array,4,false],['skinWeight',this.w,Uint8Array,4,true],
     ['finish',this.f,Uint8Array,4,true],['drapeZone',this.zone,Uint8Array,1,false]]){
       g.setAttribute(id,new BufferAttribute(new type(list),size,norm))
   }
   g.setIndex(this.index);g.computeVertexNormals()
   return g
 }
}
function tag(cut){
 const theta=.69,centre=V(...surface(-1,strapY(theta),theta,5.6))
 const n=V(-.748,0,.664).normalize()
 const u=V(n.z,-.212,-n.x).normalize(),v=n.clone().cross(u)
 const at=(x,y,z)=>centre.clone().addScaledVector(u,x).addScaledVector(v,y).addScaledVector(n,z)
 cut.plate(centre,u,v,59,36,4.4,8.4,0x989fb6,0x1d2136,'metal')
 cut.plate(at(0,0,4.5),u,v,53.7,30.9,2.6,6.5,0x303852,0x0c1726)
 cut.plate(at(0,0,7.2),u,v,47,24,1,4,0x384260,0x263049)
 for(const x of [-5.1,5.1])cut.slash(at(x,0,8.3),u,v,6.65,15,0x49fbff)
 const vertical=V(0,1,0),cross=V(n.z,0,-n.x)
 cut.plate(at(-6,-21,3),cross,vertical,10,15,2.9,2.9,0xffb139,0x9c5423,'metal')
 cut.plate(at(-6,-43,.5),cross,vertical,15,46,3.45,3.2,0xff8520,0xa5411b)
 cut.plate(at(-6,-39,4),cross,vertical,6.4,27,.8,2.6,0xffad31,0xf47217)
 cut.plate(at(-6,-27,4.8),cross,vertical,4,11,.8,1.7,0x814432,0xa03a16)
}
function sock(cut,side){
 const ankle=()=>153
 cut.band(side,ankle,[[-98,-1,0x232641],[-88,3.4,0x20233c],[-42,4.7,0x2a2f51],
   [-11,4.35,0x343957],[0,4,0x2d3251],[4,4,0x252746]])
 cut.band(side,ankle,[[-12,3.3,0x421f23],[-12,6,0x7c3526],[-7,7,0xf16523],
   [5,7,0xff892b],[6,6.7,0xffab34],[8,6,0xff9a31],[10,5,0xf67122],[10,-.6,0xad5026]])
}
function ankleWrap(cut){
 const base=()=>153
 cut.patch(72,11,(u,t,j)=>{
    const a=TAU*u,y=base()+t*(gaiterY(a)-base())
    cut.vertex(V(...surface(1,y,a,3.6+.62*Math.cos(t*8)+.61*Math.sin(3*a+t*7))),
      j===0?0x242741:0x343959)
 })
 cut.band(1,gaiterY,[[-12,3.9,0x252746],[-10,4.86,0xb7bdde],[-9,4.96,0xf9f7ff],
  [-4,4.86,0xf3f3ff],[-3,4.8,0x515779],[-2,4.76,0x2c314e],[1,4.31,0x171a31],[2,-.5,0x181e37]])
 cut.band(1,base,[[5,4.7,0x211e34],[8,5.6,0x191c33],[11,5,0x191c33],[13,3,0x25243b]])
 for(const m of [.27,.55]){
    cut.patch(7,7,(i,j)=>{
      const a=m+.193*(i-.5)+.366*(j-.5)
      cut.vertex(V(...surface(1,199+(j-.5)*22,a,5.6)),0x38d5ed,'glass')
    },false,false)
 }
 const p=V(...surface(1,163,1.693,1.74))
 cut.tube(t=>p.clone().add(V(4*t+22.6*Math.sin(t*Math.PI)**2+9.7*Math.sin(t*TAU),43.2*Math.sin(t*Math.PI),12.8*Math.sin(t*TAU))),38,3.2,4.85,0xff781e)
}
export function accessories(source){
 const cut=new Pattern()
 neckline(cut,source)
 cut.bone=9
 cut.band(-1,strapY,[[-12,-1,0x23263a],[-12,1,0x1a1e35],[-11,2.5,0x282d46],
   [-9,2.9,0x272d47],[-7,3,0x343956],[8,3,0x353955],[10,2.77,0x424966],
   [11,2.3,0x232841],[12,.91,0x181d33],[12,-1,0x181d33]])
 tag(cut)
 cut.bone=10;sock(cut,-1)
 cut.bone=18;sock(cut,1);ankleWrap(cut)
 coutureDetails(cut,source)
 const assembly=cut.geometry()
 assembly.userData.pattern={seams:cut.seams,start:cut.innerStart,end:cut.innerEnd}
 return assembly
}
