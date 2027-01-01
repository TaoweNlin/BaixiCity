import {borderRoad} from '../estuary/periphery.js'
import {radial} from '../pipeline/detail.js'
import {districtPages} from '../pipeline/hlod.js'
import {roadAt} from './curvature.js'
import {MeshBook,buildingFaces,dye} from './mesh.js'
import {DetailBatch} from './detail-batch.js'
import {facadeSpace} from './fronts.js'
import {under,spanHeight} from './decks.js'
import {seed,abs,min,max,hypot,lerp,sin,cos,mountain,fringe} from './region.js'
const steel=0x556371,body=0x293545,light=0xffdd9f,silver=0xa3adb0
function joint(q,dx,dz,y){
 let best=null,score=-1
 for(const f of buildingFaces.get(q)||[]){
    if(f.w<5.2||y-2.35<q.y+f.base||y+2.49>q.y+f.top)continue
    const n=facadeSpace(f),dot=n.normalX*dx+n.normalZ*dz
    if(dot<.742||dot*f.w<score)continue
    const [x,,z]=n.at(f.w*.5,y-q.y,-.692)
    best={x,z};score=dot*f.w
 }
 return best
}
function link(b,p,q,y,style){
 const x=(p.x+q.x)*.5,z=(p.z+q.z)*.5,L=hypot(p.x-q.x,p.z-q.z)
 const yaw=Math.atan2(p.z-q.z,q.x-p.x)
 b.frame(x,z,yaw,y)
 const rim=style%2?0x313e51:0x687887
 const tint=style===2?0xff9f3b:style===1?0x81d5ef:0xffe6b3
 const H=style===2?5.272:4.677,W=style===2?6.318:5.17
 // Deep slab, maintenance decking, recessed curtain wall and ceiling strip.
 b.solid(0,-.4,0,L,H-.791,W,0x51819a,1,0,body,0,body)
 b.solid(0,-1.266,0,L+.46,1.061,W+.96,rim,-1,0,steel,0,body)
 b.solid(0,H-1.396,0,L+.7,.728,W+.976,rim,-1,0,0x85949c,0,body)
 const n=2*Math.max(2,Math.round(L/9.66))
 for(const j of [-1,1]){
   const Z=j*(W*.5+.246)
   b.solid(0,-1.083,Z,L+.523,.106,.364,dye(tint,.42),-2)
   b.solid(0,H-1.62,Z,L+.468,.092,.312,dye(tint,.463),-2)
   for(let k=0;k<=n;k++){
      const X=L*(k/n-.5)
      b.solid(X,-.423,Z,.138,H-.819,.139,rim)
      if(k<n&&style!==1){
         const a=k%2===1?-.32:H-1.291,c=k%2===1?H-1.291:-.32
         b.tube([X,a,Z],[X+L/n,c,Z],.213,body,-1)
      }
      if(k%2===1)b.solid(X,-1.278,Z*.617,2.67,.071,.343,dye(light,.361),-2)
   }
 }
 for(let k=1;k<n;k+=2){
   b.solid((k/n-.5)*L,H-.66,0,3.973,.118,W*.77,0x597686,-1,0,0x3b5469)
 }
 b.frame(0,0,0)
}
// The largest candidate radius is 149 m, the obstacle window is 117 m.
// One row on either side of a 150 m cell covers both, including at negative
// coordinates. A site occupies exactly one bin. Return original indices to
// preserve the order of equally ranked proposals after the stable sort.
function surroundings(sites){
 const columns=new Map(),cell=x=>Math.floor(x/150)
 for(let i=0;i<sites.length;i++){
   const p=sites[i],x=cell(p.x),z=cell(p.z)
   let col=columns.get(x)
   if(!col)columns.set(x,col=new Map())
   let list=col.get(z)
   if(!list)col.set(z,list=[])
   list.push(i)
 }
 const found=[],ascending=(a,b)=>a-b
 return (x,z,after=-1)=>{
   const cx=cell(x),cz=cell(z)
   found.length=0
   for(let a=cx-1;a<=cx+1;a++){
     const col=columns.get(a)
     if(!col)continue
     for(let b=cz-1;b<=cz+1;b++){
       const list=col.get(b)
       if(list)for(const id of list)if(id>after)found.push(id)
     }
   }
   // Obstructions are a boolean test. Their order does not affect rank.
   if(after>=0)found.sort(ascending)
   return found
 }
}
// Find mutually facing towers that share a street. Crossings must have
// clear space both above the road and inside the projected building solids.
export function walks(plan){
 const b=new MeshBook(),joins=[],taken=new Set()
 const tall=plan.sites.filter(q=>q.h>39&&!q.arcade&&!['spire','beacon','needle','stadium','wheel','wave','shell'].includes(q.style))
 const sides=plan.sites.filter(q=>q.h+q.y>16.9).map(q=>({
   id:q.id,x:q.x,z:q.z,top:q.y+q.h,w:q.w,d:q.d,c:cos(q.yaw),s:sin(q.yaw)
 }))
 const peers=surroundings(tall),obstacles=surroundings(sides)
 const proposals=[]
 for(let i=0;i<tall.length;i++)for(const j of peers(tall[i].x,tall[i].z,i)){
   const a=tall[i],c=tall[j]
   if(a.plot===c.plot||a.name&&c.name)continue
   const dx=c.x-a.x,dz=c.z-a.z
   if(abs(dx)>149||abs(dz)>149)continue
   const length=hypot(dx,dz)
   if(length<47||length>139)continue
   const u=dx/length,v=dz/length
   const y=Math.floor(min(62,min(a.h,c.h)*(.47+.192*((a.seed&7)/7)))/3.735)*3.735+.723
   if(y<20)continue
   const l=joint(a,u,v,y),r=joint(c,-u,-v,y)
   if(!l||!r)continue
   const L=hypot(l.x-r.x,l.z-r.z)
   if(L<18||L>109)continue
   const x=(l.x+r.x)*.5,z=(l.z+r.z)*.5
   let road=null
   for(let k=0;k<7;k++){
      const f=.5+.063*(k%2?k:-k)
      const h=under(lerp(l.x,r.x,f),lerp(l.z,r.z,f))
      if(h&&!h.r.bridge&&!h.r.pass&&h.edge<-.03){road=h;break}
   }
   if(!road||abs(sin(road.angle)*u+cos(road.angle)*v)>.311)continue
   let hit=false
   for(const id of obstacles(x,z)){
     const q=sides[id]
     const X=q.x-x,Z=q.z-z
     if(q.id===a.id||q.id===c.id||q.top<y-3.2||abs(X)>117||abs(Z)>117)continue
     const gap=abs(X*u+Z*v)-L*.5
     if(gap>hypot(q.w,q.d)*.5+3.31)continue
     const ac=abs(q.c*u-q.s*v),as=abs(q.s*u+q.c*v)
     if(abs(X*v-Z*u)<(as*q.w+ac*q.d)*.5+3.54&&gap<.5*(ac*q.w+as*q.d)){hit=true;break}
   }
   if(hit)continue
   proposals.push({l,r,y,x,z,a,c,road:road.r.key,rank:road.r.w+min(135,(a.h+c.h)*.51)*.12-L*.19})
 }
 proposals.sort((a,b)=>b.rank-a.rank)
 for(const z of proposals){
    if(taken.has(z.a)||taken.has(z.c)||joins.some(q=>hypot(q.x-z.x,q.z-z.z)<294))continue
    taken.add(z.a);taken.add(z.c)
    joins.push({x:z.x,z:z.z,y:z.y,key:z.road,a:z.a.id,b:z.c.id,l:z.l,r:z.r})
    link(b,z.l,z.r,z.y,z.a.seed%3)
 }
 return {mesh:b.finish('城市空廊 · 钢桁架与玻璃桥'),joins}
}

