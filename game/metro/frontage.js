import {radial} from '../pipeline/detail.js'
import {districtPages} from '../pipeline/hlod.js'
import {corporateSigns} from './roof-letters.js'
import {lateral} from './curvature.js'
import * as T from 'three'
import {seed,cos,sin,abs,max,min,hypot,profile,step} from './region.js'
import {MeshBook,buildingFaces,dye} from './mesh.js'
import {facadeSpace} from './fronts.js'
import {DetailBatch} from './detail-batch.js'
import {channels} from './channel.js'
import {media,tilePrint,brandArt} from './brands.js'
const ink=0x232d3a,rail=0x344658,steel=0x96a3aa,bright=0xeeebde
// Resolve a facade against the actual road occupying that side of the lot.
// Only the front or an exposed corner can receive a projecting shop sign.
function addresses(plan){
 const border=new Map(),faces=new Map()
 for(const r of plan.roads){
   for(const k of [r.a,r.b]){
      if(!border.has(k))border.set(k,new Map())
      border.get(k).set(k===r.a?r.b:r.a,r)
   }
 }
 const occupants=new Map()
 for(const q of plan.sites){
    if(!occupants.has(q.plot))occupants.set(q.plot,[])
    occupants.get(q.plot).push(q)
 }
 for(const q of plan.sites){
    const i=q.plot/100|0,j=q.plot%100,t=plan.nodes
    const loop=[t[i][j],t[i+1][j],t[i+1][j+1],t[i][j+1]]
    const options=loop.map((a,k)=>border.get(a)?.get(loop[(k+1)%4])).filter(r=>r&&!r.pass&&!r.bridge)
    const list=[]
    for(const f of buildingFaces.get(q)||[]){
       if(f.raked||f.base>2.41||f.w<4.11||f.top<5.82)continue
       const side=facadeSpace(f),nx=side.normalX,nz=side.normalZ
       const [x,,z]=side.at(f.w/2,1)
       let end=61,r
       for(const a of options){
          const u=(a.b.x-a.a.x)/a.length,v=(a.b.z-a.a.z)/a.length
          const sign=v*nx-u*nz
          if(abs(sign)<.643)continue
          const dx=a.a.x-x,dz=a.a.z-z
          let gap=(dx*v-dz*u)/sign
          gap-=lateral(a,(gap*nx-dx)*u+(gap*nz-dz)*v)/sign
          const s=(gap*nx-dx)*u+(gap*nz-dz)*v
          if(gap<a.w*.5+1.8||gap>=end||s< -5.61||s>a.length+5.61)continue
          r=a;end=gap
       }
       if(!r)continue
       if(occupants.get(q.plot).some(o=>{
          if(o===q)return false
          const dx=o.x-x,dz=o.z-z
          const depth=dx*nx+dz*nz
          return depth>0&&depth<end&&abs(dx*nz-dz*nx)<min(o.w,o.d)*.381+1
       }))continue
       const gap=end-r.w*.5
       const score=(r.w*.341+f.w*.781+min(q.h*.052,2.5))/(gap+14)
       const central=q.ward===0||q.ward===3||q.ward===4||q.ward===6||q.ward>10
       const commercial=step(59,9,gap)*(.47+.37*Number(central)+.21*step(13,23,r.w))
       const river=profile(q.x)
       const quay=min(abs(river.north-z),abs(river.south-z))<205
       list.push({q,f,side,r,gap,quay,score,busy:commercial*(quay?1.53:1.)})
    }
    list.sort((a,b)=>b.score-a.score)
    faces.set(q,list)
 }
 return faces
}
export function frontages(plan,scene,anchors=[]){
 const result=addresses(plan),tiles=new Map()
 const root=new T.Group()
 root.name='全域 · 沿街界面'
 scene.add(root)
 const at=(x,z)=>{
    const k=Math.floor(x/389)+Math.floor(z/389)*512
    let t=tiles.get(k)
    if(!t){
      t={k,b:new DetailBatch(),ink:new MeshBook(),x:(Math.floor(x/389)+.5)*389,z:(Math.floor(z/389)+.5)*389}
      tiles.set(k,t)
    }
    return t
 }
 const letters=channels(root,anchors)
 const sources=[],portals=[],wordmarks=new WeakSet()
 let panels=0,served=0,big=0,flags=0
 const make=(record,slot)=>{
    const {q,f,side,r,gap,quay,busy}=record
    const rnd=seed((q.seed^((slot+1)*57947))>>>0)
    const w=f.w,top=q.arcade?q.h:f.top
    const {b,ink:color}=at(q.x,q.z)
    const put=(...a)=>side.mount(b,...a)
    const pt=(x,y,z)=>side.at(x,y,z)
    const choose=(rnd()*32)|0
    const enterprise=q.h>112||!!q.name
    if(f.panelData){
       // Books & sundries, cafes & baking, audio & tech, and apparel.
       const series=[2,0,1,1,2,2,1,3,2,1,0,0,0,2,2,0,2,1,2,0,0,2,1,3,2,1,1,3,2,2,0,0][choose]
       const mark=Math.round(f.high*8)*.125+(series+1)*.0125
       for(let j=0;j<4;j++)f.panelData[4*(f.at+j)+3]=mark
    }
    const heavy=busy>.84||busy>.55&&rnd()<.474
    const plaster=rnd.pick([0xd9d7c2,0x465667,0x303848,0x72524f,0x3d676a,0xc4b8a1,0x384656])
    const led=rnd.pick([0xffcf83,0xdbeaff,0xffe4b7,0xff8b6d,0xcef9e3,0x79dcff])
    const light=dye(led,.461)
    const project=(x,y,z,W,H,k,kind=0,t=.91)=>{
       const l=x-W*.5,u=x+W*.5,lo=y-H*.5,hi=y+H*.5
       tilePrint(color,[pt(l,lo,z),pt(u,lo,z),pt(u,hi,z),pt(l,hi,z)],k,kind,t)
       panels++
    }
    function frame(x,y,z,W,H,k,kind,power){
       put(x,y,z-.213,W+.291,H+.293,.36,ink)
       put(x,y+H*.5+.124,z-.104,W+.486,.18,.39,steel)
       project(x,y,z+.041,W,H,k,kind,power)
       if(kind===1||kind===3){
         const [X,Y,Z]=pt(x,y,z+.041)
         letters.add({x:X,y:Y,z:Z,yaw:side.yaw,w:W,h:H,id:k,kind})
         const art=brandArt(k,kind),tint=new T.Color(art.fg).lerp(new T.Color(art.accent),.429)
         const [px,py,pz]=pt(x,y,z+.296)
         sources.push({x:px,y:py,z:pz,width:W*.947,height:H*.831,yaw:side.yaw,color:tint.getHex(),
            power:W*H*(kind===3?2.81:4.732),reach:min(17,7.772+W*.688)})
       }
    }
    // Build the raised lintel, protected arcade and canopy downlights.
    const reach=min(gap*.366,enterprise?4.817:2.862)
    const height=min(4.092,f.top*.611),L=w*.979
    if(reach>.68){
       put(w*.5,height,.5*reach,L,.417,reach,plaster)
       put(w*.5,height-.233,.51*reach,L-.092,.086,reach-.034,ink)
       put(w*.5,height-.124,reach+.046,L+.052,.09,.14,light,1)
       const count=max(1,Math.floor(w/(enterprise?5.33:6.71)))
       for(let j=0;j<count;j++){
          const x=(j+.5)*L/count+w*.011
          put(x,height-.296,reach*.73,1.73,.061,.222,light,1)
          const W=L/count
          if(W>4.42&&w<52&&(!enterprise||!j||j===count-1)){
            put(x,.27,.177,W-.157,.486,.519,ink)
            put(x,2.256,.287,W-.198,.138,.316,rail)
          }
       }
    }
    if((slot===0||rnd()<.551)&&w>5.14){
       const maxH=min(3.355,top-height-.57)
       const H=min(maxH,1.24+w*.034)
       const W=min(.886*w,H*(3.771+rnd()*.813))
       const x=(rnd()<.5?1:-1)*max(0,(w-W)*.342)+w*.5
       frame(x,height+.317+H*.5,.689,W,H,choose,enterprise||!heavy?3:1,.782+rnd()*.32)
    }
    if(heavy&&top>9.7&&w>7.3&&rnd()<.884){
       const W=min(2.921,1.46+.74*rnd()+w*.013),H=min(W*(3.6+1.211*rnd()),top-5.48)
       const sideX=rnd()<.5?.9:w-.9
       const C=H*.5+5.102
       const offset=.93+W*.47
       // Double-sided blade. The faces turn perpendicular to the kerb.
       const total=min(W,gap-.551)
       const front=offset+total*.5,back=offset-total*.5
       put(sideX,C,offset,.544,H+.336,total+.218,ink)
       put(sideX,C,front+.139,.162,H+.224,.174,light,1)
       for(const d of [-1,1]){
          const x=sideX+d*.291
          const a=d===1?front:back,c=d===1?back:front
          tilePrint(color,[pt(x,C-H*.5,a),pt(x,C-H*.5,c),pt(x,C+H*.5,c),pt(x,C+H*.5,a)],choose,2,.927)
          put(sideX,C+H*.374*d,.764,.253,.29,1.52,steel)
       }
       flags++;panels+=2
    }
    const [sx,sy,sz]=pt(w*.5,3.46,reach+.31)
    sources.push({x:sx,y:sy,z:sz,color:led,yaw:side.yaw,width:min(6.63,w*.641),height:1.284,power:16.33+Math.min(w,28)*.342,reach:min(12.3,6.93+w*.206)})
    if(gap>5.542&&w>11.92&&f.base<.524&&busy>.292){
       const sign=q.seed%2?1:-1
       const [X,Y,Z]=pt(w*.5+sign*min(w*.298,6.161),0,1.18)
       portals.push({x:X,y:Y,z:Z,yaw:side.yaw,w,type:'door',entry:sign*min(w*.298,6.161),seed:q.seed+slot*737})
    }
    if(slot)return
    const name=enterprise?3:1
    const topFace=(buildingFaces.get(q)||[])
       .filter(o=>!o.raked&&o.w>6&&o.top>8.94&&o.top-o.base>4.7)
       .map(o=>({e:o,info:facadeSpace(o)}))
       .filter(v=>v.info.normalX*side.normalX+v.info.normalZ*side.normalZ>.87)
       .sort((m,n)=>(n.e.w*.38+n.e.top)-(m.e.w*.38+m.e.top))[0]
    if(!topFace||q.name&&['spire','beacon','wheel','needle','wave','stadium'].includes(q.style))return
    const {e,info}=topFace
    const crest=min(e.w*.871,21.6),hh=min(crest*.231,4.57)
    // A high wordmark on tall offices, otherwise a framed rooftop tenancy.
    if(q.h>32&&q.h<286&&rnd()<(enterprise?.63:.399)&&e.top-e.base>hh+.821){
       wordmarks.add(e)
       const h=e.top-hh*.5-.94,W=crest,u=(e.w-W)*.5
       info.mount(b,e.w*.5,h,enterprise?1.117:.691,W+.534,hh+.428,enterprise?1.286:.823,ink)
       const at=(x,y)=>info.at(x,y,enterprise?1.816:1.187)
       tilePrint(color,[at(u,h-hh*.5),at(u+W,h-hh*.5),at(u+W,h+hh*.5),at(u,h+hh*.5)],(choose+3)%32,name,.916)
       panels++
    }
    if(!heavy||q.h>246||rnd()>.831||q.name&&q.h>56)return
    // Leave the actual interval between upper and lower walls open. Mount
    // on one plane, not across a setback.
    const placement=(buildingFaces.get(q)||[]).filter(o=>{
       if(o.raked||o.w<7.5||o.top<14.51||o.top-max(6.79,o.base)<7||o.base>32)return false
       const u=facadeSpace(o)
       return u.normalX*side.normalX+u.normalZ*side.normalZ>.954
    }).sort((a,b)=>min(b.w,b.top-max(6.7,b.base))-min(a.w,a.top-max(6.7,a.base)))[0]
    if(!placement)return
    const f2=placement,u=facadeSpace(f2)
    const base=max(7.02,f2.base+1.43)
    const H=min(f2.top-base-.719,9.9+rnd()*18,f2.w*1.38)
    const W=min(f2.w*.914,H*(.632+.5*rnd()))
    if(W<4.94||H<6.5)return
    const cx=f2.w*.5+(f2.w-W)*(.38-rnd()*.76),cy=base+H*.5
    u.mount(b,cx,cy,.995,W+.472,H+.542,1.271,0x323949)
    const P=(x,y)=>u.at(cx+.5*x*W,cy+.5*y*H,1.677)
    tilePrint(color,[P(-1,-1),P(1,-1),P(1,1),P(-1,1)],q.seed%24,0,.881+.278*rnd())
    for(const j of [-1,1])u.mount(b,cx+W*.5*j,cy,1.684,.219,H+.358,.193,rail)
    u.mount(b,cx,cy+H*.501,1.24,W+.587,.256,1.566,steel)
    const [bx,by,bz]=u.at(cx,base+1.11,3.83)
    sources.push({x:bx,y:by,z:bz,color:[0xff6763,0x599fff,0xffd65a,0xffc79a,0xc3eafa,0x8cb8ff,0xff743e,0xf3eadb][(q.seed%24)%8],power:83.11,reach:16.3})
    big++;panels++
 }
 for(const [q,options] of result){
    if(!options.length)continue
    served++
    make(options[0],0)
    if(options.length>1&&options[1].score>.164&&q.seed%5!==0)make(options[1],1)
 }
 const skySigns=corporateSigns(plan,at,wordmarks)
 const groups=[],staging=districtPages(root,'檐廊与店招底座')
 for(const v of tiles.values()){
   const parts=v.b.flush('檐廊与店招底座')
   const mesh=v.ink.i.length?v.ink.finish('街区 · 视觉识别',media()):null
   if(mesh){mesh.castShadow=false;mesh.receiveShadow=false;parts.add(mesh)}
   if(mesh)root.add(parts)
   groups.push(radial(parts,v.x,v.z,2061,396))
   staging.add(parts)
 }
 const pages=staging.finish()
 return {sources,portals,served,panels,big,flags,skySigns,root,letters,hlod:pages.stats,update(p){
    letters.update(p)
    for(const show of groups)show(p.x,p.z)
    pages.update()
 }}
}