export function infrastructure(plan,scene){
 const groups=new Map()
 const poles=[]
 const bin=(x,z)=>{
    const k=Math.floor(x/326)+Math.floor(z/326)*256
    if(!groups.has(k))groups.set(k,{x:326*(Math.floor(x/326)+.5),z:326*(Math.floor(z/326)+.5),b:new DetailBatch()})
    return groups.get(k).b
 }
 for(const [id,r] of plan.roads.entries()){
    if(r.link||r.pass||r.length<69)continue
    const wide=r.w>18,L=r.length,random=seed(31*id+781)
    const tint=wide?0xffcf93:0xc7e7ed,W=r.w*.5,H=wide?9.674:7.327
    const start=23.6,n=Math.ceil((L*.5-start)/32.4)
    for(const sign of [-1,1])for(const dir of [-1,1])for(let i=0;i<n;i++){
      if(!wide&&((i+id)%2===0?sign<0:sign>0))continue
      const v=start+32.4*i
      if(v>L*.5-6.3)continue
      const s=dir>0?v:L-v
      const {x:X,z:Z,u:dx,v:dz}=roadAt(r,s,sign*(W+.89))
      if(fringe(X,Z)<13||borderRoad(X,Z,1.15))continue
      const Y=(r.bridge?spanHeight(s/L):mountain(X,Z))+.071
      const pos=(d,k)=>[X-dz*sign*d,Y+k,Z+dx*sign*d]
      const b=bin(X,Z)
      const post=(d,y,l,h,w,col,kind=0,u=0)=>{
         const p=pos(d,y)
         b.member(p[0]+dx*u,p[1],p[2]+dz*u,l,h,w,dx,dz,col,kind)
      }
      post(0,H*.5,.152,H,.156,body)
      post(0,.589,.333,1.178,.338,steel)
      post(-1.36,H-.13,.196,.172,2.926,steel)
      post(-2.381,H-.173,.491,.194,1.187,body)
      post(-2.398,H-.281,.406,.081,1.044,tint,1)
      if(wide){
         post(.69,H*.56,.123,.137,1.538,body)
         post(1.012,H*.53,.284,.127,.826,light,1)
         if(i===0&&(id+sign)%4===0){
            post(.627,H*.357,.075,2.427,1.069,(id+sign)%3===0?0xc93c2b:0x1e5677)
            post(.627,H*.472,.116,.132,1.299,0x435067)
         }
      }
      if(i===0&&wide&&!r.bridge){
         post(-4.07,H*.657,.137,.178,8.11,steel)
         post(-2.416,H*.529,.358,1.562,2.988,0x265a7b)
         post(-2.416,H*.611,.387,.077,2.996,0xe2e6d2)
         post(-2.416,H*.543,.388,.061,2.727,0xc4d7d9)
         for(const side of [-1,1]){
           post(-6.22,H*.599,.261,.678,1.935,body,0,side*.167)
           for(let k=-1;k<=1;k++)post(-6.22+k*.529,H*.602,.108,.268,.274,k===((r.key[0]==='E')?1:-1)?(k>0?0x3ef2b5:0xff3523):0x251c21,k===((r.key[0]==='E')?1:-1)?1:0,side*.363)
         }
      }
      poles.push({x:X+dz*sign*2.189,z:Z-dx*sign*2.189,y:Y+H-.5,tint,wide,footX:X,footZ:Z,road:r,side:sign,station:s})
    }
 }
 const title='全域 · 城市路灯与信号杆',staging=districtPages(scene,title)
 for(const g of groups.values()){
    g.o=g.b.flush(title);g.b=null
    g.show=radial(g.o,g.x,g.z,1436,320)
    staging.add(g.o)
 }
 const pages=staging.finish()
 return {poles,hlod:pages.stats,update(p){
   for(const q of groups.values())q.show(p.x,p.z,p.y*(1436/567))
   pages.update()
 }}
}
